package com.editor.controller;

import com.editor.dto.ApiResponse;
import com.editor.dto.FileTreeDTO;
import com.editor.entity.File;
import com.editor.service.FileService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class FileController {

    private final FileService fileService;

    public FileController(FileService fileService) {
        this.fileService = fileService;
    }

    // 获取项目的文件树
    @GetMapping("/projects/{projectId}/tree")
    public ApiResponse<List<FileTreeDTO>> getFileTree(@PathVariable Long projectId) {
        return ApiResponse.success(fileService.getFileTree(projectId));
    }

    // 获取单个文件内容
    @GetMapping("/files/{id}")
    public ApiResponse<File> getFile(@PathVariable Long id) {
        File file = fileService.getFile(id);
        if (file == null) {
            return ApiResponse.error("File not found");
        }
        return ApiResponse.success(file);
    }

    // 保存文件内容
    @PutMapping("/files/{id}")
    public ApiResponse<File> saveFile(@PathVariable Long id, @RequestBody SaveFileRequest request) {
        File file = fileService.saveFile(id, request.getContent());
        if (file == null) {
            return ApiResponse.error("File not found or not a file");
        }
        return ApiResponse.success(file);
    }

    // 创建文件
    @PostMapping("/projects/{projectId}/files")
    public ApiResponse<File> createFile(@PathVariable Long projectId, @RequestBody CreateFileRequest request) {
        File file = fileService.createFile(
                projectId,
                request.getPath(),
                request.getName(),
                "FILE",
                request.getParentId(),
                request.getContent()
        );
        return ApiResponse.success(file);
    }

    // 创建文件夹
    @PostMapping("/projects/{projectId}/folders")
    public ApiResponse<File> createFolder(@PathVariable Long projectId, @RequestBody CreateFolderRequest request) {
        File folder = fileService.createFile(
                projectId,
                request.getPath(),
                request.getName(),
                "FOLDER",
                request.getParentId(),
                null
        );
        return ApiResponse.success(folder);
    }

    // 删除文件
    @DeleteMapping("/files/{id}")
    public ApiResponse<Void> deleteFile(@PathVariable Long id) {
        boolean success = fileService.deleteFile(id);
        if (!success) {
            return ApiResponse.error("File not found");
        }
        return ApiResponse.success(null);
    }

    // 删除文件夹
    @DeleteMapping("/folders/{id}")
    public ApiResponse<Void> deleteFolder(@PathVariable Long id) {
        boolean success = fileService.deleteFile(id);
        if (!success) {
            return ApiResponse.error("Folder not found");
        }
        return ApiResponse.success(null);
    }

    // 重命名文件/文件夹
    @PutMapping("/files/{id}/rename")
    public ApiResponse<File> renameFile(@PathVariable Long id, @RequestBody RenameRequest request) {
        File file = fileService.renameFile(id, request.getNewName());
        if (file == null) {
            return ApiResponse.error("File not found");
        }
        return ApiResponse.success(file);
    }

    // DTO classes
    public static class SaveFileRequest {
        private String content;

        public String getContent() {
            return content;
        }

        public void setContent(String content) {
            this.content = content;
        }
    }

    public static class CreateFileRequest {
        private String path;
        private String name;
        private Long parentId;
        private String content;

        public String getPath() {
            return path;
        }

        public void setPath(String path) {
            this.path = path;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public Long getParentId() {
            return parentId;
        }

        public void setParentId(Long parentId) {
            this.parentId = parentId;
        }

        public String getContent() {
            return content;
        }

        public void setContent(String content) {
            this.content = content;
        }
    }

    public static class CreateFolderRequest {
        private String path;
        private String name;
        private Long parentId;

        public String getPath() {
            return path;
        }

        public void setPath(String path) {
            this.path = path;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public Long getParentId() {
            return parentId;
        }

        public void setParentId(Long parentId) {
            this.parentId = parentId;
        }
    }

    public static class RenameRequest {
        private String newName;

        public String getNewName() {
            return newName;
        }

        public void setNewName(String newName) {
            this.newName = newName;
        }
    }
}