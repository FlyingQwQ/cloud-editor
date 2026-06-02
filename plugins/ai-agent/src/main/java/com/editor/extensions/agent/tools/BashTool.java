package com.editor.extensions.agent.tools;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;

/**
 * Shell 命令执行工具
 */
@Slf4j
@Component
public class BashTool implements Tool {
    private final ObjectMapper objectMapper = new ObjectMapper();

    // 默认超时时间（毫秒）
    private static final long DEFAULT_TIMEOUT = 60000;

    // 最大输出长度
    private static final int MAX_OUTPUT_LENGTH = 50000;

    @Override
    public String getName() {
        return "bash";
    }

    @Override
    public String getDescription() {
        return "Execute a shell command. Use with caution as this can modify files and system state.";
    }

    @Override
    public ObjectNode getInputSchema() {
        ObjectNode schema = objectMapper.createObjectNode();
        ObjectNode properties = objectMapper.createObjectNode();

        // command property
        ObjectNode commandProp = objectMapper.createObjectNode();
        commandProp.put("type", "string");
        commandProp.put("description", "The shell command to execute");
        properties.set("command", commandProp);

        // timeout property (optional)
        ObjectNode timeoutProp = objectMapper.createObjectNode();
        timeoutProp.put("type", "integer");
        timeoutProp.put("description", "Timeout in milliseconds (default: 60000)");
        properties.set("timeout", timeoutProp);

        schema.set("properties", properties);

        ArrayNode required = objectMapper.createArrayNode();
        required.add("command");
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
        if (input == null || !input.has("command") || input.get("command") == null) {
            return ToolResult.error("Missing required parameter: command");
        }

        String command = input.get("command").asText();
        if (command == null || command.trim().isEmpty()) {
            return ToolResult.error("Command cannot be empty");
        }

        long timeout = input.has("timeout") && input.get("timeout") != null
                ? input.get("timeout").asLong()
                : DEFAULT_TIMEOUT;

        try {
            // 确定工作目录
            File workingDir = null;
            if (context.getProjectPath() != null) {
                workingDir = context.getProjectPath().toFile();
            }

            log.info("Executing command: {} (timeout: {}ms)", command, timeout);

            // 判断操作系统
            boolean isWindows = System.getProperty("os.name").toLowerCase().contains("win");

            // 构建进程
            ProcessBuilder pb;
            if (isWindows) {
                // 在 Windows 上设置代码页为 UTF-8 (chcp 65001)
                pb = new ProcessBuilder("cmd.exe", "/c", "chcp 65001 >nul && " + command);
            } else {
                pb = new ProcessBuilder("bash", "-c", command);
            }

            if (workingDir != null && workingDir.exists()) {
                pb.directory(workingDir);
            }

            pb.redirectErrorStream(true);

            // 启动进程
            Process process = pb.start();

            // 读取输出
            // Windows 使用 UTF-8（因为已设置 chcp 65001），Linux/Mac 也使用 UTF-8
            StringBuilder output = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    if (output.length() > 0) {
                        output.append("\n");
                    }
                    output.append(line);

                    // 限制输出长度
                    if (output.length() > MAX_OUTPUT_LENGTH) {
                        output.append("\n... (output truncated)");
                        break;
                    }
                }
            }

            // 等待进程完成
            boolean finished = process.waitFor(timeout, TimeUnit.MILLISECONDS);

            if (!finished) {
                process.destroyForcibly();
                return ToolResult.error("Command timed out after " + timeout + "ms");
            }

            int exitCode = process.exitValue();

            String result = output.toString();
            if (result.isEmpty()) {
                result = "(no output)";
            }

            if (exitCode == 0) {
                log.info("Command completed successfully (exit code: 0)");
                return ToolResult.success(result);
            } else {
                log.warn("Command failed with exit code: {}", exitCode);
                return ToolResult.error("Command failed with exit code " + exitCode + ":\n" + result);
            }

        } catch (Exception e) {
            log.error("Failed to execute command: {}", command, e);
            return ToolResult.error("Failed to execute command: " + e.getMessage());
        }
    }
}
