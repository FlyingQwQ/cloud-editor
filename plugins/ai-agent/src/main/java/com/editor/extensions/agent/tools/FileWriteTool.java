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
 * 文件写入工具
 */
@Slf4j
@Component
public class FileWriteTool implements Tool {
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public String getName() {
        return "file_write";
    }

    @Override
    public String getDescription() {
        return "Write content to a file. Creates the file if it doesn't exist, overwrites if it does.";
    }

    @Override
    public ObjectNode getInputSchema() {
        ObjectNode schema = objectMapper.createObjectNode();
        ObjectNode properties = objectMapper.createObjectNode();

        // path property
        ObjectNode pathProp = objectMapper.createObjectNode();
        pathProp.put("type", "string");
        pathProp.put("description", "The absolute path to the file to write");
        properties.set("path", pathProp);

        // content property
        ObjectNode contentProp = objectMapper.createObjectNode();
        contentProp.put("type", "string");
        contentProp.put("description", "The content to write to the file");
        properties.set("content", contentProp);

        schema.set("properties", properties);

        ArrayNode required = objectMapper.createArrayNode();
        required.add("path");
        required.add("content");
        schema.set("required", required);

        return schema;
    }

    @Override
    public boolean requiresConfirmation() {
        return true;
    }

    @Override
    public boolean isDangerous() {
        return true;
    }

    @Override
    public ToolResult execute(JsonNode input, ToolContext context) {
        // 检查参数是否存在
        if (input == null || !input.has("path") || input.get("path") == null) {
            return ToolResult.error("Missing required parameter: path");
        }
        if (!input.has("content") || input.get("content") == null) {
            return ToolResult.error("Missing required parameter: content");
        }

        String filePath = input.get("path").asText();
        if (filePath == null || filePath.trim().isEmpty()) {
            return ToolResult.error("Path cannot be empty");
        }

        String content = input.get("content").asText();
        if (content == null) {
            content = "";
        }

        try {
            Path path = resolvePath(filePath, context);

            // 读取原始内容（用于回滚）
            String oldContent = null;
            boolean fileExists = Files.exists(path);

            if (fileExists) {
                oldContent = Files.readString(path, StandardCharsets.UTF_8);
            }

            // 确保父目录存在
            Path parentDir = path.getParent();
            if (parentDir != null && !Files.exists(parentDir)) {
                Files.createDirectories(parentDir);
            }

            // 写入文件
            Files.writeString(path, content, StandardCharsets.UTF_8);

            log.info("Wrote file: {} ({} bytes)", filePath, content.length());

            return ToolResult.edit(
                    path.toString(),
                    oldContent,
                    content
            );

        } catch (IOException e) {
            log.error("Failed to write file: {}", filePath, e);
            return ToolResult.error("Failed to write file: " + e.getMessage());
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
