package com.editor.extensions.git;

import lombok.Data;

/**
 * Git 作者信息
 */
@Data
public class GitAuthor {
    private String name;
    private String email;
}