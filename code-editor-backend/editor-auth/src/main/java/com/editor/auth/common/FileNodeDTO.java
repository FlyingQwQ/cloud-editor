package com.editor.auth.common;

import lombok.Data;
import java.util.List;

@Data
public class FileNodeDTO {
    private String name;
    private String path;
    private String type;  // FILE, FOLDER, DRIVE
    private Long size;
    private List<FileNodeDTO> children;
}
