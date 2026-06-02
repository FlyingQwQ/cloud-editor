package com.editor.extensions.agent.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

/**
 * Agent 会话实体
 */
@Data
@TableName("agent_session")
public class AgentSession {
    /**
     * 会话 ID
     */
    @TableId(type = IdType.ASSIGN_UUID)
    private String id;

    /**
     * 用户 ID
     */
    private Long userId;

    /**
     * 会话标题
     */
    private String title;

    /**
     * 项目路径
     */
    private String projectPath;

    /**
     * 消息数量
     */
    private Integer messageCount;

    /**
     * 创建时间
     */
    private Long createdAt;

    /**
     * 更新时间
     */
    private Long updatedAt;

    /**
     * 是否已删除
     */
    private Boolean deleted;
}
