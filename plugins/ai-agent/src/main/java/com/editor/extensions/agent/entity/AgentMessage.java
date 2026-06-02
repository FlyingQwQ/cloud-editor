package com.editor.extensions.agent.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

/**
 * Agent 消息实体
 */
@Data
@TableName("agent_message")
public class AgentMessage {
    /**
     * 消息 ID
     */
    @TableId(type = IdType.ASSIGN_UUID)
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
     * 工具调用 JSON
     */
    private String toolCalls;

    /**
     * 工具调用 ID
     */
    private String toolCallId;

    /**
     * 是否为工具结果
     */
    private Boolean isToolResult;

    /**
     * 创建时间
     */
    private Long createdAt;
}
