package com.editor.dto;

import lombok.Data;

import java.util.List;

@Data
public class FileTreeDTO {

    private Long id;
    private String name;
    private String path;
    private String type;  // FILE, FOLDER
    private List<FileTreeDTO> children;

    public FileTreeDTO() {
    }

    public FileTreeDTO(Long id, String name, String path, String type) {
        this.id = id;
        this.name = name;
        this.path = path;
        this.type = type;
    }
}