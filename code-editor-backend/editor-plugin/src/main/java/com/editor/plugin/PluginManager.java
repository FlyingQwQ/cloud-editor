package com.editor.plugin;

import com.editor.plugin.config.PluginProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.support.BeanDefinitionRegistry;
import org.springframework.beans.factory.support.BeanNameGenerator;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.context.ApplicationContext;
import org.springframework.context.ApplicationContextAware;
import org.springframework.context.annotation.ClassPathBeanDefinitionScanner;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import javax.sql.DataSource;
import java.io.*;
import java.nio.file.*;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.jar.JarEntry;
import java.util.jar.JarFile;
import java.util.logging.Logger;

/**
 * Core plugin lifecycle manager.
 * Handles loading, resolving, starting, stopping, and unloading plugin JARs.
 *
 * Thread-safe: all state mutations are synchronized on the plugin registry.
 */
public class PluginManager implements ApplicationContextAware, SmartInitializingSingleton {

    private static final Logger LOG = Logger.getLogger(PluginManager.class.getName());
    private static final String PLUGIN_PROPERTIES_PATH = "META-INF/plugin.properties";

    private final PluginProperties properties;
    private final Map<String, PluginHolder> plugins = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper = new ObjectMapper();

    private ApplicationContext applicationContext;

    /**
     * Internal holder for plugin runtime state.
     */
    private static class PluginHolder {
        final PluginDescriptor descriptor;
        final Path jarPath;
        PluginClassLoader classLoader;
        PluginState state;
        PluginContext context;
        PluginEntry entry;
        final List<String> registeredBeanNames = new ArrayList<>();
        DataSource dataSource;

        PluginHolder(PluginDescriptor descriptor, Path jarPath) {
            this.descriptor = descriptor;
            this.jarPath = jarPath;
            this.state = PluginState.LOADED;
        }
    }

    public PluginManager(PluginProperties properties) {
        this.properties = properties;
    }

    /**
     * Set the ApplicationContext. Called by Spring during bean initialization.
     */
    @Override
    public void setApplicationContext(ApplicationContext applicationContext) {
        this.applicationContext = applicationContext;
    }

    /**
     * Called after all singleton beans have been instantiated.
     * This guarantees the ApplicationContext is fully ready before we start plugins.
     */
    @Override
    public void afterSingletonsInstantiated() {
        initialize();
    }

    /**
     * Initialize: scan the plugin directory and load all JARs.
     */
    public void initialize() {
        Path pluginDir = Paths.get(properties.getPath());
        if (!Files.exists(pluginDir)) {
            try {
                Files.createDirectories(pluginDir);
                LOG.info("Created plugin directory: " + pluginDir.toAbsolutePath());
            } catch (IOException e) {
                LOG.severe("Failed to create plugin directory: " + e.getMessage());
                return;
            }
        }

        LOG.info("Scanning plugin directory: " + pluginDir.toAbsolutePath());
        try (DirectoryStream<Path> stream = Files.newDirectoryStream(pluginDir, "*.jar")) {
            for (Path jarPath : stream) {
                try {
                    loadPlugin(jarPath);
                } catch (Exception e) {
                    LOG.severe("Failed to load plugin from " + jarPath + ": " + e.getMessage());
                }
            }
        } catch (IOException e) {
            LOG.severe("Failed to scan plugin directory: " + e.getMessage());
        }

        // Resolve and auto-start
        for (PluginHolder holder : plugins.values()) {
            if (holder.state == PluginState.LOADED) {
                try {
                    resolvePlugin(holder.descriptor.getId());
                    if (properties.isAutoStart() && holder.descriptor.isAutoStart()) {
                        startPlugin(holder.descriptor.getId());
                    }
                } catch (Exception e) {
                    LOG.severe("Failed to resolve/start plugin " + holder.descriptor.getId() + ": " + e.getMessage());
                }
            }
        }
    }

