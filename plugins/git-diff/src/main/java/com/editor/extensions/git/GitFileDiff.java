package com.editor.extensions.git;

import lombok.Data;

/**
 * Git 文件差异
 */
@Data
public class GitFileDiff {
    private String filePath;
    private String status;
    private boolean binary;
    private String oldContent;
    private String newContent;
    private String language;
}