package com.editor.plugin;

import java.io.File;
import java.net.URL;
import java.net.URLClassLoader;
import java.util.HashSet;
import java.util.Set;

/**
 * Custom ClassLoader for plugin isolation.
 *
 * Loading strategy:
 * - Parent-first for shared APIs (java.*, javax.*, com.editor.plugin.*, org.springframework.*,
 *   com.baomidou.*, cn.dev33.*, com.fasterxml.*, org.apache.*) — ensures plugins use
 *   the same API interfaces as the host application.
 * - Child-first for plugin-specific packages — allows plugins to bundle their own
 *   dependencies without conflicting with the host or other plugins.
 *
 * Each plugin gets its own PluginClassLoader instance, providing full isolation
 * between plugins while sharing the common API surface.
 */
public class PluginClassLoader extends URLClassLoader {

    /** Package prefixes that should always be loaded by the parent ClassLoader. */
    private static final Set<String> PARENT_FIRST_PREFIXES = new HashSet<>();

    static {
        PARENT_FIRST_PREFIXES.add("java.");
        PARENT_FIRST_PREFIXES.add("javax.");
        PARENT_FIRST_PREFIXES.add("com.editor.plugin.PluginEntry");
        PARENT_FIRST_PREFIXES.add("com.editor.plugin.PluginContext");
        PARENT_FIRST_PREFIXES.add("com.editor.plugin.PluginDescriptor");
        PARENT_FIRST_PREFIXES.add("com.editor.plugin.PluginState");
        PARENT_FIRST_PREFIXES.add("org.springframework.");
        PARENT_FIRST_PREFIXES.add("com.baomidou.");
        PARENT_FIRST_PREFIXES.add("cn.dev33.");
        PARENT_FIRST_PREFIXES.add("com.fasterxml.");
        PARENT_FIRST_PREFIXES.add("org.apache.ibatis.");
        PARENT_FIRST_PREFIXES.add("org.slf4j.");
        PARENT_FIRST_PREFIXES.add("ch.qos.logback.");
    }

    private final String pluginId;
    private volatile boolean closed = false;

    public PluginClassLoader(String pluginId, URL[] urls, ClassLoader parent) {
        super(urls, parent);
        this.pluginId = pluginId;
    }

    /**
     * Create a PluginClassLoader for a plugin JAR and its lib/ dependencies.
     *
     * @param pluginId  Unique plugin identifier
     * @param jarFile   The main plugin JAR file
     * @param libFiles  Additional JAR files from the plugin's lib/ directory
     * @param parent    The parent ClassLoader (typically the application ClassLoader)
     */
    public static PluginClassLoader create(String pluginId, File jarFile, File[] libFiles, ClassLoader parent) {
        try {
            URL[] urls;
            if (libFiles != null && libFiles.length > 0) {
                urls = new URL[1 + libFiles.length];
                urls[0] = jarFile.toURI().toURL();
                for (int i = 0; i < libFiles.length; i++) {
                    urls[1 + i] = libFiles[i].toURI().toURL();
                }
            } else {
                urls = new URL[]{jarFile.toURI().toURL()};
            }
            return new PluginClassLoader(pluginId, urls, parent);
        } catch (Exception e) {
            throw new RuntimeException("Failed to create PluginClassLoader for plugin: " + pluginId, e);
        }
    }

    @Override
    protected Class<?> loadClass(String name, boolean resolve) throws ClassNotFoundException {
        if (closed) {
            throw new ClassNotFoundException("PluginClassLoader for '" + pluginId + "' is closed");
        }

        // 1. Check if already loaded by this ClassLoader
        Class<?> loaded = findLoadedClass(name);
        if (loaded != null) {
            return loaded;
        }

        // 2. Parent-first for shared API packages
        if (isParentFirst(name)) {
            try {
                loaded = getParent().loadClass(name);
                if (resolve) {
                    resolveClass(loaded);
                }
                return loaded;
            } catch (ClassNotFoundException e) {
                // Fall through to child-first loading
            }
        }

        // 3. Child-first: try to load from plugin JARs
        try {
            loaded = findClass(name);
            if (resolve) {
                resolveClass(loaded);
            }
            return loaded;
        } catch (ClassNotFoundException e) {
            // Fall through to parent
        }

        // 4. For non-parent-first packages, try parent as last resort
        if (!isParentFirst(name)) {
            try {
                loaded = getParent().loadClass(name);
                if (resolve) {
                    resolveClass(loaded);
                }
                return loaded;
            } catch (ClassNotFoundException e) {
                // Not found anywhere
            }
        }

        throw new ClassNotFoundException(name);
    }

    /**
     * Determine if a class should be loaded parent-first.
     */
    private boolean isParentFirst(String className) {
        for (String prefix : PARENT_FIRST_PREFIXES) {
            if (className.startsWith(prefix)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Close this ClassLoader and release all resources.
     * After closing, no more classes can be loaded.
     */
    @Override
    public void close() {
        closed = true;
        try {
            super.close();
        } catch (Exception e) {
            // Ignore close errors during shutdown
        }
    }

    public String getPluginId() {
        return pluginId;
    }

    public boolean isClosed() {
        return closed;
    }
}