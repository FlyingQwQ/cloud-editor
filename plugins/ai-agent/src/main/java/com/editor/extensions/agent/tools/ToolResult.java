package com.editor.extensions.agent.tools;

import lombok.Data;
import lombok.Builder;

/**
 * 工具执行结果
 */
@Data
@Builder
public class ToolResult {
    /**
     * 是否成功
     */
    private boolean success;

    /**
     * 结果内容
     */
    private String content;

    /**
     * 错误信息
     */
    private String error;

    /**
     * 是否需要记录编辑历史
     */
    private boolean isEdit;

    /**
     * 编辑的文件路径
     */
    private String editedFilePath;

    /**
     * 原始内容
     */
    private String oldContent;

    /**
     * 新内容
     */
    private String newContent;

    /**
     * 创建成功结果
     */
    public static ToolResult success(String content) {
        return ToolResult.builder()
                .success(true)
                .content(content)
                .build();
    }

    /**
     * 创建编辑结果
     */
    public static ToolResult edit(String filePath, String oldContent, String newContent) {
        return ToolResult.builder()
                .success(true)
                .isEdit(true)
                .editedFilePath(filePath)
                .oldContent(oldContent)
                .newContent(newContent)
                .content("File edited successfully: " + filePath)
                .build();
    }

    /**
     * 创建错误结果
     */
    public static ToolResult error(String error) {
        return ToolResult.builder()
                .success(false)
                .error(error)
                .content("Error: " + error)
                .build();
    }

    /**
     * 是否是错误结果
     */
    public boolean isError() {
        return !success;
    }
}
