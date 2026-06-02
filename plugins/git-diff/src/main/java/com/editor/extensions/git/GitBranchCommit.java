package com.editor.extensions.git;

import lombok.Data;

/**
 * Git 分支最后提交
 */
@Data
public class GitBranchCommit {
    private String hash;
    private String message;
    private long date;
}