    /**
     * Load a plugin JAR: parse descriptor, create ClassLoader.
     */
    public synchronized PluginDescriptor loadPlugin(Path jarPath) throws Exception {
        if (!Files.exists(jarPath)) {
            throw new FileNotFoundException("Plugin JAR not found: " + jarPath);
        }

        // Parse plugin.properties from JAR
        PluginDescriptor descriptor = parseDescriptor(jarPath);
        if (descriptor.getId() == null || descriptor.getId().isEmpty()) {
            throw new IllegalArgumentException("Plugin JAR missing plugin.id in " + PLUGIN_PROPERTIES_PATH);
        }

        // Check for duplicate
        if (plugins.containsKey(descriptor.getId())) {
            throw new IllegalArgumentException("Plugin already loaded: " + descriptor.getId());
        }

        // Validate API version compatibility
        if (descriptor.getApiVersion() != null && !descriptor.getApiVersion().isEmpty()) {
            if (!isApiVersionCompatible(descriptor.getApiVersion(), properties.getApiVersion())) {
                LOG.warning("Plugin " + descriptor.getId() + " api-version " + descriptor.getApiVersion() +
                        " may not be compatible with host api-version " + properties.getApiVersion());
            }
        }

        // Find lib/ JARs inside the plugin
        File[] libFiles = findLibJars(jarPath);

        // Create ClassLoader
        ClassLoader parentClassLoader = getClass().getClassLoader();
        PluginClassLoader classLoader = PluginClassLoader.create(
                descriptor.getId(), jarPath.toFile(), libFiles, parentClassLoader);

        PluginHolder holder = new PluginHolder(descriptor, jarPath);
        holder.classLoader = classLoader;
        plugins.put(descriptor.getId(), holder);

        LOG.info("Plugin loaded: " + descriptor.getId() + " v" + descriptor.getVersion() + " from " + jarPath.getFileName());
        return descriptor;
    }

    /**
     * Resolve a plugin: verify dependencies are satisfied.
     */
    public synchronized void resolvePlugin(String pluginId) throws Exception {
        PluginHolder holder = getHolder(pluginId);
        if (holder.state != PluginState.LOADED) {
            throw new IllegalStateException("Plugin " + pluginId + " must be in LOADED state to resolve, current: " + holder.state);
        }

        // Check dependencies
        if (holder.descriptor.getDependencies() != null && !holder.descriptor.getDependencies().isEmpty()) {
            for (String depId : holder.descriptor.getDependencies().split(",")) {
                depId = depId.trim();
                if (!depId.isEmpty() && !plugins.containsKey(depId)) {
                    throw new IllegalStateException("Plugin " + pluginId + " depends on missing plugin: " + depId);
                }
            }
        }

        holder.state = PluginState.RESOLVED;
        LOG.info("Plugin resolved: " + pluginId);
    }

    /**
     * Start a plugin: register Spring beans, MyBatis mappers, call PluginEntry.onStart().
     */
    public synchronized void startPlugin(String pluginId) throws Exception {
        PluginHolder holder = getHolder(pluginId);
        if (!holder.state.canStart()) {
            throw new IllegalStateException("Plugin " + pluginId + " cannot be started from state: " + holder.state);
        }

        if (applicationContext == null) {
            throw new IllegalStateException("ApplicationContext not set — cannot start plugin");
        }

        holder.state = PluginState.STARTING;
        LOG.info("Starting plugin: " + pluginId);

        try {
            // 1. Create plugin data directory and DataSource
            Path dataPath = Paths.get("data", "plugins", pluginId);
            Files.createDirectories(dataPath);
            holder.dataSource = createPluginDataSource(pluginId, dataPath);

            // 2. Create PluginContext
            holder.context = new PluginContext(
                    pluginId, holder.jarPath, dataPath, applicationContext, holder.dataSource);

            // 3. Register Spring beans from component-scan
            if (holder.descriptor.getComponentScan() != null && !holder.descriptor.getComponentScan().isEmpty()) {
                registerPluginBeans(holder);
                registerRequestMappings(holder);
            }

            // 4. Register MyBatis mappers
            if (holder.descriptor.getMapperScan() != null && !holder.descriptor.getMapperScan().isEmpty()) {
                registerPluginMappers(holder);
            }

            // 5. Instantiate and call PluginEntry
            if (holder.descriptor.getMainClass() != null && !holder.descriptor.getMainClass().isEmpty()) {
                Class<?> entryClass = holder.classLoader.loadClass(holder.descriptor.getMainClass());
                holder.entry = (PluginEntry) entryClass.getDeclaredConstructor().newInstance();
                holder.entry.onStart(holder.context);
            }

            holder.state = PluginState.ACTIVE;
            LOG.info("Plugin started: " + pluginId);

        } catch (Exception e) {
            holder.state = PluginState.FAILED;
            LOG.severe("Failed to start plugin " + pluginId + ": " + e.getMessage());
            // Cleanup partially registered beans
            unregisterPluginBeans(holder);
            throw e;
        }
    }

