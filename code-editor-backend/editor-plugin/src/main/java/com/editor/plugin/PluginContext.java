package com.editor.plugin;

import org.springframework.context.ApplicationContext;

import javax.sql.DataSource;
import java.nio.file.Path;
import java.util.logging.Logger;

/**
 * Context provided to plugins during onStart/onStop lifecycle callbacks.
 * Gives plugins access to shared services, their own data directory,
 * and their own isolated DataSource.
 */
public class PluginContext {

    private static final Logger LOG = Logger.getLogger(PluginContext.class.getName());

    private final String pluginId;
    private final Path pluginPath;
    private final Path dataPath;
    private final ApplicationContext applicationContext;
    private final DataSource dataSource;

    public PluginContext(String pluginId, Path pluginPath, Path dataPath,
                         ApplicationContext applicationContext, DataSource dataSource) {
        this.pluginId = pluginId;
        this.pluginPath = pluginPath;
        this.dataPath = dataPath;
        this.applicationContext = applicationContext;
        this.dataSource = dataSource;
    }

    /**
     * Get the unique plugin identifier.
     */
    public String getPluginId() {
        return pluginId;
    }

    /**
     * Get the path to the plugin JAR file.
     */
    public Path getPluginPath() {
        return pluginPath;
    }

    /**
     * Get the plugin's isolated data directory.
     * Located at ./data/plugins/{pluginId}/
     */
    public Path getDataPath() {
        return dataPath;
    }

    /**
     * Get the Spring ApplicationContext for bean lookup.
     * Plugins should use this to access shared services, NOT to register beans.
     * Bean registration is handled by PluginManager.
     */
    public ApplicationContext getApplicationContext() {
        return applicationContext;
    }

    /**
     * Get the plugin's isolated DataSource.
     * Points to ./data/plugins/{pluginId}/plugin.db (SQLite).
     */
    public DataSource getDataSource() {
        return dataSource;
    }

    /**
     * Log a message with the plugin ID prefix.
     */
    public void log(String message) {
        LOG.info("[" + pluginId + "] " + message);
    }

    /**
     * Log a warning with the plugin ID prefix.
     */
    public void logWarning(String message) {
        LOG.warning("[" + pluginId + "] " + message);
    }

    /**
     * Log an error with the plugin ID prefix.
     */
    public void logError(String message) {
        LOG.severe("[" + pluginId + "] " + message);
    }
}