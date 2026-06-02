package com.editor.extensions.agent.tools;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.ArrayList;
import java.util.List;

/**
 * 文件搜索工具 (Glob 模式)
 */
@Slf4j
@Component
public class GlobTool implements Tool {
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public String getName() {
        return "glob";
    }

    @Override
    public String getDescription() {
        return "Search for files matching a glob pattern. Returns a list of matching file paths.";
    }

    @Override
    public ObjectNode getInputSchema() {
        ObjectNode schema = objectMapper.createObjectNode();
        ObjectNode properties = objectMapper.createObjectNode();

        // pattern property
        ObjectNode patternProp = objectMapper.createObjectNode();
        patternProp.put("type", "string");
        patternProp.put("description", "The glob pattern to match files (e.g., '**/*.js', 'src/**/*.ts')");
        properties.set("pattern", patternProp);

        // path property (optional)
        ObjectNode pathProp = objectMapper.createObjectNode();
        pathProp.put("type", "string");
        pathProp.put("description", "The directory to search in (defaults to project root)");
        properties.set("path", pathProp);

        schema.set("properties", properties);

        ArrayNode required = objectMapper.createArrayNode();
        required.add("pattern");
        schema.set("required", required);

        return schema;
    }

    @Override
    public ToolResult execute(JsonNode input, ToolContext context) {
        // 检查参数是否存在
        if (input == null || !input.has("pattern") || input.get("pattern") == null) {
            return ToolResult.error("Missing required parameter: pattern");
        }

        String pattern = input.get("pattern").asText();
        if (pattern == null || pattern.trim().isEmpty()) {
            return ToolResult.error("Pattern cannot be empty");
        }

        String searchPath = input.has("path") && input.get("path") != null
                ? input.get("path").asText()
                : null;

        try {
            Path basePath = resolvePath(searchPath, context);

            if (!Files.exists(basePath)) {
                return ToolResult.error("Directory not found: " + basePath);
            }

            if (!Files.isDirectory(basePath)) {
                return ToolResult.error("Not a directory: " + basePath);
            }

            List<String> matches = new ArrayList<>();
            PathMatcher matcher = FileSystems.getDefault().getPathMatcher("glob:" + pattern);

            Files.walkFileTree(basePath, new SimpleFileVisitor<Path>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                    Path relativePath = basePath.relativize(file);
                    if (matcher.matches(relativePath)) {
                        matches.add(file.toString());
                    }
                    return FileVisitResult.CONTINUE;
                }

                @Override
                public FileVisitResult visitFileFailed(Path file, IOException exc) {
                    // Skip files that can't be accessed
                    return FileVisitResult.CONTINUE;
                }
            });

            log.info("Glob search '{}' found {} files", pattern, matches.size());

            if (matches.isEmpty()) {
                return ToolResult.success("No files found matching pattern: " + pattern);
            }

            StringBuilder result = new StringBuilder();
            result.append("Found ").append(matches.size()).append(" file(s):\n");
            for (String match : matches) {
                result.append(match).append("\n");
            }

            return ToolResult.success(result.toString());

        } catch (IOException e) {
            log.error("Failed to search files with pattern: {}", pattern, e);
            return ToolResult.error("Failed to search files: " + e.getMessage());
        }
    }

    /**
     * 解析路径
     */
    private Path resolvePath(String path, ToolContext context) {
        if (path == null || path.isEmpty()) {
            return context.getProjectPath();
        }

        Path resolved = Path.of(path);
        if (!resolved.isAbsolute() && context.getProjectPath() != null) {
            resolved = context.getProjectPath().resolve(path);
        }

        return resolved.normalize();
    }
}
