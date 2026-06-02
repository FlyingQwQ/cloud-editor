package com.editor.extensions.agent.service;

import com.editor.extensions.agent.dto.ToolCallDTO;
import com.editor.extensions.agent.tools.Tool;
import com.editor.extensions.agent.tools.ToolContext;
import com.editor.extensions.agent.tools.ToolRegistry;
import com.editor.extensions.agent.tools.ToolResult;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 工具执行器
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ToolExecutor {
    private final ToolRegistry toolRegistry;
    private final FileEditHistoryManager editHistoryManager;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * 执行工具调用
     */
    public ToolResult execute(ToolCallDTO toolCall, ToolContext context) {
        String toolName = toolCall.getName();
        Tool tool = toolRegistry.get(toolName);

        if (tool == null) {
            log.warn("Unknown tool: {}", toolName);
            return ToolResult.error("Unknown tool: " + toolName);
        }

        try {
            // 转换输入参数为 JsonNode
            JsonNode input = objectMapper.valueToTree(toolCall.getInput());

            // 执行工具
            ToolResult result = tool.execute(input, context);

            // 如果是文件编辑操作，记录编辑历史
            if (result.isSuccess() && result.isEdit()) {
                int editType = determineEditType(toolName, result);
                editHistoryManager.recordEdit(
                        context.getSessionId(),
                        result.getEditedFilePath(),
                        result.getOldContent(),
                        result.getNewContent(),
                        editType
                );
            }

            log.info("Tool {} executed successfully: {}", toolName, result.isSuccess());
            return result;

        } catch (Exception e) {
            log.error("Failed to execute tool: {}", toolName, e);
            return ToolResult.error("Tool execution failed: " + e.getMessage());
        }
    }

    /**
     * 确定编辑类型
     */
    private int determineEditType(String toolName, ToolResult result) {
        if ("file_write".equals(toolName)) {
            // 如果原始内容为空，则是创建
            if (result.getOldContent() == null || result.getOldContent().isEmpty()) {
                return FileEditHistoryManager.EDIT_TYPE_CREATE;
            }
            return FileEditHistoryManager.EDIT_TYPE_MODIFY;
        }
        if ("file_edit".equals(toolName)) {
            return FileEditHistoryManager.EDIT_TYPE_MODIFY;
        }
        return FileEditHistoryManager.EDIT_TYPE_MODIFY;
    }

    /**
     * 获取工具定义列表
     */
    public Object getToolDefinitions() {
        return toolRegistry.getDefinitions();
    }
}