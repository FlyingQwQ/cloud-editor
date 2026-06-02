package com.editor.dto;

import lombok.Data;

@Data
public class ReplaceRequest {
    private String path;
    private String searchQuery;
    private String replaceQuery;
    private boolean matchCase;
    private boolean matchWholeWord;
    private boolean useRegex;
}