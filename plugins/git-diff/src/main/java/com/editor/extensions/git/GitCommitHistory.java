package com.editor.extensions.git;

import lombok.Data;
import java.util.List;

/**
 * Git 提交历史
 */
@Data
public class GitCommitHistory {
    private List<GitCommit> commits;
    private boolean hasMore;
    private int totalCount;
}