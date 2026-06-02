package com.editor.extensions.agent.dto;

import lombok.Data;
import java.util.List;

/**
 * 会话 DTO
 */
@Data
public class SessionDTO {
    /**
     * 会话 ID
     */
    private String id;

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
     * 消息列表
     */
    private List<MessageDTO> messages;
}
