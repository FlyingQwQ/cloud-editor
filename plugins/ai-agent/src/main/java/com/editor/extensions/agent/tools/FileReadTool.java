package com.editor.extensions.agent.tools;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * 文件读取工具
 */
@Slf4j
@Component
public class FileReadTool implements Tool {
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public String getName() {
        return "file_read";
    }

    @Override
    public String getDescription() {
        return "Read the contents of a file. Returns the file content as a string.";
    }

    @Override
    public ObjectNode getInputSchema() {
        ObjectNode schema = objectMapper.createObjectNode();
        ObjectNode properties = objectMapper.createObjectNode();

        // path property
        ObjectNode pathProp = objectMapper.createObjectNode();
        pathProp.put("type", "string");
        pathProp.put("description", "The absolute path to the file to read");
        properties.set("path", pathProp);

        // offset property (optional)
        ObjectNode offsetProp = objectMapper.createObjectNode();
        offsetProp.put("type", "integer");
        offsetProp.put("description", "The line number to start reading from (1-based, optional)");
        properties.set("offset", offsetProp);

        // limit property (optional)
        ObjectNode limitProp = objectMapper.createObjectNode();
        limitProp.put("type", "integer");
        limitProp.put("description", "The number of lines to read (optional)");
        properties.set("limit", limitProp);

        schema.set("properties", properties);

        ArrayNode required = objectMapper.createArrayNode();
        required.add("path");
        schema.set("required", required);

        return schema;
    }

    @Override
    public ToolResult execute(JsonNode input, ToolContext context) {
        // 检查参数是否存在
        if (input == null || !input.has("path") || input.get("path") == null) {
            return ToolResult.error("Missing required parameter: path");
        }

        String filePath = input.get("path").asText();
        if (filePath == null || filePath.trim().isEmpty()) {
            return ToolResult.error("Path cannot be empty");
        }

        int offset = input.has("offset") && input.get("offset") != null
                ? input.get("offset").asInt(1)
                : 1;
        int limit = input.has("limit") && input.get("limit") != null
                ? input.get("limit").asInt(0)
                : 0;

        try {
            Path path = resolvePath(filePath, context);

            if (!Files.exists(path)) {
                return ToolResult.error("File not found: " + filePath);
            }

            if (!Files.isRegularFile(path)) {
                return ToolResult.error("Not a regular file: " + filePath);
            }

            // 读取文件内容
            String content = Files.readString(path, StandardCharsets.UTF_8);

            // 如果指定了 offset 或 limit，进行行处理
            if (offset > 1 || limit > 0) {
                String[] lines = content.split("\n");
                int startLine = Math.max(0, offset - 1);
                int endLine = limit > 0 ? Math.min(lines.length, startLine + limit) : lines.length;

                StringBuilder result = new StringBuilder();
                for (int i = startLine; i < endLine; i++) {
                    result.append(i + 1).append("\t").append(lines[i]);
                    if (i < endLine - 1) {
                        result.append("\n");
                    }
                }
                content = result.toString();
            }

            log.info("Read file: {} ({} bytes)", filePath, content.length());
            return ToolResult.success(content);

        } catch (IOException e) {
            log.error("Failed to read file: {}", filePath, e);
            return ToolResult.error("Failed to read file: " + e.getMessage());
        }
    }

    /**
     * 解析文件路径
     */
    private Path resolvePath(String filePath, ToolContext context) {
        Path path = Path.of(filePath);

        // 如果是相对路径，相对于项目根目录
        if (!path.isAbsolute() && context.getProjectPath() != null) {
            path = context.getProjectPath().resolve(filePath);
        }

        return path.normalize();
    }
}
