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
 * 文件编辑工具
 */
@Slf4j
@Component
public class FileEditTool implements Tool {
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public String getName() {
        return "file_edit";
    }

    @Override
    public String getDescription() {
        return "Edit a file by replacing specific text. Finds and replaces occurrences of old_string with new_string.";
    }

    @Override
    public ObjectNode getInputSchema() {
        ObjectNode schema = objectMapper.createObjectNode();
        ObjectNode properties = objectMapper.createObjectNode();

        // path property
        ObjectNode pathProp = objectMapper.createObjectNode();
        pathProp.put("type", "string");
        pathProp.put("description", "The absolute path to the file to edit");
        properties.set("path", pathProp);

        // old_string property
        ObjectNode oldStringProp = objectMapper.createObjectNode();
        oldStringProp.put("type", "string");
        oldStringProp.put("description", "The text to search for and replace");
        properties.set("old_string", oldStringProp);

        // new_string property
        ObjectNode newStringProp = objectMapper.createObjectNode();
        newStringProp.put("type", "string");
        newStringProp.put("description", "The text to replace with");
        properties.set("new_string", newStringProp);

        // replace_all property (optional)
        ObjectNode replaceAllProp = objectMapper.createObjectNode();
        replaceAllProp.put("type", "boolean");
        replaceAllProp.put("description", "Replace all occurrences (default: false)");
        properties.set("replace_all", replaceAllProp);

        schema.set("properties", properties);

        ArrayNode required = objectMapper.createArrayNode();
        required.add("path");
        required.add("old_string");
        required.add("new_string");
        schema.set("required", required);

        return schema;
    }

    @Override
    public boolean requiresConfirmation() {
        return true;
    }

    @Override
    public ToolResult execute(JsonNode input, ToolContext context) {
        // 检查参数是否存在
        if (input == null || !input.has("path") || input.get("path") == null) {
            return ToolResult.error("Missing required parameter: path");
        }
        if (!input.has("old_string") || input.get("old_string") == null) {
            return ToolResult.error("Missing required parameter: old_string");
        }
        if (!input.has("new_string") || input.get("new_string") == null) {
            return ToolResult.error("Missing required parameter: new_string");
        }

        String filePath = input.get("path").asText();
        if (filePath == null || filePath.trim().isEmpty()) {
            return ToolResult.error("Path cannot be empty");
        }

        String oldString = input.get("old_string").asText();
        String newString = input.get("new_string").asText();
        boolean replaceAll = input.has("replace_all") && input.get("replace_all") != null
                && input.get("replace_all").asBoolean();

        try {
            Path path = resolvePath(filePath, context);

            if (!Files.exists(path)) {
                return ToolResult.error("File not found: " + filePath);
            }

            // 读取原始内容
            String oldContent = Files.readString(path, StandardCharsets.UTF_8);

            // 检查 old_string 是否存在
            if (!oldContent.contains(oldString)) {
                return ToolResult.error("Text not found in file: " + oldString.substring(0, Math.min(50, oldString.length())));
            }

            // 执行替换
            String newContent;
            if (replaceAll) {
                newContent = oldContent.replace(oldString, newString);
            } else {
                // 只替换第一个匹配
                int index = oldContent.indexOf(oldString);
                if (index == -1) {
                    return ToolResult.error("Text not found in file");
                }
                newContent = oldContent.substring(0, index) + newString + oldContent.substring(index + oldString.length());
            }

            // 写入文件
            Files.writeString(path, newContent, StandardCharsets.UTF_8);

            log.info("Edited file: {} (replaced {} occurrence(s))", filePath, replaceAll ? "all" : "1");

            return ToolResult.edit(
                    path.toString(),
                    oldContent,
                    newContent
            );

        } catch (IOException e) {
            log.error("Failed to edit file: {}", filePath, e);
            return ToolResult.error("Failed to edit file: " + e.getMessage());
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
