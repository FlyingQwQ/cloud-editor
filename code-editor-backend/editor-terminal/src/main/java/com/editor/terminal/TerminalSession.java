package com.editor.terminal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.locks.ReentrantLock;

public class TerminalSession {
    private static final Logger log = LoggerFactory.getLogger(TerminalSession.class);

    private String sessionId;
    private WebSocketSession webSocketSession;
    private PtyProcessWrapper ptyProcess;
    private ExecutorService readExecutor;
    private AtomicBoolean active = new AtomicBoolean(false);
    private TerminalSessionDatabaseService historyService;
    private String cwd;
    private volatile long lastActivityTime = System.currentTimeMillis();
    private final ReentrantLock writeLock = new ReentrantLock();

    public TerminalSession(String sessionId, WebSocketSession webSocketSession) {
        this(sessionId, webSocketSession, null);
    }

    public TerminalSession(String sessionId, WebSocketSession webSocketSession, TerminalSessionDatabaseService historyService) {
        this.sessionId = sessionId;
        this.webSocketSession = webSocketSession;
        this.historyService = historyService;
        this.readExecutor = Executors.newSingleThreadExecutor();
        this.ptyProcess = new PtyProcessWrapper();
    }

    public void start(String cwd, int cols, int rows) throws IOException {
        this.cwd = cwd;
        ptyProcess.start(cwd, cols, rows);
        active.set(true);
        // 先发送 ready 消息，再启动输出读取线程
        // 这样确保客户端先收到 ready，再收到 output
        sendReadyMessageOnStart();
        readExecutor.submit(this::readOutput);
    }

    // 启动终端并发送历史记录（用于恢复会话）
    public void startWithHistory(String cwd, int cols, int rows, String history) throws IOException {
        this.cwd = cwd;
        ptyProcess.start(cwd, cols, rows);
        active.set(true);
        // 发送带历史记录的 ready 消息
        sendReadyMessageWithHistory(history);
        readExecutor.submit(this::readOutput);
    }

    private void sendReadyMessageOnStart() {
        writeLock.lock();
        try {
            if (webSocketSession != null && webSocketSession.isOpen()) {
                String name = historyService != null ? historyService.getSessionName(sessionId) : null;
                StringBuilder message = new StringBuilder();
                message.append("{\"type\":\"ready\",\"sessionId\":\"").append(sessionId).append("\"");
                message.append(",\"cwd\":\"").append(escapeJson(cwd)).append("\"");
                message.append(",\"name\":\"").append(escapeJson(name != null ? name : "Terminal")).append("\"");
                message.append("}");
                webSocketSession.sendMessage(new TextMessage(message.toString()));
                log.info("Sent ready message for session: {}", sessionId);
            }
        } catch (Exception e) {
            log.error("Error sending ready message on start", e);
        } finally {
            writeLock.unlock();
        }
    }

    private void sendReadyMessageWithHistory(String history) {
        writeLock.lock();
        try {
            if (webSocketSession != null && webSocketSession.isOpen()) {
                String name = historyService != null ? historyService.getSessionName(sessionId) : null;
                StringBuilder message = new StringBuilder();
                message.append("{\"type\":\"ready\",\"sessionId\":\"").append(sessionId).append("\"");
                message.append(",\"cwd\":\"").append(escapeJson(cwd)).append("\"");
                message.append(",\"name\":\"").append(escapeJson(name != null ? name : "Terminal")).append("\"");
                if (history != null && !history.isEmpty()) {
                    message.append(",\"history\":\"").append(escapeJson(history)).append("\"");
                }
                message.append("}");
                webSocketSession.sendMessage(new TextMessage(message.toString()));
                log.info("Sent ready message with history for session: {}, history size: {}", sessionId, history != null ? history.length() : 0);
            }
        } catch (Exception e) {
            log.error("Error sending ready message with history", e);
        } finally {
            writeLock.unlock();
        }
    }

    private void readOutput() {
        byte[] buffer = new byte[4096];
        log.info("readOutput started for session: {}", sessionId);
        try {
            while (active.get() && ptyProcess.isRunning()) {
                int read = ptyProcess.getInputStream().read(buffer);
                if (read > 0) {
                    String output = new String(buffer, 0, read, StandardCharsets.UTF_8);

                    // 更新活动时间
                    updateActivityTime();

                    // 记录到历史
                    if (historyService != null) {
                        historyService.appendOutput(sessionId, output);
                    }

                    log.debug("Read {} bytes from PTY", read);
                    sendOutput(output);
                } else if (read == -1) {
                    log.info("PTY stream ended for session: {}", sessionId);
                    break;
                }
            }
        } catch (Exception e) {
            if (active.get()) {
                log.error("Error reading PTY output", e);
            }
        } finally {
            if (active.get()) {
                sendExitMessage();
            }
        }
    }

