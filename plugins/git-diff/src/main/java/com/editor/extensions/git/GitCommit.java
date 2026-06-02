package com.editor.extensions.git;

import lombok.Data;
import java.util.List;

/**
 * Git 提交信息
 */
@Data
public class GitCommit {
    private String hash;
    private String shortHash;
    private String message;
    private GitAuthor author;
    private long timestamp;
    private String dateRelative;
    private String dateFormatted;
    private List<String> parents;
    private boolean merge;
}