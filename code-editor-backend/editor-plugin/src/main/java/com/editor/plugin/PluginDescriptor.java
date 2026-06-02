package com.editor.plugin;

/**
 * Plugin descriptor parsed from META-INF/plugin.properties inside a plugin JAR.
 */
public class PluginDescriptor {

    private String id;
    private String name;
    private String version;
    private String description;
    private String mainClass;
    private String apiVersion;

    private String author;
    private String icon;
    private String homepage;
    private String license;
    private String dependencies;
    private String componentScan;
    private String mapperScan;
    private boolean autoStart = true;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getVersion() {
        return version;
    }

    public void setVersion(String version) {
        this.version = version;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getMainClass() {
        return mainClass;
    }

    public void setMainClass(String mainClass) {
        this.mainClass = mainClass;
    }

    public String getApiVersion() {
        return apiVersion;
    }

    public void setApiVersion(String apiVersion) {
        this.apiVersion = apiVersion;
    }

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
    }

    public String getIcon() {
        return icon;
    }

    public void setIcon(String icon) {
        this.icon = icon;
    }

    public String getHomepage() {
        return homepage;
    }

    public void setHomepage(String homepage) {
        this.homepage = homepage;
    }

    public String getLicense() {
        return license;
    }

    public void setLicense(String license) {
        this.license = license;
    }

    public String getDependencies() {
        return dependencies;
    }

    public void setDependencies(String dependencies) {
        this.dependencies = dependencies;
    }

    public String getComponentScan() {
        return componentScan;
    }

    public void setComponentScan(String componentScan) {
        this.componentScan = componentScan;
    }

    public String getMapperScan() {
        return mapperScan;
    }

    public void setMapperScan(String mapperScan) {
        this.mapperScan = mapperScan;
    }

    public boolean isAutoStart() {
        return autoStart;
    }

    public void setAutoStart(boolean autoStart) {
        this.autoStart = autoStart;
    }

    /**
     * Parse plugin.properties content into a PluginDescriptor.
     */
    public static PluginDescriptor fromProperties(String propertiesContent) {
        PluginDescriptor descriptor = new PluginDescriptor();
        String[] lines = propertiesContent.split("\n");
        for (String line : lines) {
            line = line.trim();
            if (line.isEmpty() || line.startsWith("#")) {
                continue;
            }
            int eqIndex = line.indexOf('=');
            if (eqIndex == -1) {
                continue;
            }
            String key = line.substring(0, eqIndex).trim();
            String value = line.substring(eqIndex + 1).trim();

            switch (key) {
                case "plugin.id" -> descriptor.setId(value);
                case "plugin.name" -> descriptor.setName(value);
                case "plugin.version" -> descriptor.setVersion(value);
                case "plugin.description" -> descriptor.setDescription(value);
                case "plugin.main-class" -> descriptor.setMainClass(value);
                case "plugin.api-version" -> descriptor.setApiVersion(value);
                case "plugin.author" -> descriptor.setAuthor(value);
                case "plugin.icon" -> descriptor.setIcon(value);
                case "plugin.homepage" -> descriptor.setHomepage(value);
                case "plugin.license" -> descriptor.setLicense(value);
                case "plugin.dependencies" -> descriptor.setDependencies(value);
                case "plugin.component-scan" -> descriptor.setComponentScan(value);
                case "plugin.mapper-scan" -> descriptor.setMapperScan(value);
                case "plugin.auto-start" -> descriptor.setAutoStart(Boolean.parseBoolean(value));
            }
        }
        return descriptor;
    }

    @Override
    public String toString() {
        return "PluginDescriptor{" +
                "id='" + id + '\'' +
                ", name='" + name + '\'' +
                ", version='" + version + '\'' +
                ", mainClass='" + mainClass + '\'' +
                ", state=" +
                '}';
    }
}