    /**
     * Stop a plugin: call PluginEntry.onStop(), unregister beans.
     */
    public synchronized void stopPlugin(String pluginId) throws Exception {
        PluginHolder holder = getHolder(pluginId);
        if (!holder.state.canStop()) {
            throw new IllegalStateException("Plugin " + pluginId + " cannot be stopped from state: " + holder.state);
        }

        holder.state = PluginState.STOPPING;
        LOG.info("Stopping plugin: " + pluginId);

        try {
            // 1. Call PluginEntry.onStop()
            if (holder.entry != null) {
                try {
                    holder.entry.onStop(holder.context);
                } catch (Exception e) {
                    LOG.warning("Plugin " + pluginId + " onStop() threw exception: " + e.getMessage());
                }
            }

            // 2. Unregister request mappings
            unregisterRequestMappings(holder);

            // 3. Unregister Spring beans
            unregisterPluginBeans(holder);

            // 4. Close plugin DataSource
            if (holder.dataSource instanceof AutoCloseable) {
                try {
                    ((AutoCloseable) holder.dataSource).close();
                } catch (Exception e) {
                    LOG.warning("Failed to close DataSource for plugin " + pluginId + ": " + e.getMessage());
                }
            }
            holder.dataSource = null;
            holder.entry = null;
            holder.context = null;

            holder.state = PluginState.RESOLVED;
            LOG.info("Plugin stopped: " + pluginId);

        } catch (Exception e) {
            holder.state = PluginState.FAILED;
            LOG.severe("Failed to stop plugin " + pluginId + ": " + e.getMessage());
            throw e;
        }
    }

    /**
     * Unload a plugin: stop if active, close ClassLoader, remove from registry.
     */
    public synchronized void unloadPlugin(String pluginId) throws Exception {
        PluginHolder holder = getHolder(pluginId);

        // Stop if active
        if (holder.state == PluginState.ACTIVE || holder.state == PluginState.STARTING) {
            stopPlugin(pluginId);
        }

        if (!holder.state.canUnload() && holder.state != PluginState.STOPPING) {
            throw new IllegalStateException("Plugin " + pluginId + " cannot be unloaded from state: " + holder.state);
        }

        // Close ClassLoader
        if (holder.classLoader != null) {
            holder.classLoader.close();
        }

        plugins.remove(pluginId);
        holder.state = PluginState.UNLOADED;
        LOG.info("Plugin unloaded: " + pluginId);
    }

    // ========== Query methods ==========

