package com.editor.plugin.config;

import com.editor.plugin.PluginManager;
import com.editor.plugin.PluginWatcher;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Auto-configuration for the plugin system.
 * Initializes PluginManager and optionally PluginWatcher based on configuration.
 */
@Configuration
@EnableConfigurationProperties(PluginProperties.class)
public class PluginAutoConfiguration {

    @Bean
    public PluginManager pluginManager(PluginProperties pluginProperties) {
        PluginManager manager = new PluginManager(pluginProperties);
        // initialize() is called via SmartInitializingSingleton.afterSingletonsInstantiated()
        // after all beans (including ApplicationContext) are ready
        return manager;
    }

    @Bean
    @ConditionalOnProperty(name = "plugin.watch-enabled", havingValue = "true", matchIfMissing = true)
    public PluginWatcher pluginWatcher(PluginManager pluginManager, PluginProperties pluginProperties) {
        PluginWatcher watcher = new PluginWatcher(pluginManager, pluginProperties);
        watcher.start();
        return watcher;
    }
}