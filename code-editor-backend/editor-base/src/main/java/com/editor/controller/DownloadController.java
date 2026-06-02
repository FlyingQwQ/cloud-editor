package com.editor.controller;

import com.editor.dto.ApiResponse;
import com.editor.service.DownloadService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletResponse;
import java.io.File;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

@RestController
@RequestMapping("/api/fs")
public class DownloadController {

    private static final Logger log = LoggerFactory.getLogger(DownloadController.class);

    private final DownloadService downloadService;

    public DownloadController(DownloadService downloadService) {
        this.downloadService = downloadService;
    }

    /**
     * 下载文件或目录
     */
    @PostMapping("/download")
    public void download(
            @RequestBody DownloadRequest request,
            @RequestParam(required = false) String taskId,
            HttpServletResponse response) throws IOException {

        File file = new File(request.getPath());
        if (!file.exists()) {
            response.sendError(HttpServletResponse.SC_NOT_FOUND, "File not found: " + request.getPath());
            return;
        }

        // 生成任务ID
        String id = taskId != null && !taskId.isEmpty() ? taskId : UUID.randomUUID().toString();

        // 设置响应头
        String fileName = file.getName();
        String encodedFileName = URLEncoder.encode(fileName, StandardCharsets.UTF_8)
                .replace("+", "%20");

        if (file.isDirectory()) {
            response.setContentType("application/zip");
            response.setHeader("Content-Disposition", "attachment; filename=\"" + encodedFileName + ".zip\"");
        } else {
            response.setContentType("application/octet-stream");
            response.setHeader("Content-Disposition", "attachment; filename=\"" + encodedFileName + "\"");
            // 单文件设置 Content-Length
            response.setContentLengthLong(file.length());
        }

        response.setHeader("X-Download-Task-Id", id);
        response.setHeader("Access-Control-Expose-Headers", "X-Download-Task-Id, Content-Length");

        log.info("Starting download: {} (taskId: {})", request.getPath(), id);

        try {
            downloadService.download(request.getPath(), id, response.getOutputStream());
            log.info("Download completed: {}", request.getPath());
        } catch (IOException e) {
            if (e.getMessage() != null && e.getMessage().contains("cancelled")) {
                log.info("Download cancelled: {}", request.getPath());
            } else {
                log.error("Download failed: {}", request.getPath(), e);
                throw e;
            }
        }
    }

    /**
     * 取消下载
     */
    @PostMapping("/download/cancel")
    public ApiResponse<Boolean> cancelDownload(@RequestParam String taskId) {
        log.info("Cancelling download: {}", taskId);
        boolean result = downloadService.cancelDownload(taskId);
        return ApiResponse.success(result);
    }

    /**
     * 下载请求 DTO
     */
    public static class DownloadRequest {
        private String path;

        public String getPath() { return path; }
        public void setPath(String path) { this.path = path; }
    }
}
