package com.editor.extensions.agent.dto;

import lombok.Data;

/**
 * 文件编辑记录 DTO
 */
@Data
public class FileEditRecord {
    /**
     * 记录 ID
     */
    private String id;

    /**
     * 会话 ID
     */
    private String sessionId;

    /**
     * 文件路径
     */
    private String filePath;

    /**
     * 编辑类型
     */
    private Integer editType;  // 1=create, 2=modify, 3=delete

    /**
     * 创建时间
     */
    private Long timestamp;

    /**
     * 父编辑 ID
     */
    private String parentEditId;

    /**
     * 是否可回滚
     */
    private Boolean canRollback;
}
