package com.editor.extensions.git.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.editor.auth.service.AuthService;
import com.editor.extensions.git.*;
import com.editor.extensions.git.GitService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * Git REST API 控制器
 */
@Slf4j
@RestController
@RequestMapping("/api/git")
@RequiredArgsConstructor
public class GitController {

    private final GitService gitService;
    private final AuthService authService;

    /**
     * 检查 Git 仓库状态
     */
    @PostMapping("/status")
    public ApiResponse<GitStatus> checkStatus(@RequestBody GitRequest request) {
        String path = request.getProjectPath();
        if (path == null || path.isEmpty()) {
            return ApiResponse.error("项目路径不能为空");
        }
        // 权限检查
        if (!checkAccess(path, "read")) {
            return ApiResponse.error("无权访问该目录: " + path);
        }

        try {
            GitStatus status = gitService.checkGitStatus(path);
            return ApiResponse.success(status);
        } catch (Exception e) {
            log.error("Failed to check git status", e);
            return ApiResponse.error("检查 Git 状态失败: " + e.getMessage());
        }
    }

    /**
     * 获取提交历史
     */
    @PostMapping("/log")
    public ApiResponse<GitCommitHistory> getCommits(@RequestBody GitLogRequest request) {
        String path = request.getProjectPath();
        if (path == null || path.isEmpty()) {
            return ApiResponse.error("项目路径不能为空");
        }

        // 权限检查
        if (!checkAccess(path, "read")) {
            return ApiResponse.error("无权访问该目录: " + path);
        }

        try {
            int count = request.getCount() != null ? request.getCount() : 50;
            GitCommitHistory history = gitService.getCommitHistory(path, request.getBranch(), count, 0);
            return ApiResponse.success(history);
        } catch (Exception e) {
            log.error("Failed to get commit history", e);
            return ApiResponse.error("获取提交历史失败: " + e.getMessage());
        }
    }

    /**
     * 获取提交变更的文件列表
     */
    @PostMapping("/commits/{commitHash}/files")
    public ApiResponse<GitCommitFiles> getCommitFiles(
            @RequestBody GitRequest request,
            @PathVariable String commitHash) {
        String path = request.getProjectPath();
        if (path == null || path.isEmpty()) {
            return ApiResponse.error("项目路径不能为空");
        }

        // 权限检查
        if (!checkAccess(path, "read")) {
            return ApiResponse.error("无权访问该目录: " + path);
        }

        try {
            GitCommitFiles files = gitService.getCommitFiles(path, commitHash);
            return ApiResponse.success(files);
        } catch (Exception e) {
            log.error("Failed to get commit files", e);
            return ApiResponse.error("获取提交文件列表失败: " + e.getMessage());
        }
    }

    /**
     * 获取文件差异
     */
    @PostMapping("/diff")
    public ApiResponse<GitFileDiff> getFileDiff(@RequestBody GitDiffRequest request) {
        String path = request.getProjectPath();
        if (path == null || path.isEmpty()) {
            return ApiResponse.error("项目路径不能为空");
        }

        // 权限检查
        if (!checkAccess(path, "read")) {
            return ApiResponse.error("无权访问该目录: " + path);
        }

        try {
            GitFileDiff diff = gitService.getFileDiff(path, request.getCommitHash(), request.getFilePath());
            return ApiResponse.success(diff);
        } catch (Exception e) {
            log.error("Failed to get file diff", e);
            return ApiResponse.error("获取文件差异失败: " + e.getMessage());
        }
    }

    /**
     * 获取分支列表
     */
    @PostMapping("/branches")
    public ApiResponse<GitBranchList> getBranches(@RequestBody GitRequest request) {
        String path = request.getProjectPath();
        if (path == null || path.isEmpty()) {
            return ApiResponse.error("项目路径不能为空");
        }

        // 权限检查
        if (!checkAccess(path, "read")) {
            return ApiResponse.error("无权访问该目录: " + path);
        }

        try {
            GitBranchList branches = gitService.getBranches(path);
            return ApiResponse.success(branches);
        } catch (Exception e) {
            log.error("Failed to get branches", e);
            return ApiResponse.error("获取分支列表失败: " + e.getMessage());
        }
    }

    /**
     * 获取文件内容（指定提交版本）
     */
    @PostMapping("/file-content")
    public ApiResponse<String> getFileContent(@RequestBody GitFileContentRequest request) {
        String path = request.getProjectPath();
        if (path == null || path.isEmpty()) {
            return ApiResponse.error("项目路径不能为空");
        }

        // 权限检查
        if (!checkAccess(path, "read")) {
            return ApiResponse.error("无权访问该目录: " + path);
        }

        try {
            String content = gitService.getFileContent(path, request.getCommitHash(), request.getFilePath());
            return ApiResponse.success(content);
        } catch (Exception e) {
            log.error("Failed to get file content", e);
            return ApiResponse.error("获取文件内容失败: " + e.getMessage());
        }
    }

    /**
     * 检查用户是否有访问权限
     * 管理员用户拥有所有权限
     * 普通用户需要检查目录权限配置
     */
    private boolean checkAccess(String path, String requiredPermission) {
        try {
            Long userId = StpUtil.getLoginIdAsLong();

            // 检查是否是管理员
            if (authService.hasPermission(userId, "file:read") ||
                authService.hasPermission(userId, "user:manage")) {
                return true;
            }

            // 检查目录权限
            return authService.hasAccess(userId, path, requiredPermission);
        } catch (Exception e) {
            // 如果未登录或获取用户ID失败，拒绝访问
            log.warn("Access check failed: {}", e.getMessage());
            return false;
        }
    }

    // ============================================================
    // Request DTOs
    // ============================================================

    @lombok.Data
    public static class GitRequest {
        private String projectPath;
    }

    @lombok.Data
    public static class GitLogRequest {
        private String projectPath;
        private String branch;
        private Integer count;
    }

    @lombok.Data
    public static class GitDiffRequest {
        private String projectPath;
        private String commitHash;
        private String filePath;
    }

    @lombok.Data
    public static class GitFileContentRequest {
        private String projectPath;
        private String commitHash;
        private String filePath;
    }

    /**
     * API 响应封装
     */
    @lombok.Data
    @lombok.AllArgsConstructor
    @lombok.NoArgsConstructor
    public static class ApiResponse<T> {
        private boolean success;
        private String message;
        private T data;

        public static <T> ApiResponse<T> success(T data) {
            return new ApiResponse<>(true, "success", data);
        }

        public static <T> ApiResponse<T> error(String message) {
            return new ApiResponse<>(false, message, null);
        }
    }
}