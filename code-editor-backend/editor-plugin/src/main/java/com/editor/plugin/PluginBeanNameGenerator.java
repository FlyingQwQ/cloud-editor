package com.editor.plugin;

import org.springframework.beans.factory.support.BeanDefinitionRegistry;
import org.springframework.beans.factory.support.BeanNameGenerator;
import org.springframework.util.ClassUtils;

/**
 * Bean name generator that prefixes bean names with the plugin ID
 * to avoid collisions between plugins and the host application.
 *
 * Generated name format: {pluginId}:{shortClassName}
 * Example: my-plugin:MyController
 */
public class PluginBeanNameGenerator implements BeanNameGenerator {

    private final String pluginId;

    public PluginBeanNameGenerator(String pluginId) {
        this.pluginId = pluginId;
    }

    @Override
    public String generateBeanName(org.springframework.beans.factory.config.BeanDefinition definition,
                                   BeanDefinitionRegistry registry) {
        String className = definition.getBeanClassName();
        if (className == null) {
            return pluginId + ":anonymous_" + System.identityHashCode(definition);
        }
        String shortName = ClassUtils.getShortName(className);
        return pluginId + ":" + shortName;
    }
}