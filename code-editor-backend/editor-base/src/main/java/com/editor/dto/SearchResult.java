package com.editor.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SearchResult {
    private String path;
    private String fileName;
    private int line;
    private String content;
    private int matchIndex;
    private int matchLength;
}