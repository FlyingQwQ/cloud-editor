package com.editor.terminal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class TerminalHistoryService {
    private static final Logger log = LoggerFactory.getLogger(TerminalHistoryService.class);

    private static final String HISTORY_DIR = "./data/terminal_sessions";
    private static final int MAX_HISTORY_SIZE = 100 * 1024; // 100KB per session

    private final Map<String, StringBuilder> outputBuffers = new ConcurrentHashMap<>();
    private final Map<String, String> sessionCwds = new ConcurrentHashMap<>();
    private final Map<String, String> sessionNames = new ConcurrentHashMap<>();
    private final Set<Integer> usedNumbers = ConcurrentHashMap.newKeySet();
    private final Queue<Integer> availableNumbers = new LinkedList<>();
    private int sessionCounter = 0;

    public TerminalHistoryService() {
        initHistoryDir();
    }

    private void initHistoryDir() {
        try {
            Path dir = Paths.get(HISTORY_DIR);
            if (!Files.exists(dir)) {
                Files.createDirectories(dir);
                log.info("Created terminal history directory: {}", dir.toAbsolutePath());
            }
        } catch (IOException e) {
            log.error("Error creating terminal history directory", e);
        }
    }

    private Path getSessionFile(String sessionId) {
        return Paths.get(HISTORY_DIR, sessionId + ".log");
    }

    private Path getMetaFile(String sessionId) {
        return Paths.get(HISTORY_DIR, sessionId + ".meta");
    }

    // 创建新的历史记录
    public void createHistory(String sessionId, String cwd) {
        // 如果已有历史，不要重置
        if (outputBuffers.containsKey(sessionId)) {
            log.info("History already exists for session: {}, skipping creation", sessionId);
            return;
        }

        outputBuffers.put(sessionId, new StringBuilder());
        sessionCwds.put(sessionId, cwd);

        // 分配序号：优先重用已释放的
        int number;
        synchronized (availableNumbers) {
            if (!availableNumbers.isEmpty()) {
                number = availableNumbers.poll();
            } else {
                sessionCounter++;
                number = sessionCounter;
            }
            usedNumbers.add(number);
        }

        String name = "Terminal " + number;
        sessionNames.put(sessionId, name);

        // 保存元数据
        saveMeta(sessionId, cwd, name);

        log.info("Created terminal history for session: {} in {}, name: {}", sessionId, cwd, name);
    }

    // 保存元数据
    private void saveMeta(String sessionId, String cwd, String name) {
        try {
            Path metaFile = getMetaFile(sessionId);
            String content = "cwd=" + cwd + "\nname=" + name + "\ncreated=" + System.currentTimeMillis() + "\n";
            Files.writeString(metaFile, content, StandardCharsets.UTF_8);
        } catch (IOException e) {
            log.error("Error saving meta for session: {}", sessionId, e);
        }
    }

    // 追加输出
    public void appendOutput(String sessionId, String output) {
        // 追加到内存缓冲
        StringBuilder buffer = outputBuffers.get(sessionId);
        if (buffer != null) {
            buffer.append(output);

            // 限制内存缓冲区大小
            if (buffer.length() > MAX_HISTORY_SIZE) {
                buffer.delete(0, buffer.length() - MAX_HISTORY_SIZE);
            }
        }

        // 实时追加到文件
        try {
            Path logFile = getSessionFile(sessionId);
            Files.writeString(logFile, output, StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException e) {
            log.error("Error appending output to file for session: {}", sessionId, e);
        }
    }

    // 持久化输出历史（从内存缓冲写入文件）
    public void persistHistory(String sessionId) {
        StringBuilder buffer = outputBuffers.get(sessionId);
        if (buffer == null || buffer.length() == 0) return;

        try {
            Path logFile = getSessionFile(sessionId);
            // 检查文件是否已存在内容
            if (Files.exists(logFile)) {
                // 文件已经实时写入，不需要再写入
                log.info("History already persisted for session: {}", sessionId);
            } else {
                // 文件不存在，写入内存缓冲
                Files.writeString(logFile, buffer.toString(), StandardCharsets.UTF_8);
                log.info("Persisted history for session: {}, size: {} bytes", sessionId, buffer.length());
            }
        } catch (IOException e) {
            log.error("Error persisting terminal history", e);
        }
    }

    // 读取历史输出
    public String getHistory(String sessionId) {
        // 先从文件读取（文件是持久化的）
        try {
            Path logFile = getSessionFile(sessionId);
            if (Files.exists(logFile)) {
                String content = Files.readString(logFile, StandardCharsets.UTF_8);
                log.info("Read history from file for session: {}, size: {} bytes", sessionId, content.length());
                return content;
            }
        } catch (IOException e) {
            log.error("Error reading terminal history from file", e);
        }

        // 如果文件不存在，检查内存缓冲
        StringBuilder buffer = outputBuffers.get(sessionId);
        if (buffer != null && buffer.length() > 0) {
            return buffer.toString();
        }

        return null;
    }

    // 获取会话元数据
    public TerminalHistoryMeta getHistoryMeta(String sessionId) {
        TerminalHistoryMeta meta = new TerminalHistoryMeta();
        meta.setId(sessionId);

        // 从内存获取
        String cwd = sessionCwds.get(sessionId);
        String name = sessionNames.get(sessionId);
        if (cwd != null) {
            meta.setCwd(cwd);
            meta.setName(name);
            return meta;
        }

        // 从文件读取元数据
        try {
            Path metaFile = getMetaFile(sessionId);
            if (Files.exists(metaFile)) {
                List<String> lines = Files.readAllLines(metaFile, StandardCharsets.UTF_8);
                for (String line : lines) {
                    if (line.startsWith("cwd=")) {
                        meta.setCwd(line.substring(4));
                    } else if (line.startsWith("name=")) {
                        meta.setName(line.substring(5));
                    }
                }

                // 更新计数器和已用序号集合
                if (meta.getName() != null) {
                    try {
                        String numStr = meta.getName().replace("Terminal ", "");
                        int num = Integer.parseInt(numStr);
                        usedNumbers.add(num);
                        if (num > sessionCounter) {
                            sessionCounter = num;
                        }
                    } catch (NumberFormatException e) {
                        // 忽略
                    }
                }

                // 元数据文件存在即可恢复会话
                if (meta.getCwd() != null && !meta.getCwd().isEmpty()) {
                    return meta;
                }
            }
        } catch (IOException e) {
            log.error("Error reading meta file for session: {}", sessionId, e);
        }
        return null;
    }

    // 获取所有活跃会话
    public List<TerminalHistoryMeta> getAllActiveSessions() {
        List<TerminalHistoryMeta> sessions = new ArrayList<>();

        try {
            Path dir = Paths.get(HISTORY_DIR);
            if (!Files.exists(dir)) {
                return sessions;
            }

            // 遍历 .meta 文件
            try (DirectoryStream<Path> stream = Files.newDirectoryStream(dir, "*.meta")) {
                for (Path metaFile : stream) {
                    String filename = metaFile.getFileName().toString();
                    String sessionId = filename.substring(0, filename.length() - 5); // 去掉 .meta

                    TerminalHistoryMeta meta = getHistoryMeta(sessionId);
                    if (meta != null) {
                        sessions.add(meta);
                    }
                }
            }
        } catch (IOException e) {
            log.error("Error getting all active sessions", e);
        }

        return sessions;
    }

    // 删除历史记录（用户手动关闭时）
    public void deleteHistory(String sessionId) {
        outputBuffers.remove(sessionId);
        sessionCwds.remove(sessionId);

        // 回收序号
        String name = sessionNames.remove(sessionId);
        if (name != null) {
            try {
                String numStr = name.replace("Terminal ", "");
                int num = Integer.parseInt(numStr);
                usedNumbers.remove(num);
                synchronized (availableNumbers) {
                    availableNumbers.add(num);
                }
                log.info("Recycled terminal number: {}", num);
            } catch (NumberFormatException e) {
                // 忽略
            }
        }

        try {
            Path logFile = getSessionFile(sessionId);
            if (Files.exists(logFile)) {
                Files.delete(logFile);
            }

            Path metaFile = getMetaFile(sessionId);
            if (Files.exists(metaFile)) {
                Files.delete(metaFile);
            }

            log.info("Deleted history for session: {}", sessionId);
        } catch (IOException e) {
            log.error("Error deleting terminal history", e);
        }
    }

    // 清理过期历史
    public void cleanupOldHistory(int daysToKeep) {
        try {
            Path dir = Paths.get(HISTORY_DIR);
            if (!Files.exists(dir)) return;

            long cutoffTime = System.currentTimeMillis() - (daysToKeep * 24L * 60 * 60 * 1000);

            try (DirectoryStream<Path> stream = Files.newDirectoryStream(dir, "*.meta")) {
                for (Path metaFile : stream) {
                    long lastModified = Files.getLastModifiedTime(metaFile).toMillis();
                    if (lastModified < cutoffTime) {
                        String filename = metaFile.getFileName().toString();
                        String sessionId = filename.substring(0, filename.length() - 5);
                        deleteHistory(sessionId);
                        log.info("Cleaned up old session: {}", sessionId);
                    }
                }
            }
        } catch (IOException e) {
            log.error("Error cleaning up old terminal history", e);
        }
    }

    // 移除内存缓冲（保留文件记录）
    public void removeBuffer(String sessionId) {
        outputBuffers.remove(sessionId);
    }

    // 检查会话是否存在
    public boolean hasHistory(String sessionId) {
        Path logFile = getSessionFile(sessionId);
        return Files.exists(logFile);
    }

    // 获取会话名称
    public String getSessionName(String sessionId) {
        // 从内存获取
        String name = sessionNames.get(sessionId);
        if (name != null) {
            return name;
        }

        // 从文件读取
        try {
            Path metaFile = getMetaFile(sessionId);
            if (Files.exists(metaFile)) {
                List<String> lines = Files.readAllLines(metaFile, StandardCharsets.UTF_8);
                for (String line : lines) {
                    if (line.startsWith("name=")) {
                        return line.substring(5);
                    }
                }
            }
        } catch (IOException e) {
            log.error("Error reading session name for: {}", sessionId, e);
        }
        return "Terminal";
    }
}
