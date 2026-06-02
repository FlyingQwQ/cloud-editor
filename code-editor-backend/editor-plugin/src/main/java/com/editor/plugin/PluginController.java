package com.editor.plugin;

import com.editor.plugin.config.PluginProperties;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

/**
 * REST controller for plugin management and frontend asset serving.
 *
 * Auth requirements:
 * - Read operations (list, details, manifest, web assets): all authenticated users
 * - Write operations (start, stop, delete): ROLE_ADMIN only
 */
@RestController
@RequestMapping("/api/plugins")
public class PluginController {

    private PluginManager pluginManager;
    private PluginProperties pluginProperties;

    public PluginController(PluginManager pluginManager, PluginProperties pluginProperties) {
        this.pluginManager = pluginManager;
        this.pluginProperties = pluginProperties;
    }

    /**
     * List all plugins with their state.
     */
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listPlugins() {
        return ResponseEntity.ok(pluginManager.getAllPluginsInfo());
    }

    /**
     * Get details of a specific plugin.
     */
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getPlugin(@PathVariable String id) {
        try {
            return ResponseEntity.ok(pluginManager.getPluginInfo(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Start a plugin. Requires ROLE_ADMIN.
     */
    @PostMapping("/{id}/start")
    public ResponseEntity<Map<String, Object>> startPlugin(@PathVariable String id) {
        try {
            pluginManager.startPlugin(id);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "pluginId", id,
                    "state", pluginManager.getPluginState(id).name()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Stop a plugin. Requires ROLE_ADMIN.
     */
    @PostMapping("/{id}/stop")
    public ResponseEntity<Map<String, Object>> stopPlugin(@PathVariable String id) {
        try {
            pluginManager.stopPlugin(id);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "pluginId", id,
                    "state", pluginManager.getPluginState(id).name()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Unload and remove a plugin. Requires ROLE_ADMIN.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deletePlugin(@PathVariable String id) {
        try {
            pluginManager.unloadPlugin(id);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "pluginId", id,
                    "state", "UNLOADED"
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Get the frontend manifest.json from a plugin JAR.
     */
    @GetMapping("/{id}/manifest")
    public ResponseEntity<Map<String, Object>> getManifest(@PathVariable String id) {
        try {
            Map<String, Object> manifest = pluginManager.readWebManifest(id);
            if (manifest == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "manifest.json not found in plugin: " + id));
            }
            return ResponseEntity.ok(manifest);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", e.getMessage()));
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to read manifest: " + e.getMessage()));
        }
    }

    /**
     * Serve a frontend asset file from a plugin JAR's web/ directory.
     * Supports caching via ETag headers.
     * Uses HttpServletRequest to extract the full path including subdirectories.
     */
    @GetMapping("/{id}/web/**")
    public ResponseEntity<byte[]> serveWebAsset(
            @PathVariable String id,
            HttpServletRequest request) {
        // Extract the path after "/web/" from the request URI
        String requestUri = request.getRequestURI();
        String webPrefix = "/api/plugins/" + id + "/web/";
        String path = requestUri.substring(requestUri.indexOf(webPrefix) + webPrefix.length());
        // URL decode the path
        try {
            path = java.net.URLDecoder.decode(path, "UTF-8");
        } catch (Exception e) {
            // Use as-is if decoding fails
        }
        try {
            byte[] content = pluginManager.readWebAsset(id, path);
            if (content == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
            }

            MediaType contentType = determineContentType(path);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(contentType);
            headers.setCacheControl("public, max-age=3600");
            // ETag based on content hash
            String etag = "\"" + content.length + "-" + Integer.toHexString(Arrays.hashCode(content)) + "\"";
            headers.setETag(etag);

            return new ResponseEntity<>(content, headers, HttpStatus.OK);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    private MediaType determineContentType(String path) {
        if (path.endsWith(".js")) return MediaType.valueOf("application/javascript");
        if (path.endsWith(".mjs")) return MediaType.valueOf("application/javascript");
        if (path.endsWith(".json")) return MediaType.APPLICATION_JSON;
        if (path.endsWith(".html")) return MediaType.TEXT_HTML;
        if (path.endsWith(".css")) return MediaType.valueOf("text/css");
        if (path.endsWith(".svg")) return MediaType.valueOf("image/svg+xml");
        if (path.endsWith(".png")) return MediaType.IMAGE_PNG;
        if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return MediaType.IMAGE_JPEG;
        if (path.endsWith(".md")) return MediaType.valueOf("text/markdown");
        if (path.endsWith(".ico")) return MediaType.valueOf("image/x-icon");
        return MediaType.APPLICATION_OCTET_STREAM;
    }
}