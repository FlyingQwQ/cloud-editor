package com.editor.auth.dto;

import lombok.Data;

@Data
public class DirectoryPermissionDTO {

    private Long id;

    private String path;

    private String permissionType;
}
