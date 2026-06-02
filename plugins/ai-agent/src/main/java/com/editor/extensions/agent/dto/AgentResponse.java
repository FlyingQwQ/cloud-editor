package com.editor.extensions.agent.dto;

import lombok.Data;
import lombok.Builder;

/**
 * Agent 响应 DTO
 */
@Data
@Builder
public class AgentResponse {
    /**
     * 响应类型
     */
    private String type;  // message, tool_use, tool_result, error, done

    /**
     * 响应数据
     */
    private Object data;

    /**
     * 会话 ID
     */
    private String sessionId;

    /**
     * 消息 ID
     */
    private String messageId;

    /**
     * 错误信息
     */
    private String error;

    /**
     * 创建消息响应
     */
    public static AgentResponse message(String content) {
        return AgentResponse.builder()
                .type("message")
                .data(content)
                .build();
    }

    /**
     * 创建工具调用响应
     */
    public static AgentResponse toolUse(ToolCallDTO toolCall) {
        return AgentResponse.builder()
                .type("tool_use")
                .data(toolCall)
                .build();
    }

    /**
     * 创建工具结果响应
     */
    public static AgentResponse toolResult(String toolUseId, String result, boolean isError) {
        return AgentResponse.builder()
                .type("tool_result")
                .data(new ToolResultData(toolUseId, result, isError))
                .build();
    }

    /**
     * 创建错误响应
     */
    public static AgentResponse error(String message) {
        return AgentResponse.builder()
                .type("error")
                .error(message)
                .build();
    }

    /**
     * 创建完成响应
     */
    public static AgentResponse done() {
        return AgentResponse.builder()
                .type("done")
                .build();
    }

    @Data
    public static class ToolResultData {
        private String toolUseId;
        private String content;
        private boolean isError;

        public ToolResultData(String toolUseId, String content, boolean isError) {
            this.toolUseId = toolUseId;
            this.content = content;
            this.isError = isError;
        }
    }
}
