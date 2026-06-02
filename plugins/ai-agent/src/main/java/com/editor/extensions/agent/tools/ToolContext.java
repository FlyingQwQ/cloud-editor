package com.editor.extensions.agent.tools;

import lombok.Data;
import java.nio.file.Path;

/**
 * 工具执行上下文
 */
@Data
public class ToolContext {
    /**
     * 会话 ID
     */
    private String sessionId;

    /**
     * 项目根路径
     */
    private Path projectPath;

    /**
     * 用户 ID
     */
    private Long userId;

    /**
     * 是否允许执行
     */
    private boolean allowed;

    /**
     * 创建工具上下文
     */
    public static ToolContext create(String sessionId, String projectPath, Long userId) {
        ToolContext context = new ToolContext();
        context.setSessionId(sessionId);
        context.setProjectPath(projectPath != null ? Path.of(projectPath) : null);
        context.setUserId(userId);
        context.setAllowed(true);
        return context;
    }
}
