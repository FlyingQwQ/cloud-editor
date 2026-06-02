package com.editor.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.editor.auth.service.AuthService;
import com.editor.dto.ApiResponse;
import com.editor.auth.common.FileNodeDTO;
import com.editor.dto.SearchRequest;
import com.editor.dto.SearchResult;
import com.editor.dto.ReplaceRequest;
import com.editor.dto.ReplaceResult;
import com.editor.service.SearchService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.sql.*;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

@RestController
@RequestMapping("/api/fs")
public class FileSystemController {

    private static final Logger log = LoggerFactory.getLogger(FileSystemController.class);

    private static final String DB_PATH = "./data/editor.db";

    private final SearchService searchService;

    @Autowired
    private AuthService authService;

    public FileSystemController(SearchService searchService) {
        this.searchService = searchService;
    }

    private Connection getConnection() throws SQLException {
        return DriverManager.getConnection("jdbc:sqlite:" + DB_PATH);
    }

    // 检查用户是否有访问路径的权限
    private boolean hasAccess(String path, String requiredPermission) {
        try {
            Long userId = StpUtil.getLoginIdAsLong();
            return authService.hasAccess(userId, path, requiredPermission);
        } catch (Exception e) {
            log.error("Error checking access permission", e);
            return false;
        }
    }

    // 检查用户是否有读取权限
    private void checkReadAccess(String path) {
        if (!hasAccess(path, "read")) {
            throw new SecurityException("无权访问该目录: " + path);
        }
    }

    // 检查用户是否有写入权限
    private void checkWriteAccess(String path) {
        if (!hasAccess(path, "write")) {
            throw new SecurityException("无权修改该路径: " + path);
        }
    }

