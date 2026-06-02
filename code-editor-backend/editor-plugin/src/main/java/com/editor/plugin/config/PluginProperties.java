package com.editor.plugin.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuration properties for the plugin system.
 *
 * Example application.yml:
 *   plugin:
 *     path: ./plugins
 *     auto-start: true
 *     watch-enabled: true
 *     watch-interval: 3000
 */
@ConfigurationProperties(prefix = "plugin")
public class PluginProperties {

    /** Directory to scan for plugin JARs. */
    private String path = "./plugins";

    /** Whether to auto-start plugins after loading. */
    private boolean autoStart = true;

    /** Whether to watch the plugin directory for changes (hot-deploy). */
    private boolean watchEnabled = true;

    /** Directory watch polling interval in milliseconds. */
    private long watchInterval = 3000;

    /** Supported API version — plugins must declare a compatible api-version. */
    private String apiVersion = "1.0.0";

    public String getPath() {
        return path;
    }

    public void setPath(String path) {
        this.path = path;
    }

    public boolean isAutoStart() {
        return autoStart;
    }

    public void setAutoStart(boolean autoStart) {
        this.autoStart = autoStart;
    }

    public boolean isWatchEnabled() {
        return watchEnabled;
    }

    public void setWatchEnabled(boolean watchEnabled) {
        this.watchEnabled = watchEnabled;
    }

    public long getWatchInterval() {
        return watchInterval;
    }

    public void setWatchInterval(long watchInterval) {
        this.watchInterval = watchInterval;
    }

    public String getApiVersion() {
        return apiVersion;
    }

    public void setApiVersion(String apiVersion) {
        this.apiVersion = apiVersion;
    }
}