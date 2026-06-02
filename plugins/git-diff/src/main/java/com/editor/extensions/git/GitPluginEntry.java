package com.editor.extensions.git;

import com.editor.plugin.PluginContext;
import com.editor.plugin.PluginEntry;

/**
 * Git Diff plugin entry point.
 * Initializes the git system when the plugin starts.
 */
public class GitPluginEntry implements PluginEntry {

    @Override
    public void onStart(PluginContext context) {
        context.log("Git Diff plugin starting...");

        // The Spring component scanning will auto-register:
        // - GitController
        // - GitService
        // - GitModule
        // No manual registration needed

        context.log("Git Diff plugin started successfully");
    }

    @Override
    public void onStop(PluginContext context) {
        context.log("Git Diff plugin stopped");
    }
}