    // 初始化最近目录表
    private void initRecentFoldersTable() {
        try (Connection conn = getConnection();
             Statement stmt = conn.createStatement()) {
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS recent_folders (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    path TEXT NOT NULL UNIQUE,
                    name TEXT NOT NULL,
                    opened_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
                """);
        } catch (SQLException e) {
            log.error("Error initializing recent_folders table", e);
        }
    }

    @GetMapping("/roots")
    public ApiResponse<List<FileNodeDTO>> getRoots() {
        // 获取用户允许访问的目录，而不是所有根目录
        try {
            Long userId = StpUtil.getLoginIdAsLong();
            List<FileNodeDTO> allowedRoots = authService.getAllowedDirectoriesForUser(userId);

            if (allowedRoots.isEmpty()) {
                // 如果没有配置任何目录权限，返回空列表
                return ApiResponse.success(new ArrayList<>());
            }

            return ApiResponse.success(allowedRoots);
        } catch (Exception e) {
            log.error("Error getting roots", e);
            return ApiResponse.success(new ArrayList<>());
        }
    }

    @GetMapping("/home")
    public ApiResponse<FileNodeDTO> getHomeDirectory() {
        // 返回用户允许访问的目录
        try {
            Long userId = StpUtil.getLoginIdAsLong();
            List<FileNodeDTO> allowedRoots = authService.getAllowedDirectoriesForUser(userId);

            if (allowedRoots.isEmpty()) {
                return ApiResponse.error("没有配置任何可访问的目录");
            }

            // 返回第一个允许的目录作为主目录
            return ApiResponse.success(allowedRoots.get(0));
        } catch (Exception e) {
            log.error("Error getting home directory", e);
            return ApiResponse.error("获取主目录失败");
        }
    }

    @GetMapping("/list")
    public ApiResponse<List<FileNodeDTO>> listDirectory(@RequestParam String path) {
        log.info("Listing directory: {}", path);

        // 检查读取权限
        if (!hasAccess(path, "read")) {
            return ApiResponse.error("无权访问该目录: " + path);
        }

        List<FileNodeDTO> result = new ArrayList<>();
        File dir = new File(path);

        if (!dir.exists() || !dir.isDirectory()) {
            return ApiResponse.error("Directory not found: " + path);
        }

        File[] files = dir.listFiles();
        if (files == null) {
            return ApiResponse.success(result);
        }

        for (File file : files) {
            // 跳过隐藏文件和系统文件
            if (file.isHidden()) continue;

            FileNodeDTO node = new FileNodeDTO();
            node.setName(file.getName());
            node.setPath(file.getAbsolutePath());

            if (file.isDirectory()) {
                node.setType("FOLDER");
                node.setChildren(new ArrayList<>());
            } else {
                node.setType("FILE");
                node.setSize(file.length());
            }

            result.add(node);
        }

        // 排序：文件夹在前，然后按名称排序
        result.sort(Comparator
                .comparing((FileNodeDTO n) -> "FOLDER".equals(n.getType()) ? 0 : 1)
                .thenComparing(FileNodeDTO::getName, String.CASE_INSENSITIVE_ORDER));

        return ApiResponse.success(result);
    }

    @GetMapping("/file")
    public ApiResponse<FileContentDTO> readFile(@RequestParam String path) {
        log.info("Reading file: {}", path);

        // 检查读取权限
        if (!hasAccess(path, "read")) {
            return ApiResponse.error("无权读取该文件: " + path);
        }

        try {
            File file = new File(path);
            if (!file.exists() || !file.isFile()) {
                return ApiResponse.error("File not found: " + path);
            }

            String content = Files.readString(file.toPath());

            FileContentDTO result = new FileContentDTO();
            result.setPath(path);
            result.setName(file.getName());
            result.setContent(content);
            result.setSize(file.length());

            return ApiResponse.success(result);
        } catch (IOException e) {
            log.error("Error reading file: {}", path, e);
            return ApiResponse.error("Failed to read file: " + e.getMessage());
        }
    }

    // 获取图片文件（直接返回二进制内容）
    @GetMapping("/image")
    public ResponseEntity<byte[]> getImage(@RequestParam String path, @RequestParam(required = false) String token) {
        log.info("Getting image: {}", path);

        // 如果 URL 参数中有 token，手动登录
        if (token != null && !token.isEmpty()) {
            try {
                Object loginId = StpUtil.getLoginIdByToken(token);
                if (loginId != null) {
                    StpUtil.login(loginId);
                }
            } catch (Exception e) {
                log.warn("Invalid token for image request: {}", path);
                return ResponseEntity.status(403).build();
            }
        }

        // 检查读取权限
        if (!hasAccess(path, "read")) {
            return ResponseEntity.status(403).build();
        }

        try {
            File file = new File(path);
            if (!file.exists() || !file.isFile()) {
                return ResponseEntity.notFound().build();
            }

            // 检查是否为图片文件
            String fileName = file.getName().toLowerCase();
            if (!fileName.endsWith(".png") && !fileName.endsWith(".jpg") &&
                !fileName.endsWith(".jpeg") && !fileName.endsWith(".gif") &&
                !fileName.endsWith(".bmp") && !fileName.endsWith(".webp") &&
                !fileName.endsWith(".svg") && !fileName.endsWith(".ico")) {
                return ResponseEntity.badRequest().build();
            }

            byte[] content = Files.readAllBytes(file.toPath());

            // 根据 extension 确定 MIME 类型
            String contentType = "application/octet-stream";
            if (fileName.endsWith(".png")) contentType = "image/png";
            else if (fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")) contentType = "image/jpeg";
            else if (fileName.endsWith(".gif")) contentType = "image/gif";
            else if (fileName.endsWith(".bmp")) contentType = "image/bmp";
            else if (fileName.endsWith(".webp")) contentType = "image/webp";
            else if (fileName.endsWith(".svg")) contentType = "image/svg+xml";
            else if (fileName.endsWith(".ico")) contentType = "image/x-icon";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType(contentType));
            headers.setContentLength(content.length);
            headers.setCacheControl("max-age=3600");

            return new ResponseEntity<>(content, headers, org.springframework.http.HttpStatus.OK);
        } catch (IOException e) {
            log.error("Error reading image file: {}", path, e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @PostMapping("/file")
    public ApiResponse<Boolean> saveFile(@RequestBody SaveFileRequest request) {
        log.info("Saving file: {}", request.getPath());

        // 检查写入权限
        if (!hasAccess(request.getPath(), "write")) {
            return ApiResponse.error("无权保存该文件: " + request.getPath());
        }

        try {
            File file = new File(request.getPath());
            if (!file.exists()) {
                return ApiResponse.error("File not found: " + request.getPath());
            }

            Files.writeString(file.toPath(), request.getContent());
            return ApiResponse.success(true);
        } catch (IOException e) {
            log.error("Error saving file: {}", request.getPath(), e);
            return ApiResponse.error("Failed to save file: " + e.getMessage());
        }
    }

    @PostMapping("/create-file")
    public ApiResponse<FileNodeDTO> createFile(@RequestBody CreateFileRequest request) {
        log.info("Creating file: {}", request.getPath());

        // 检查写入权限
        if (!hasAccess(request.getPath(), "write")) {
            return ApiResponse.error("无权在该位置创建文件: " + request.getPath());
        }

        try {
            File file = new File(request.getPath());
            if (file.exists()) {
                return ApiResponse.error("File already exists: " + request.getPath());
            }

            if (request.getIsDirectory()) {
                file.mkdirs();
            } else {
                file.createNewFile();
            }

            FileNodeDTO node = new FileNodeDTO();
            node.setName(file.getName());
            node.setPath(file.getAbsolutePath());
            node.setType(request.getIsDirectory() ? "FOLDER" : "FILE");

            return ApiResponse.success(node);
        } catch (IOException e) {
            log.error("Error creating file: {}", request.getPath(), e);
            return ApiResponse.error("Failed to create file: " + e.getMessage());
        }
    }

    @DeleteMapping("/file")
    public ApiResponse<Boolean> deleteFile(@RequestParam String path) {
        log.info("Deleting file: {}", path);

        // 检查写入权限
        if (!hasAccess(path, "write")) {
            return ApiResponse.error("无权删除该文件: " + path);
        }

        try {
            File file = new File(path);
            if (!file.exists()) {
                return ApiResponse.error("File not found: " + path);
            }

            if (file.isDirectory()) {
                deleteDirectory(file);
            } else {
                file.delete();
            }

            return ApiResponse.success(true);
        } catch (Exception e) {
            log.error("Error deleting file: {}", path, e);
            return ApiResponse.error("Failed to delete file: " + e.getMessage());
        }
    }

    @PostMapping("/rename")
    public ApiResponse<FileNodeDTO> renameFile(@RequestBody RenameFileRequest request) {
        log.info("Renaming file: {} -> {}", request.getOldPath(), request.getNewName());

        // 检查写入权限
        if (!hasAccess(request.getOldPath(), "write")) {
            return ApiResponse.error("无权重命名该文件: " + request.getOldPath());
        }

        try {
            File oldFile = new File(request.getOldPath());
            if (!oldFile.exists()) {
                return ApiResponse.error("File not found: " + request.getOldPath());
            }

            File parent = oldFile.getParentFile();
            File newFile = new File(parent, request.getNewName());

            if (newFile.exists()) {
                return ApiResponse.error("File already exists: " + newFile.getAbsolutePath());
            }

            oldFile.renameTo(newFile);

            FileNodeDTO node = new FileNodeDTO();
            node.setName(newFile.getName());
            node.setPath(newFile.getAbsolutePath());
            node.setType(oldFile.isDirectory() ? "FOLDER" : "FILE");

            return ApiResponse.success(node);
        } catch (Exception e) {
            log.error("Error renaming file: {}", request.getOldPath(), e);
            return ApiResponse.error("Failed to rename file: " + e.getMessage());
        }
    }

    @PostMapping("/move")
    public ApiResponse<FileNodeDTO> moveFile(@RequestBody MoveFileRequest request) {
        log.info("Moving file: {} -> {}", request.getOldPath(), request.getNewPath());

        // 检查源文件和目标路径的写入权限
        if (!hasAccess(request.getOldPath(), "write")) {
            return ApiResponse.error("无权移动该文件: " + request.getOldPath());
        }
        if (!hasAccess(request.getNewPath(), "write")) {
            return ApiResponse.error("无权移动到目标路径: " + request.getNewPath());
        }

        try {
            File oldFile = new File(request.getOldPath());
            if (!oldFile.exists()) {
                return ApiResponse.error("File not found: " + request.getOldPath());
            }

            File newFile = new File(request.getNewPath());

            if (newFile.exists()) {
                return ApiResponse.error("Target already exists: " + request.getNewPath());
            }

            File parentDir = newFile.getParentFile();
            if (!parentDir.exists()) {
                parentDir.mkdirs();
            }

            boolean success = oldFile.renameTo(newFile);

            if (!success) {
                return ApiResponse.error("Failed to move file");
            }

            FileNodeDTO node = new FileNodeDTO();
            node.setName(newFile.getName());
            node.setPath(newFile.getAbsolutePath());
            node.setType(oldFile.isDirectory() ? "FOLDER" : "FILE");

            return ApiResponse.success(node);
        } catch (Exception e) {
            log.error("Error moving file", e);
            return ApiResponse.error("Failed to move file: " + e.getMessage());
        }
    }

    private void deleteDirectory(File directory) {
        File[] files = directory.listFiles();
        if (files != null) {
            for (File file : files) {
                if (file.isDirectory()) {
                    deleteDirectory(file);
                } else {
                    file.delete();
                }
            }
        }
        directory.delete();
    }

    // DTO classes
    public static class FileContentDTO {
        private String path;
        private String name;
        private String content;
        private long size;

        public String getPath() { return path; }
        public void setPath(String path) { this.path = path; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
        public long getSize() { return size; }
        public void setSize(long size) { this.size = size; }
    }

    public static class SaveFileRequest {
        private String path;
        private String content;

        public String getPath() { return path; }
        public void setPath(String path) { this.path = path; }
        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
    }

    public static class CreateFileRequest {
        private String path;
        private Boolean isDirectory;

        public String getPath() { return path; }
        public void setPath(String path) { this.path = path; }
        public Boolean getIsDirectory() { return isDirectory; }
        public void setIsDirectory(Boolean isDirectory) { this.isDirectory = isDirectory; }
    }

    public static class RenameFileRequest {
        private String oldPath;
        private String newName;

        public String getOldPath() { return oldPath; }
        public void setOldPath(String oldPath) { this.oldPath = oldPath; }
        public String getNewName() { return newName; }
        public void setNewName(String newName) { this.newName = newName; }
    }

    public static class MoveFileRequest {
        private String oldPath;
        private String newPath;

        public String getOldPath() { return oldPath; }
        public void setOldPath(String oldPath) { this.oldPath = oldPath; }
        public String getNewPath() { return newPath; }
        public void setNewPath(String newPath) { this.newPath = newPath; }
    }

    // ============ 最近打开的目录 ============

    @GetMapping("/recent-folders")
    public ApiResponse<List<RecentFolderDTO>> getRecentFolders() {
        initRecentFoldersTable();

        List<RecentFolderDTO> folders = new ArrayList<>();
        try (Connection conn = getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(
                 "SELECT path, name, opened_at FROM recent_folders ORDER BY opened_at DESC LIMIT 10"
             )) {

            while (rs.next()) {
                String path = rs.getString("path");
                // 只返回用户有权限访问的目录
                if (hasAccess(path, "read")) {
                    RecentFolderDTO folder = new RecentFolderDTO();
                    folder.setPath(path);
                    folder.setName(rs.getString("name"));
                    folder.setOpenedAt(rs.getString("opened_at"));
                    folders.add(folder);
                }
            }
        } catch (SQLException e) {
            log.error("Error getting recent folders", e);
        }

        return ApiResponse.success(folders);
    }

    @PostMapping("/recent-folders")
    public ApiResponse<Void> addRecentFolder(@RequestBody RecentFolderDTO request) {
        // 检查是否有权限访问该目录
        if (!hasAccess(request.getPath(), "read")) {
            return ApiResponse.error("无权访问该目录: " + request.getPath());
        }

        initRecentFoldersTable();

        try (Connection conn = getConnection()) {
            // 先删除已存在的记录
            try (PreparedStatement deleteStmt = conn.prepareStatement(
                "DELETE FROM recent_folders WHERE path = ?"
            )) {
                deleteStmt.setString(1, request.getPath());
                deleteStmt.executeUpdate();
            }

            // 插入新记录
            try (PreparedStatement insertStmt = conn.prepareStatement(
                "INSERT INTO recent_folders (path, name, opened_at) VALUES (?, ?, datetime('now'))"
            )) {
                insertStmt.setString(1, request.getPath());
                insertStmt.setString(2, request.getName());
                insertStmt.executeUpdate();
            }
        } catch (SQLException e) {
            log.error("Error adding recent folder", e);
            return ApiResponse.error("Failed to add recent folder");
        }

        return ApiResponse.success(null);
    }

    @DeleteMapping("/recent-folders")
    public ApiResponse<Void> removeOrClearRecentFolders(@RequestParam(required = false) String path) {
        initRecentFoldersTable();

        try (Connection conn = getConnection()) {
            if (path != null && !path.isEmpty()) {
                // 删除单个
                try (PreparedStatement stmt = conn.prepareStatement(
                    "DELETE FROM recent_folders WHERE path = ?"
                )) {
                    stmt.setString(1, path);
                    stmt.executeUpdate();
                }
            } else {
                // 清除所有
                try (Statement stmt = conn.createStatement()) {
                    stmt.execute("DELETE FROM recent_folders");
                }
            }
        } catch (SQLException e) {
            log.error("Error removing recent folders", e);
            return ApiResponse.error("Failed to remove recent folders");
        }

        return ApiResponse.success(null);
    }

    // DTO for recent folder
    public static class RecentFolderDTO {
        private String path;
        private String name;
        private String openedAt;

        public String getPath() { return path; }
        public void setPath(String path) { this.path = path; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getOpenedAt() { return openedAt; }
        public void setOpenedAt(String openedAt) { this.openedAt = openedAt; }
    }

    // ============ 搜索功能 ============

    @PostMapping("/search")
    public ApiResponse<List<SearchResult>> searchInFiles(@RequestBody SearchRequest request) {
        log.info("Searching in files: {} for '{}'", request.getPath(), request.getQuery());

        // 检查读取权限
        if (!hasAccess(request.getPath(), "read")) {
            return ApiResponse.error("无权搜索该目录: " + request.getPath());
        }

        try {
            List<SearchResult> results = searchService.searchInFiles(request);
            return ApiResponse.success(results);
        } catch (IOException e) {
            log.error("Error searching files", e);
            return ApiResponse.error("Failed to search files: " + e.getMessage());
        }
    }

    @PostMapping("/replace")
    public ApiResponse<ReplaceResult> replaceInFiles(@RequestBody ReplaceRequest request) {
        log.info("Replacing in files: {} '{}' -> '{}'", request.getPath(), request.getSearchQuery(), request.getReplaceQuery());

        // 检查写入权限
        if (!hasAccess(request.getPath(), "write")) {
            return ApiResponse.error("无权在该目录进行替换操作: " + request.getPath());
        }

        try {
            ReplaceResult result = searchService.replaceInFiles(request);
            return ApiResponse.success(result);
        } catch (IOException e) {
            log.error("Error replacing in files", e);
            return ApiResponse.error("Failed to replace in files: " + e.getMessage());
        }
    }

    // ============ 文件名搜索 ============

    @PostMapping("/search-files")
    public ApiResponse<List<FileSearchResultDTO>> searchFiles(@RequestBody FileSearchRequest request) {
        log.info("Searching files: {} for '{}'", request.getRootPath(), request.getQuery());

        // 检查读取权限
        if (!hasAccess(request.getRootPath(), "read")) {
            return ApiResponse.error("无权搜索该目录: " + request.getRootPath());
        }

        List<FileSearchResultDTO> results = new ArrayList<>();
        String query = request.getQuery().toLowerCase();
        int limit = request.getLimit() != null ? request.getLimit() : 50;

        try {
            Path rootPath = Paths.get(request.getRootPath());
            if (!Files.exists(rootPath) || !Files.isDirectory(rootPath)) {
                return ApiResponse.error("Invalid root path: " + request.getRootPath());
            }

            final String rootPathStr = rootPath.toString();

            Files.walkFileTree(rootPath, new SimpleFileVisitor<Path>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                    if (results.size() >= limit) {
                        return FileVisitResult.TERMINATE;
                    }

                    String fileName = file.getFileName().toString();
                    String filePath = file.toString();
                    String fileNameLower = fileName.toLowerCase();
                    String filePathLower = filePath.toLowerCase();

                    // 获取相对路径用于搜索
                    String relativePath = filePath;
                    if (filePath.startsWith(rootPathStr)) {
                        relativePath = filePath.substring(rootPathStr.length());
                    }
                    String relativePathLower = relativePath.toLowerCase();

                    // 计算匹配分数 - 同时搜索文件名和相对路径
                    double score = calculateMatchScore(query, fileNameLower, relativePathLower);
                    if (score > 0) {
                        FileSearchResultDTO result = new FileSearchResultDTO();
                        result.setName(fileName);
                        result.setPath(filePath);
                        result.setScore(score);
                        results.add(result);
                    }

                    return FileVisitResult.CONTINUE;
                }

                @Override
                public FileVisitResult preVisitDirectory(Path dir, BasicFileAttributes attrs) {
                    // 跳过隐藏目录和常见的排除目录
                    String dirName = dir.getFileName().toString();
                    if (dirName.startsWith(".") ||
                        dirName.equals("node_modules") ||
                        dirName.equals("target") ||
                        dirName.equals("build") ||
                        dirName.equals("dist") ||
                        dirName.equals("__pycache__") ||
                        dirName.equals("vendor") ||
                        dirName.equals("Pods")) {
                        return FileVisitResult.SKIP_SUBTREE;
                    }
                    return FileVisitResult.CONTINUE;
                }
            });

            // 按分数排序
            results.sort(Comparator.comparingDouble(FileSearchResultDTO::getScore).reversed());

            return ApiResponse.success(results);
        } catch (IOException e) {
            log.error("Error searching files", e);
            return ApiResponse.error("Failed to search files: " + e.getMessage());
        }
    }

    private double calculateMatchScore(String query, String fileName, String relativePath) {
        // 1. 文件名精确匹配
        if (fileName.equals(query)) {
            return 1.0;
        }

        // 2. 文件名开头匹配
        if (fileName.startsWith(query)) {
            return 0.9;
        }

        // 3. 文件名包含匹配
        if (fileName.contains(query)) {
            return 0.7 + (0.1 * query.length() / fileName.length());
        }

        // 4. 相对路径包含匹配（支持路径搜索如 "src/components/App"）
        if (relativePath.contains(query)) {
            return 0.6 + (0.1 * query.length() / relativePath.length());
        }

        // 5. 文件名模糊匹配（子序列）
        int matched = fuzzyMatch(query, fileName);
        if (matched == query.length()) {
            return 0.3 + (0.1 * matched / fileName.length());
        }

        // 6. 路径模糊匹配
        matched = fuzzyMatch(query, relativePath);
        if (matched == query.length()) {
            return 0.2 + (0.1 * matched / relativePath.length());
        }

        return 0;
    }

    private int fuzzyMatch(String query, String target) {
        int queryIndex = 0;
        for (int i = 0; i < target.length() && queryIndex < query.length(); i++) {
            if (target.charAt(i) == query.charAt(queryIndex)) {
                queryIndex++;
            }
        }
        return queryIndex;
    }

    // DTO for file search
    public static class FileSearchRequest {
        private String rootPath;
        private String query;
        private Integer limit;

        public String getRootPath() { return rootPath; }
        public void setRootPath(String rootPath) { this.rootPath = rootPath; }
        public String getQuery() { return query; }
        public void setQuery(String query) { this.query = query; }
        public Integer getLimit() { return limit; }
        public void setLimit(Integer limit) { this.limit = limit; }
    }

    public static class FileSearchResultDTO {
        private String name;
        private String path;
        private double score;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getPath() { return path; }
        public void setPath(String path) { this.path = path; }
        public double getScore() { return score; }
        public void setScore(double score) { this.score = score; }
    }

    // ============ 文件上传功能 ============

    @PostMapping("/upload")
    public ApiResponse<FileNodeDTO> uploadFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam("targetPath") String targetPath) {

        log.info("Uploading file '{}' to '{}'", file.getOriginalFilename(), targetPath);

        // 检查写入权限
        if (!hasAccess(targetPath, "write")) {
            return ApiResponse.error("无权上传文件到该目录: " + targetPath);
        }

        try {
            // 验证目标目录
            File targetDir = new File(targetPath);
            if (!targetDir.exists() || !targetDir.isDirectory()) {
                return ApiResponse.error("Target directory not found: " + targetPath);
            }

            // 获取原始文件名
            String originalFilename = file.getOriginalFilename();
            if (originalFilename == null || originalFilename.isEmpty()) {
                originalFilename = "unnamed_file";
            }

            // 构建目标文件路径
            File targetFile = new File(targetDir, originalFilename);

            // 如果文件已存在，添加数字后缀
            if (targetFile.exists()) {
                String baseName = originalFilename;
                String extension = "";
                int dotIndex = originalFilename.lastIndexOf('.');
                if (dotIndex > 0) {
                    baseName = originalFilename.substring(0, dotIndex);
                    extension = originalFilename.substring(dotIndex);
                }

                int counter = 1;
                while (targetFile.exists()) {
                    targetFile = new File(targetDir, baseName + " (" + counter + ")" + extension);
                    counter++;
                }
            }

            // 保存文件
            file.transferTo(targetFile);

            // 返回文件信息
            FileNodeDTO node = new FileNodeDTO();
            node.setName(targetFile.getName());
            node.setPath(targetFile.getAbsolutePath());
            node.setType("FILE");
            node.setSize(targetFile.length());

            log.info("File uploaded successfully: {}", targetFile.getAbsolutePath());
            return ApiResponse.success(node);

        } catch (IOException e) {
            log.error("Error uploading file", e);
            return ApiResponse.error("Failed to upload file: " + e.getMessage());
        }
    }
}
