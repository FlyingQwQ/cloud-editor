package com.editor.plugin;

/**
 * Plugin lifecycle states.
 *
 * State transitions:
 *   LOADED    → RESOLVED   (dependencies verified)
 *   RESOLVED  → STARTING   (start initiated)
 *   STARTING  → ACTIVE     (start completed)
 *   ACTIVE    → STOPPING   (stop initiated)
 *   STOPPING  → RESOLVED   (stop completed)
 *   RESOLVED  → UNLOADED   (JAR removed, ClassLoader closed)
 *   STARTING  → FAILED     (start failed)
 *   FAILED    → RESOLVED   (can retry start)
 */
public enum PluginState {

    /** Plugin JAR loaded and descriptor parsed, but dependencies not yet verified. */
    LOADED,

    /** Dependencies verified, plugin is ready to be started. */
    RESOLVED,

    /** Plugin is being started (beans registering, entry class initializing). */
    STARTING,

    /** Plugin is fully active and running. */
    ACTIVE,

    /** Plugin is being stopped (beans unregistering, cleanup). */
    STOPPING,

    /** Plugin failed to start. Can be retried from RESOLVED state. */
    FAILED,

    /** Plugin JAR has been removed, ClassLoader closed. */
    UNLOADED;

    /**
     * Check if the plugin can be started from this state.
     */
    public boolean canStart() {
        return this == RESOLVED || this == FAILED;
    }

    /**
     * Check if the plugin can be stopped from this state.
     */
    public boolean canStop() {
        return this == ACTIVE;
    }

    /**
     * Check if the plugin can be unloaded from this state.
     */
    public boolean canUnload() {
        return this == RESOLVED || this == FAILED || this == LOADED;
    }
}