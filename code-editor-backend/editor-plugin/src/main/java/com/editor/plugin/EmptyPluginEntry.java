package com.editor.plugin;

/**
 * Empty plugin entry point for frontend-only plugins.
 * Plugins that only provide frontend assets (no Java backend code)
 * can use this class as their plugin.main-class.
 */
public class EmptyPluginEntry implements PluginEntry {

    @Override
    public void onStart(PluginContext context) {
        context.log("Frontend-only plugin started (no backend components)");
    }

    @Override
    public void onStop(PluginContext context) {
        context.log("Frontend-only plugin stopped");
    }
}