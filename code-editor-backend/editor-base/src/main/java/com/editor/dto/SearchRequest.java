package com.editor.dto;

import lombok.Data;

import java.util.List;

@Data
public class SearchRequest {
    private String path;
    private String query;
    private boolean matchCase;
    private boolean matchWholeWord;
    private boolean useRegex;
    private List<String> includePatterns;
    private List<String> excludePatterns;
}
