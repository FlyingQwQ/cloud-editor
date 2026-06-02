package com.editor.auth.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("user_terminal_sessions")
public class UserTerminalSession {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private String sessionId;

    private String sessionName;

    private String cwd;

    private String historyFile;

    private LocalDateTime createdAt;

    private LocalDateTime lastActivityAt;
}
