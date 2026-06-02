package com.editor.extensions.git;

import lombok.Data;
import java.util.List;

/**
 * Git 分支列表
 */
@Data
public class GitBranchList {
    private List<GitBranch> branches;
}