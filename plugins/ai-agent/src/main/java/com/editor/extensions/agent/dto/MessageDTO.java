package com.editor.extensions.agent.dto;

import lombok.Data;
import java.util.List;

/**
 * 消息 DTO
 */
@Data
public class MessageDTO {
    /**
     * 消息 ID
     */
    private String id;

    /**
     * 会话 ID
     */
    private String sessionId;

    /**
     * 消息角色
     */
    private String role;  // user, assistant, system

    /**
     * 消息内容
     */
    private String content;

    /**
     * 工具调用列表
     */
    private List<ToolCallDTO> toolCalls;

    /**
     * 工具调用 ID（如果是工具结果）
     */
    private String toolCallId;

    /**
     * 创建时间
     */
    private Long createdAt;
}
