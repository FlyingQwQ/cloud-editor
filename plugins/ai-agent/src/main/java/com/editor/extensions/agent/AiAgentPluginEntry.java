package com.editor.extensions.agent;

import com.editor.plugin.PluginContext;
import com.editor.plugin.PluginEntry;

/**
 * AI Agent plugin entry point.
 * Initializes the agent system when the plugin starts.
 */
public class AiAgentPluginEntry implements PluginEntry {

    @Override
    public void onStart(PluginContext context) {
        context.log("AI Agent plugin starting...");

        // The Spring component scanning will auto-register:
        // - AgentController
        // - AgentService
        // - Tool implementations
        // - Configuration classes
        // No manual registration needed

        context.log("AI Agent plugin started successfully");
    }

    @Override
    public void onStop(PluginContext context) {
        context.log("AI Agent plugin stopped");
    }
}