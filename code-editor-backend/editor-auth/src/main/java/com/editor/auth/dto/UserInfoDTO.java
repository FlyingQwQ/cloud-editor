package com.editor.auth.dto;

import lombok.Data;

import java.util.List;

@Data
public class UserInfoDTO {

    private Long id;

    private String username;

    private String email;

    private String displayName;

    private String avatar;

    private Integer status;

    private List<String> roles;

    private List<String> permissions;

    private List<DirectoryPermissionDTO> allowedDirectories;
}