package com.editor.auth.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("user_directory_permissions")
public class UserDirectoryPermission {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private String directoryPath;

    private String permissionType;

    private LocalDateTime createdAt;
}
