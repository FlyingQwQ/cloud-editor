package com.editor.extensions.git;

import lombok.Data;

/**
 * Git 分支
 */
@Data
public class GitBranch {
    private String name;
    private boolean current;
    private boolean remote;
    private GitBranchCommit lastCommit;
}