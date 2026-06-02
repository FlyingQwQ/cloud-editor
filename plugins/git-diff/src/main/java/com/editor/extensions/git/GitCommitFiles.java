package com.editor.extensions.git;

import lombok.Data;
import java.util.List;

/**
 * Git 提交文件列表
 */
@Data
public class GitCommitFiles {
    private List<GitChangedFile> files;
    private GitCommitStats stats;
}