    private void sendOutput(String output) throws IOException {
        writeLock.lock();
        try {
            if (webSocketSession != null && webSocketSession.isOpen()) {
                String message = "{\"type\":\"output\",\"data\":\"" + escapeJson(output) + "\"}";
                webSocketSession.sendMessage(new TextMessage(message));
                log.debug("Sent output to WebSocket, size: {} bytes", output.length());
            } else {
                log.warn("Cannot send output - WebSocket session is null or closed");
            }
        } finally {
            writeLock.unlock();
        }
    }

    private void sendExitMessage() {
        writeLock.lock();
        try {
            if (webSocketSession != null && webSocketSession.isOpen()) {
                String message = "{\"type\":\"exit\",\"code\":0}";
                webSocketSession.sendMessage(new TextMessage(message));
            }
        } catch (IOException e) {
            log.error("Error sending exit message", e);
        } finally {
            writeLock.unlock();
        }
    }

    public void writeInput(String data) throws IOException {
        ptyProcess.write(data);
    }

    public void resize(int cols, int rows) {
        ptyProcess.resize(cols, rows);
    }

    // 断开 WebSocket 但保持 PTY 运行（用于隐藏终端）
    public void disconnectWebSocket() {
        writeLock.lock();
        try {
            this.webSocketSession = null;
        } finally {
            writeLock.unlock();
        }
    }

    // 重新连接 WebSocket（用于恢复终端）
    public void reconnectWebSocket(WebSocketSession newSession) throws IOException {
        writeLock.lock();
        try {
            this.webSocketSession = newSession;
        } finally {
            writeLock.unlock();
        }
    }

    // 发送 ready 消息
    public void sendReadyMessage(String sessionId, String cwd, String history, String name) throws IOException {
        writeLock.lock();
        try {
            if (webSocketSession != null && webSocketSession.isOpen()) {
                StringBuilder message = new StringBuilder();
                message.append("{\"type\":\"ready\",\"sessionId\":\"").append(sessionId).append("\"");
                message.append(",\"cwd\":\"").append(escapeJson(cwd)).append("\"");
                message.append(",\"name\":\"").append(escapeJson(name)).append("\"");
                if (history != null && !history.isEmpty()) {
                    message.append(",\"history\":\"").append(escapeJson(history)).append("\"");
                }
                message.append("}");
                webSocketSession.sendMessage(new TextMessage(message.toString()));
            }
        } finally {
            writeLock.unlock();
        }
    }

    // 发送历史输出
    public void sendHistory(String history) throws IOException {
        writeLock.lock();
        try {
            if (history != null && !history.isEmpty() && webSocketSession != null && webSocketSession.isOpen()) {
                String message = "{\"type\":\"history\",\"data\":\"" + escapeJson(history) + "\"}";
                webSocketSession.sendMessage(new TextMessage(message));
            }
        } finally {
            writeLock.unlock();
        }
    }

    public void close() {
        active.set(false);
        if (ptyProcess != null) {
            ptyProcess.destroy();
        }
        readExecutor.shutdownNow();
    }

    public String getSessionId() {
        return sessionId;
    }

    public String getCwd() {
        return cwd;
    }

    public boolean isActive() {
        return active.get();
    }

    public long getLastActivityTime() {
        return lastActivityTime;
    }

    public void updateActivityTime() {
        lastActivityTime = System.currentTimeMillis();
    }

    public WebSocketSession getWebSocketSession() {
        return webSocketSession;
    }

    private String escapeJson(String value) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '\\':
                    sb.append("\\\\");
                    break;
                case '"':
                    sb.append("\\\"");
                    break;
                case '\n':
                    sb.append("\\n");
                    break;
                case '\r':
                    sb.append("\\r");
                    break;
                case '\t':
                    sb.append("\\t");
                    break;
                default:
                    if (c < ' ') {
                        sb.append(String.format("\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
            }
        }
        return sb.toString();
    }
}
