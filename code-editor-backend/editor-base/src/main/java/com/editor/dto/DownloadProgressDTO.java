package com.editor.dto;

import lombok.Data;

@Data
public class DownloadProgressDTO {
    private String taskId;
    private int progress;        // 0-100
    private long totalSize;
    private long processedSize;
    private String status;       // downloading, completed, failed, cancelled
    private String currentFile;
}
