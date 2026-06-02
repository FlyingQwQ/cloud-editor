package com.editor.service;

import com.editor.dto.DownloadProgressDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.concurrent.ConcurrentHashMap;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

@Service
public class DownloadService {

    private static final Logger log = LoggerFactory.getLogger(DownloadService.class);
    private final ConcurrentHashMap<String, DownloadTask> tasks = new ConcurrentHashMap<>();

    /**
     * 下载任务状态类
     */
    public static class DownloadTask {
        private final String taskId;
        private final long totalSize;
        private volatile long processedSize;
        private volatile boolean cancelled;
        private volatile String status;
        private volatile String currentFile;

        public DownloadTask(String taskId, long totalSize) {
            this.taskId = taskId;
            this.totalSize = totalSize;
            this.processedSize = 0;
            this.cancelled = false;
            this.status = "downloading";
            this.currentFile = "";
        }

        public synchronized void updateProgress(long processedSize) {
            this.processedSize = processedSize;
        }

        public synchronized void addProgress(long delta) {
            this.processedSize += delta;
        }

        public void cancel() {
            this.cancelled = true;
            this.status = "cancelled";
        }

        public boolean isCancelled() {
            return cancelled;
        }

        public void complete() {
            this.status = "completed";
        }

        public void fail(String message) {
            this.status = "failed";
            this.currentFile = message;
        }

        public void setCurrentFile(String currentFile) {
            this.currentFile = currentFile;
        }

        public DownloadProgressDTO toDTO() {
            DownloadProgressDTO dto = new DownloadProgressDTO();
            dto.setTaskId(taskId);
            dto.setTotalSize(totalSize);
            dto.setProcessedSize(processedSize);
            dto.setStatus(status);
            dto.setCurrentFile(currentFile);
            int progress = totalSize > 0 ? (int) Math.round((processedSize * 100.0) / totalSize) : 0;
            dto.setProgress(Math.min(progress, 100));
            return dto;
        }
    }

    /**
     * 下载文件或目录
     */
    public void download(String path, String taskId, OutputStream outputStream) throws IOException {
        File file = new File(path);

        if (!file.exists()) {
            throw new FileNotFoundException("File not found: " + path);
        }

        if (file.isFile()) {
            downloadFile(file, taskId, outputStream);
        } else {
            downloadDirectoryAsZip(file, taskId, outputStream);
        }
    }

    /**
     * 下载单个文件
     */
    private void downloadFile(File file, String taskId, OutputStream outputStream) throws IOException {
        long fileSize = file.length();
        DownloadTask task = new DownloadTask(taskId, fileSize > 0 ? fileSize : 1);
        tasks.put(taskId, task);

        task.setCurrentFile(file.getName());

        try (InputStream is = new BufferedInputStream(new FileInputStream(file))) {
            byte[] buffer = new byte[8192];
            int bytesRead;
            long totalRead = 0;

            while ((bytesRead = is.read(buffer)) != -1) {
                if (task.isCancelled()) {
                    throw new IOException("Download cancelled");
                }
                outputStream.write(buffer, 0, bytesRead);
                totalRead += bytesRead;
                task.updateProgress(totalRead);
            }

            task.complete();
        } catch (IOException e) {
            if (task.isCancelled()) {
                log.info("Download cancelled: {}", file.getName());
            } else {
                task.fail(e.getMessage());
                log.error("Error downloading file: {}", file.getName(), e);
            }
            throw e;
        } finally {
            tasks.remove(taskId);
        }
    }

    /**
     * 打包目录为 ZIP
     */
    private void downloadDirectoryAsZip(File directory, String taskId, OutputStream outputStream) throws IOException {
        // 先遍历计算总大小
        long totalSize = calculateDirectorySize(directory);
        DownloadTask task = new DownloadTask(taskId, totalSize > 0 ? totalSize : 1);
        tasks.put(taskId, task);

        try (ZipOutputStream zos = new ZipOutputStream(new BufferedOutputStream(outputStream))) {
            Path sourcePath = directory.toPath();
            String baseName = directory.getName();

            Files.walkFileTree(sourcePath, new SimpleFileVisitor<Path>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) throws IOException {
                    if (task.isCancelled()) {
                        return FileVisitResult.TERMINATE;
                    }

                    String relativePath = sourcePath.relativize(file).toString();
                    // 使用正斜杠作为ZIP路径分隔符
                    String entryName = baseName + "/" + relativePath.replace('\\', '/');

                    task.setCurrentFile(file.getFileName().toString());

                    try {
                        zos.putNextEntry(new ZipEntry(entryName));
                        Files.copy(file, zos);
                        zos.closeEntry();
                    } catch (IOException e) {
                        log.error("Error adding file to ZIP: {}", file, e);
                        throw e;
                    }

                    task.addProgress(attrs.size());

                    return FileVisitResult.CONTINUE;
                }

                @Override
                public FileVisitResult preVisitDirectory(Path dir, BasicFileAttributes attrs) throws IOException {
                    if (task.isCancelled()) {
                        return FileVisitResult.TERMINATE;
                    }

                    if (!dir.equals(sourcePath)) {
                        String relativePath = sourcePath.relativize(dir).toString();
                        String entryName = baseName + "/" + relativePath.replace('\\', '/') + "/";
                        zos.putNextEntry(new ZipEntry(entryName));
                        zos.closeEntry();
                    }

                    return FileVisitResult.CONTINUE;
                }
            });

            if (task.isCancelled()) {
                throw new IOException("Download cancelled");
            }

            task.complete();
        } catch (IOException e) {
            if (task.isCancelled()) {
                log.info("Download cancelled: {}", directory.getName());
            } else {
                task.fail(e.getMessage());
                log.error("Error creating ZIP for directory: {}", directory.getName(), e);
            }
            throw e;
        } finally {
            tasks.remove(taskId);
        }
    }

    /**
     * 计算目录总大小
     */
    private long calculateDirectorySize(File directory) {
        final long[] totalSize = {0};

        try {
            Files.walkFileTree(directory.toPath(), new SimpleFileVisitor<Path>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                    totalSize[0] += attrs.size();
                    return FileVisitResult.CONTINUE;
                }

                @Override
                public FileVisitResult preVisitDirectory(Path dir, BasicFileAttributes attrs) {
                    // 跳过隐藏目录
                    if (dir.getFileName().toString().startsWith(".")) {
                        return FileVisitResult.SKIP_SUBTREE;
                    }
                    return FileVisitResult.CONTINUE;
                }
            });
        } catch (IOException e) {
            log.error("Error calculating directory size: {}", directory, e);
        }

        return totalSize[0];
    }

    /**
     * 取消下载
     */
    public boolean cancelDownload(String taskId) {
        DownloadTask task = tasks.get(taskId);
        if (task != null) {
            task.cancel();
            log.info("Download cancelled: {}", taskId);
            return true;
        }
        return false;
    }

    /**
     * 获取下载进度
     */
    public DownloadProgressDTO getProgress(String taskId) {
        DownloadTask task = tasks.get(taskId);
        if (task != null) {
            return task.toDTO();
        }
        return null;
    }
}
