package com.editor.plugin;

/**
 * Plugin entry point interface.
 * Every plugin JAR must contain a class implementing this interface,
 * declared as plugin.main-class in META-INF/plugin.properties.
 */
public interface PluginEntry {

    /**
     * Called when the plugin is started.
     * Register services, controllers, and perform initialization here.
     *
     * @param context PluginContext providing access to shared services
     */
    void onStart(PluginContext context);

    /**
     * Called when the plugin is stopped.
     * Clean up resources, close connections, and perform shutdown here.
     *
     * @param context PluginContext providing access to shared services
     */
    void onStop(PluginContext context);
}