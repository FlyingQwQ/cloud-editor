package com.editor.plugin;

import com.editor.plugin.config.PluginProperties;

import java.io.IOException;
import java.nio.file.*;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.logging.Logger;

/**
 * Watches the plugin directory for JAR file changes and triggers
 * automatic load/unload/reload operations.
 *
 * Runs on a dedicated daemon thread with debouncing (500ms) to handle
 * rapid file changes (e.g., during copy operations).
 *
 * Can be disabled via plugin.watch-enabled=false in configuration.
 */
public class PluginWatcher {

    private static final Logger LOG = Logger.getLogger(PluginWatcher.class.getName());
    private static final long DEBOUNCE_MS = 500;

    private final PluginManager pluginManager;
    private final PluginProperties properties;
    private WatchService watchService;
    private Thread watchThread;
    private volatile boolean running = false;

    /** Tracks recently seen events to debounce rapid changes. */
    private final Map<String, Long> recentEvents = new HashMap<>();

    public PluginWatcher(PluginManager pluginManager, PluginProperties properties) {
        this.pluginManager = pluginManager;
        this.properties = properties;
    }

    /**
     * Start the directory watcher on a daemon thread.
     */
    public void start() {
        Path pluginDir = Paths.get(properties.getPath());
        if (!Files.exists(pluginDir)) {
            LOG.warning("Plugin directory does not exist, watcher not started: " + pluginDir);
            return;
        }

        try {
            watchService = FileSystems.getDefault().newWatchService();
            pluginDir.register(watchService,
                    StandardWatchEventKinds.ENTRY_CREATE,
                    StandardWatchEventKinds.ENTRY_DELETE,
                    StandardWatchEventKinds.ENTRY_MODIFY);
        } catch (IOException e) {
            LOG.severe("Failed to register watch service: " + e.getMessage());
            return;
        }

        running = true;
        watchThread = new Thread(this::watchLoop, "plugin-watcher");
        watchThread.setDaemon(true);
        watchThread.start();
        LOG.info("Plugin watcher started, monitoring: " + pluginDir.toAbsolutePath());
    }

    /**
     * Stop the directory watcher.
     */
    public void stop() {
        running = false;
        if (watchThread != null) {
            watchThread.interrupt();
        }
        if (watchService != null) {
            try {
                watchService.close();
            } catch (IOException e) {
                LOG.warning("Failed to close watch service: " + e.getMessage());
            }
        }
        LOG.info("Plugin watcher stopped");
    }

    private void watchLoop() {
        while (running) {
            try {
                WatchKey key = watchService.poll(properties.getWatchInterval(), TimeUnit.MILLISECONDS);
                if (key == null) {
                    continue;
                }

                Path pluginDir = (Path) key.watchable();

                for (WatchEvent<?> event : key.pollEvents()) {
                    WatchEvent.Kind<?> kind = event.kind();

                    // Overflow — skip
                    if (kind == StandardWatchEventKinds.OVERFLOW) {
                        continue;
                    }

                    Path changedPath = pluginDir.resolve((Path) event.context());
                    String fileName = changedPath.getFileName().toString();

                    // Only process .jar files
                    if (!fileName.endsWith(".jar")) {
                        continue;
                    }

                    // Debounce: skip if same file was seen within DEBOUNCE_MS
                    long now = System.currentTimeMillis();
                    Long lastSeen = recentEvents.get(fileName);
                    if (lastSeen != null && (now - lastSeen) < DEBOUNCE_MS) {
                        continue;
                    }
                    recentEvents.put(fileName, now);

                    // Handle event
                    if (kind == StandardWatchEventKinds.ENTRY_CREATE) {
                        handleCreate(changedPath);
                    } else if (kind == StandardWatchEventKinds.ENTRY_DELETE) {
                        handleDelete(fileName);
                    } else if (kind == StandardWatchEventKinds.ENTRY_MODIFY) {
                        handleModify(changedPath, fileName);
                    }
                }

                key.reset();

                // Clean up old debounce entries
                long cutoff = System.currentTimeMillis() - DEBOUNCE_MS * 2;
                recentEvents.entrySet().removeIf(e -> e.getValue() < cutoff);

            } catch (InterruptedException e) {
                if (!running) break;
            } catch (Exception e) {
                LOG.warning("Watch loop error: " + e.getMessage());
            }
        }
    }

    private void handleCreate(Path jarPath) {
        LOG.info("New plugin JAR detected: " + jarPath.getFileName());
        try {
            PluginDescriptor descriptor = pluginManager.loadPlugin(jarPath);
            pluginManager.resolvePlugin(descriptor.getId());
            if (properties.isAutoStart() && descriptor.isAutoStart()) {
                pluginManager.startPlugin(descriptor.getId());
                LOG.info("Auto-started new plugin: " + descriptor.getId());
            }
        } catch (Exception e) {
            LOG.severe("Failed to load new plugin " + jarPath + ": " + e.getMessage());
        }
    }

    private void handleDelete(String fileName) {
        // Find plugin by JAR filename
        String pluginId = findPluginIdByJarName(fileName);
        if (pluginId != null) {
            LOG.info("Plugin JAR removed: " + fileName + " (plugin: " + pluginId + ")");
            try {
                pluginManager.unloadPlugin(pluginId);
                LOG.info("Auto-unloaded removed plugin: " + pluginId);
            } catch (Exception e) {
                LOG.severe("Failed to unload removed plugin " + pluginId + ": " + e.getMessage());
            }
        }
    }

    private void handleModify(Path jarPath, String fileName) {
        String pluginId = findPluginIdByJarName(fileName);
        if (pluginId != null) {
            LOG.info("Plugin JAR modified: " + fileName + " (plugin: " + pluginId + ")");
            try {
                // Stop, unload, then reload
                pluginManager.unloadPlugin(pluginId);
                PluginDescriptor descriptor = pluginManager.loadPlugin(jarPath);
                pluginManager.resolvePlugin(descriptor.getId());
                if (properties.isAutoStart() && descriptor.isAutoStart()) {
                    pluginManager.startPlugin(descriptor.getId());
                }
                LOG.info("Reloaded modified plugin: " + pluginId);
            } catch (Exception e) {
                LOG.severe("Failed to reload modified plugin " + pluginId + ": " + e.getMessage());
            }
        } else {
            // New file that appeared via modify (some OSes report create as modify)
            handleCreate(jarPath);
        }
    }

    private String findPluginIdByJarName(String jarFileName) {
        for (Map<String, Object> info : pluginManager.getAllPluginsInfo()) {
            String id = (String) info.get("id");
            try {
                Path jarPath = pluginManager.getPluginJarPath(id);
                if (jarPath.getFileName().toString().equals(jarFileName)) {
                    return id;
                }
            } catch (IllegalArgumentException e) {
                // Plugin already removed
            }
        }
        return null;
    }
}