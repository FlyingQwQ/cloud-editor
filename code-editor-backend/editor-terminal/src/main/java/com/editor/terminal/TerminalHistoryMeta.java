package com.editor.terminal;

import lombok.Data;

@Data
public class TerminalHistoryMeta {
    private String id;
    private String name;
    private String cwd;
    private String createdAt;
    private String updatedAt;
}