    public List<Map<String, Object>> getAllPluginsInfo() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (PluginHolder holder : plugins.values()) {
            result.add(toPluginInfo(holder));
        }
        return result;
    }

    public Map<String, Object> getPluginInfo(String pluginId) {
        PluginHolder holder = getHolder(pluginId);
        return toPluginInfo(holder);
    }

    public PluginState getPluginState(String pluginId) {
        return getHolder(pluginId).state;
    }

    public PluginDescriptor getPluginDescriptor(String pluginId) {
        return getHolder(pluginId).descriptor;
    }

    public boolean isPluginLoaded(String pluginId) {
        return plugins.containsKey(pluginId);
    }

    /**
     * Read a frontend asset file from a plugin JAR's web/ directory.
     *
     * @param pluginId Plugin identifier
     * @param assetPath Relative path within web/ directory (e.g., "index.js", "store/myStore.js")
     * @return Byte array of the file content, or null if not found
     */
    public byte[] readWebAsset(String pluginId, String assetPath) throws IOException {
        PluginHolder holder = getHolder(pluginId);
        String entryPath = "web/" + assetPath;

        try (JarFile jarFile = new JarFile(holder.jarPath.toFile())) {
            JarEntry entry = jarFile.getJarEntry(entryPath);
            if (entry == null) {
                return null;
            }
            try (InputStream is = jarFile.getInputStream(entry);
                 ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                int len;
                while ((len = is.read(buffer)) != -1) {
                    baos.write(buffer, 0, len);
                }
                return baos.toByteArray();
            }
        }
    }

    /**
     * Read the frontend manifest.json from a plugin JAR.
     */
    public Map<String, Object> readWebManifest(String pluginId) throws IOException {
        byte[] content = readWebAsset(pluginId, "manifest.json");
        if (content == null) {
            return null;
        }
        return objectMapper.readValue(content, Map.class);
    }

    /**
     * Get the JAR file path for a plugin.
     */
    public Path getPluginJarPath(String pluginId) {
        return getHolder(pluginId).jarPath;
    }

    // ========== Internal methods ==========

    private PluginHolder getHolder(String pluginId) {
        PluginHolder holder = plugins.get(pluginId);
        if (holder == null) {
            throw new IllegalArgumentException("Plugin not found: " + pluginId);
        }
        return holder;
    }

    private PluginDescriptor parseDescriptor(Path jarPath) throws IOException {
        try (JarFile jarFile = new JarFile(jarPath.toFile())) {
            JarEntry entry = jarFile.getJarEntry(PLUGIN_PROPERTIES_PATH);
            if (entry == null) {
                throw new IllegalArgumentException("Missing " + PLUGIN_PROPERTIES_PATH + " in plugin JAR: " + jarPath);
            }
            try (InputStream is = jarFile.getInputStream(entry);
                 BufferedReader reader = new BufferedReader(new InputStreamReader(is))) {
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line).append("\n");
                }
                return PluginDescriptor.fromProperties(sb.toString());
            }
        }
    }

    private File[] findLibJars(Path jarPath) throws IOException {
        List<File> libFiles = new ArrayList<>();
        try (JarFile jarFile = new JarFile(jarPath.toFile())) {
            Enumeration<JarEntry> entries = jarFile.entries();
            while (entries.hasMoreElements()) {
                JarEntry entry = entries.nextElement();
                if (entry.getName().startsWith("lib/") && entry.getName().endsWith(".jar") && !entry.isDirectory()) {
                    // Extract lib JAR to temp directory
                    Path tempDir = Paths.get("data", "plugins", "_lib");
                    Files.createDirectories(tempDir);
                    String libName = entry.getName().substring("lib/".length());
                    Path libPath = tempDir.resolve(jarPath.getFileName().toString() + "_" + libName);

                    try (InputStream is = jarFile.getInputStream(entry)) {
                        Files.copy(is, libPath, StandardCopyOption.REPLACE_EXISTING);
                    }
                    libFiles.add(libPath.toFile());
                }
            }
        }
        return libFiles.toArray(new File[0]);
    }

    private void registerPluginBeans(PluginHolder holder) {
        DefaultListableBeanFactory beanFactory = (DefaultListableBeanFactory) applicationContext.getAutowireCapableBeanFactory();

        ClassPathBeanDefinitionScanner scanner = new ClassPathBeanDefinitionScanner(
                (BeanDefinitionRegistry) beanFactory, true);
        scanner.setBeanNameGenerator(new PluginBeanNameGenerator(holder.descriptor.getId()));
        scanner.setResourceLoader(null); // Will use default

        // Set the plugin ClassLoader for resource loading during scan
        Thread.currentThread().setContextClassLoader(holder.classLoader);

        try {
            String[] packages = holder.descriptor.getComponentScan().split(",");
            for (String pkg : packages) {
                pkg = pkg.trim();
                if (!pkg.isEmpty()) {
                    int count = scanner.scan(pkg);
                    LOG.info("Scanned " + count + " beans from package " + pkg + " for plugin " + holder.descriptor.getId());
                }
            }
        } finally {
            Thread.currentThread().setContextClassLoader(getClass().getClassLoader());
        }

        // Set beanClass on each BeanDefinition so Spring can resolve them
        // without needing the PluginClassLoader at instantiation time.
        // Without this, Spring stores only the class name as a string and
        // tries to load it via the app ClassLoader → ClassNotFoundException.
        String prefix = holder.descriptor.getId() + ":";
        for (String beanName : beanFactory.getBeanDefinitionNames()) {
            if (beanName.startsWith(prefix)) {
                try {
                    org.springframework.beans.factory.config.BeanDefinition bd = beanFactory.getBeanDefinition(beanName);
                    String className = bd.getBeanClassName();
                    if (className != null) {
                        Class<?> beanClass = holder.classLoader.loadClass(className);
                        if (bd instanceof org.springframework.beans.factory.support.AbstractBeanDefinition abd) {
                            abd.setBeanClass(beanClass);
                        }
                        holder.registeredBeanNames.add(beanName);
                    }
                } catch (ClassNotFoundException e) {
                    LOG.warning("Could not load bean class for " + beanName + ": " + e.getMessage());
                    beanFactory.removeBeanDefinition(beanName);
                }
            }
        }
    }

    private void unregisterPluginBeans(PluginHolder holder) {
        DefaultListableBeanFactory beanFactory = (DefaultListableBeanFactory) applicationContext.getAutowireCapableBeanFactory();
        String prefix = holder.descriptor.getId() + ":";

        // Collect bean names registered by this plugin
        List<String> toRemove = new ArrayList<>();
        for (String name : beanFactory.getBeanDefinitionNames()) {
            if (name.startsWith(prefix)) {
                toRemove.add(name);
            }
        }

        for (String name : toRemove) {
            beanFactory.removeBeanDefinition(name);
            holder.registeredBeanNames.remove(name);
            LOG.info("Unregistered bean: " + name);
        }
    }

    /**
     * Register request mappings for newly registered plugin controller beans.
     * After beans are registered into the BeanFactory, RequestMappingHandlerMapping
     * must be explicitly told to detect handler methods — it does not auto-refresh.
     * Since detectHandlerMethods() is protected, we use reflection to invoke it.
     */
    private void registerRequestMappings(PluginHolder holder) {
        try {
            RequestMappingHandlerMapping handlerMapping = applicationContext.getBean(RequestMappingHandlerMapping.class);
            java.lang.reflect.Method detectMethod = org.springframework.web.servlet.handler.AbstractHandlerMethodMapping.class
                    .getDeclaredMethod("detectHandlerMethods", Object.class);
            detectMethod.setAccessible(true);

            for (String beanName : holder.registeredBeanNames) {
                try {
                    Object bean = applicationContext.getBean(beanName);
                    if (bean.getClass().isAnnotationPresent(org.springframework.web.bind.annotation.RestController.class) ||
                        bean.getClass().isAnnotationPresent(org.springframework.stereotype.Controller.class)) {
                        detectMethod.invoke(handlerMapping, beanName);
                        LOG.info("Registered request mappings for plugin controller: " + beanName);
                    }
                } catch (Exception e) {
                    LOG.warning("Failed to register mappings for bean " + beanName + ": " + e.getMessage());
                }
            }
        } catch (Exception e) {
            LOG.warning("Failed to register request mappings for plugin " + holder.descriptor.getId() + ": " + e.getMessage());
        }
    }

    private void unregisterRequestMappings(PluginHolder holder) {
        try {
            RequestMappingHandlerMapping handlerMapping = applicationContext.getBean(RequestMappingHandlerMapping.class);
            // Collect mappings whose handler bean class was loaded by this plugin's ClassLoader
            List<org.springframework.web.servlet.mvc.method.RequestMappingInfo> toRemove = new ArrayList<>();
            handlerMapping.getHandlerMethods().forEach((mappingInfo, handlerMethod) -> {
                try {
                    Class<?> beanType = handlerMethod.getBeanType();
                    if (beanType.getClassLoader() instanceof PluginClassLoader &&
                            ((PluginClassLoader) beanType.getClassLoader()).getPluginId().equals(holder.descriptor.getId())) {
                        toRemove.add(mappingInfo);
                    }
                } catch (Exception ignored) {
                }
            });
            for (org.springframework.web.servlet.mvc.method.RequestMappingInfo mappingInfo : toRemove) {
                handlerMapping.unregisterMapping(mappingInfo);
                LOG.info("Unregistered request mapping: " + mappingInfo);
            }
        } catch (Exception e) {
            LOG.warning("Failed to unregister request mappings for plugin " + holder.descriptor.getId() + ": " + e.getMessage());
        }
    }

    private void registerPluginMappers(PluginHolder holder) {
        // MyBatis mapper registration for plugins
        // This is handled by the component scan picking up @Mapper annotations
        // Additional explicit mapper scanning can be done here if needed
        LOG.info("Mapper scanning for plugin " + holder.descriptor.getId() +
                ": " + holder.descriptor.getMapperScan());
    }

    private DataSource createPluginDataSource(String pluginId, Path dataPath) {
        String dbPath = dataPath.resolve("plugin.db").toAbsolutePath().toString();

        return new DataSource() {
            private final String url = "jdbc:sqlite:" + dbPath;

            @Override
            public Connection getConnection() throws SQLException {
                return java.sql.DriverManager.getConnection(url);
            }

            @Override
            public Connection getConnection(String username, String password) throws SQLException {
                return getConnection();
            }

            @Override
            public java.io.PrintWriter getLogWriter() throws SQLException {
                return null;
            }

            @Override
            public void setLogWriter(java.io.PrintWriter out) throws SQLException {
            }

            @Override
            public void setLoginTimeout(int seconds) throws SQLException {
            }

            @Override
            public int getLoginTimeout() throws SQLException {
                return 0;
            }

            @Override
            public java.util.logging.Logger getParentLogger() {
                return java.util.logging.Logger.getLogger("sqlite");
            }

            @Override
            public <T> T unwrap(Class<T> iface) throws SQLException {
                throw new SQLException("Not a wrapper");
            }

            @Override
            public boolean isWrapperFor(Class<?> iface) throws SQLException {
                return false;
            }
        };
    }

    private boolean isApiVersionCompatible(String pluginApiVersion, String hostApiVersion) {
        // Simple major version compatibility check
        String pluginMajor = pluginApiVersion.split("\\.")[0];
        String hostMajor = hostApiVersion.split("\\.")[0];
        return pluginMajor.equals(hostMajor);
    }

    private Map<String, Object> toPluginInfo(PluginHolder holder) {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("id", holder.descriptor.getId());
        info.put("name", holder.descriptor.getName());
        info.put("version", holder.descriptor.getVersion());
        info.put("description", holder.descriptor.getDescription());
        info.put("author", holder.descriptor.getAuthor());
        info.put("state", holder.state.name());
        info.put("autoStart", holder.descriptor.isAutoStart());
        info.put("apiVersion", holder.descriptor.getApiVersion());
        info.put("icon", holder.descriptor.getIcon());
        info.put("homepage", holder.descriptor.getHomepage());
        info.put("license", holder.descriptor.getLicense());
        return info;
    }
}