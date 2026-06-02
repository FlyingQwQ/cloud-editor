package com.editor.extensions.agent.dto;

import lombok.Data;
import java.util.List;

/**
 * Agent 请求 DTO
 */
@Data
public class AgentRequest {
    /**
     * 会话 ID
     */
    private String sessionId;

    /**
     * 消息内容
     */
    private String content;

    /**
     * 附件列表
     */
    private List<Attachment> attachments;

    /**
     * 项目路径
     */
    private String projectPath;

    @Data
    public static class Attachment {
        private String type;  // file, image
        private String path;
        private String content;
    }
}
