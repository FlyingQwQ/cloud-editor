package com.editor.extensions.git;

import lombok.Data;
import java.util.List;

/**
 * Git 状态
 */
@Data
public class GitStatus {
    private boolean gitRepo;
    private String currentBranch;
    private boolean detachedHead;
    private boolean uncommittedChanges;
    private int ahead;
    private int behind;
}