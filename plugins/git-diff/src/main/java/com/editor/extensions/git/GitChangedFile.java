package com.editor.extensions.git;

import lombok.Data;

/**
 * Git 变更文件
 */
@Data
public class GitChangedFile {
    private String path;
    private String oldPath;
    private String status;
    private int additions;
    private int deletions;
    private boolean binary;
}