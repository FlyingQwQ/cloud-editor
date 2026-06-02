package com.editor.terminal.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.editor.auth.common.ApiResponse;
import com.editor.auth.mapper.PermissionMapper;
import com.editor.terminal.TerminalHistoryMeta;
import com.editor.terminal.TerminalSessionDatabaseService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/terminal")
public class TerminalController {

    private final TerminalSessionDatabaseService sessionDbService;
    private final PermissionMapper permissionMapper;

    public TerminalController(TerminalSessionDatabaseService sessionDbService, PermissionMapper permissionMapper) {
        this.sessionDbService = sessionDbService;
        this.permissionMapper = permissionMapper;
    }

    /**
     * 检查用户是否有终端访问权限
     */
    private boolean hasTerminalAccess(Long userId) {
        if (userId == null) return false;
        List<String> permissions = permissionMapper.selectPermissionCodesByUserId(userId);
        return permissions.contains("terminal:access");
    }

    @GetMapping("/sessions")
    public ApiResponse<List<TerminalHistoryMeta>> getSessions() {
        // Get current user's sessions
        Long userId = null;
        try {
            Object loginId = StpUtil.getLoginIdDefaultNull();
            if (loginId != null) {
                userId = Long.parseLong(loginId.toString());
            }
        } catch (Exception e) {
            // User not logged in, userId remains null
        }

        // 检查终端访问权限
        if (!hasTerminalAccess(userId)) {
            return ApiResponse.error("您没有终端访问权限");
        }

        List<TerminalHistoryMeta> sessions = sessionDbService.getAllActiveSessions(userId);
        return ApiResponse.success(sessions);
    }

    @DeleteMapping("/sessions/{sessionId}")
    public ApiResponse<Void> deleteSession(@PathVariable String sessionId) {
        Long userId = null;
        try {
            Object loginId = StpUtil.getLoginIdDefaultNull();
            if (loginId != null) {
                userId = Long.parseLong(loginId.toString());
            }
        } catch (Exception e) {
            // User not logged in
        }

        // 检查终端访问权限
        if (!hasTerminalAccess(userId)) {
            return ApiResponse.error("您没有终端访问权限");
        }

        sessionDbService.deleteHistory(sessionId);
        return ApiResponse.success(null);
    }

    @DeleteMapping("/sessions")
    public ApiResponse<Void> clearAllSessions() {
        Long userId = null;
        try {
            Object loginId = StpUtil.getLoginIdDefaultNull();
            if (loginId != null) {
                userId = Long.parseLong(loginId.toString());
            }
        } catch (Exception e) {
            // User not logged in
        }

        // 检查终端访问权限
        if (!hasTerminalAccess(userId)) {
            return ApiResponse.error("您没有终端访问权限");
        }

        List<TerminalHistoryMeta> sessions = sessionDbService.getAllActiveSessions(userId);
        for (TerminalHistoryMeta session : sessions) {
            sessionDbService.deleteHistory(session.getId());
        }
        return ApiResponse.success(null);
    }
}
