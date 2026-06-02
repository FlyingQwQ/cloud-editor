package com.editor.extensions.agent.dto;

import lombok.Data;
import java.util.Map;

/**
 * 工具调用 DTO
 */
@Data
public class ToolCallDTO {
    /**
     * 工具调用 ID
     */
    private String id;

    /**
     * 工具名称
     */
    private String name;

    /**
     * 工具输入参数
     */
    private Map<String, Object> input;

    /**
     * 会话 ID
     */
    private String sessionId;

    /**
     * 项目路径
     */
    private String projectPath;
}
