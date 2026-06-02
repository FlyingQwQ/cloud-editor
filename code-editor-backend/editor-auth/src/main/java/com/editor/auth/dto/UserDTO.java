package com.editor.auth.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class UserDTO {

    private Long id;

    private String username;

    private String email;

    private String displayName;

    private String avatar;

    private Integer status;

    private LocalDateTime createdAt;

    private LocalDateTime lastLoginAt;
}
