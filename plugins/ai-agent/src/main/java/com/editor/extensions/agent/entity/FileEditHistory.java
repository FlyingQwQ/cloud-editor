package com.editor.extensions.agent.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

/**
 * 文件编辑历史实体
 */
@Data
@TableName("file_edit_history")
public class FileEditHistory {
    /**
     * 记录 ID
     */
    @TableId(type = IdType.ASSIGN_UUID)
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
     * 原始内容（Base64 编码存储）
     */
    private String oldContent;

    /**
     * 新内容（Base64 编码存储）
     */
    private String newContent;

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
     * 是否已回滚
     */
    private Boolean rolledBack;
}
