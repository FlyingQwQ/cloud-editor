package com.editor.extensions.git;

import lombok.Data;

/**
 * Git 提交统计
 */
@Data
public class GitCommitStats {
    private int filesChanged;
    private int additions;
    private int deletions;
}