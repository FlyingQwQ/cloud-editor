package com.editor.terminal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketSession;

import java.io.File;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class TerminalSessionManager {
    private static final Logger log = LoggerFactory.getLogger(TerminalSessionManager.class);
    private static final long HIDDEN_SESSION_TIMEOUT = 30 * 60 * 1000; // 30分钟

    private final Map<String, TerminalSession> sessions = new ConcurrentHashMap<>();
    private final Map<String, TerminalSession> hiddenSessions = new ConcurrentHashMap<>();
    private final Map<String, Long> sessionUserMap = new ConcurrentHashMap<>();
    private final TerminalSessionDatabaseService sessionDbService;

    public TerminalSessionManager(TerminalSessionDatabaseService sessionDbService) {
        this.sessionDbService = sessionDbService;
    }

    public TerminalSession createSession(WebSocketSession webSocketSession, String cwd, int cols, int rows) throws IOException {
        return createSession(webSocketSession, cwd, cols, rows, null, null);
    }

    public TerminalSession createSession(WebSocketSession webSocketSession, String cwd, int cols, int rows, Long userId) throws IOException {
        return createSession(webSocketSession, cwd, cols, rows, null, userId);
    }

    public TerminalSession createSession(WebSocketSession webSocketSession, String cwd, int cols, int rows, String existingSessionId, Long userId) throws IOException {
        String sessionId = existingSessionId != null ? existingSessionId : UUID.randomUUID().toString();

        // 先创建历史记录（分配名称），存入数据库
        sessionDbService.createHistory(sessionId, cwd, userId);

        TerminalSession session = new TerminalSession(sessionId, webSocketSession, sessionDbService);
        session.start(cwd, cols, rows);
        sessions.put(sessionId, session);

        // Associate session with user
        if (userId != null) {
            sessionUserMap.put(sessionId, userId);
        }

        log.info("Created terminal session: {} in {} for user {}", sessionId, cwd, userId);
        return session;
    }

    // 恢复会话（优先从隐藏池恢复，否则创建新会话）
    public TerminalSession restoreSession(WebSocketSession webSocketSession, String sessionId, int cols, int rows) throws IOException {
        // 先检查隐藏池
        TerminalSession hiddenSession = hiddenSessions.remove(sessionId);
        if (hiddenSession != null && hiddenSession.isActive()) {
            // 重新绑定 WebSocket
            hiddenSession.reconnectWebSocket(webSocketSession);
            sessions.put(sessionId, hiddenSession);
            hiddenSession.resize(cols, rows);
            log.info("Restored terminal session from hidden pool: {}", sessionId);

            // 发送 ready 消息（带历史输出）
            String history = sessionDbService.getHistory(sessionId);
            String name = sessionDbService.getSessionName(sessionId);
            hiddenSession.sendReadyMessage(sessionId, hiddenSession.getCwd(), history, name);
            return hiddenSession;
        }

        // 检查是否有历史记录
        TerminalHistoryMeta meta = sessionDbService.getHistoryMeta(sessionId);
        if (meta == null) {
            return null;
        }

        // 获取历史输出（在创建新会话之前）
        String history = sessionDbService.getHistory(sessionId);

        // 创建新会话（这会发送 ready 消息，但不包含历史）
        TerminalSession session = createSessionForRestore(webSocketSession, meta.getCwd(), cols, rows, sessionId, history);
        return session;
    }

    // 为恢复会话创建新终端（发送历史记录）
    private TerminalSession createSessionForRestore(WebSocketSession webSocketSession, String cwd, int cols, int rows, String sessionId, String history) throws IOException {
        // 创建历史记录（从数据库恢复）
        sessionDbService.createHistory(sessionId, cwd, null);

        TerminalSession session = new TerminalSession(sessionId, webSocketSession, sessionDbService);
        session.startWithHistory(cwd, cols, rows, history);
        sessions.put(sessionId, session);

        log.info("Created terminal session for restore: {} in {}", sessionId, cwd);
        return session;
    }

    // 隐藏会话（移入隐藏池，保持 PTY 运行）
    public void hideSession(String sessionId) {
        TerminalSession session = sessions.remove(sessionId);
        if (session != null) {
            // 断开 WebSocket 但保持 PTY 运行
            session.disconnectWebSocket();
            // 移入隐藏池而非销毁
            hiddenSessions.put(sessionId, session);
            log.info("Hidden terminal session: {}", sessionId);
        }
    }

    // 定期清理长时间未活动的隐藏会话
    @Scheduled(fixedRate = 300000) // 5分钟检查一次
    public void cleanupHiddenSessions() {
        long now = System.currentTimeMillis();
        hiddenSessions.entrySet().removeIf(entry -> {
            TerminalSession session = entry.getValue();
            // 超时或不再活跃则关闭
            if (!session.isActive() || session.getLastActivityTime() < now - HIDDEN_SESSION_TIMEOUT) {
                session.close();
                sessionDbService.deleteHistory(entry.getKey());
                log.info("Cleaned up inactive hidden session: {}", entry.getKey());
                return true;
            }
            return false;
        });
    }

    // 关闭会话（销毁，删除历史）
    public void closeSession(String sessionId) {
        TerminalSession session = sessions.remove(sessionId);
        if (session == null) {
            session = hiddenSessions.remove(sessionId);
        }
        sessionUserMap.remove(sessionId);
        if (session != null) {
            session.close();
        }
        sessionDbService.deleteHistory(sessionId);
        log.info("Closed terminal session: {}", sessionId);
    }

    public TerminalSession getSession(String sessionId) {
        return sessions.get(sessionId);
    }

    public void removeSession(String sessionId) {
        TerminalSession session = sessions.remove(sessionId);
        sessionUserMap.remove(sessionId);
        if (session != null) {
            session.close();
            log.info("Removed terminal session: {}", sessionId);
        }
    }

    public void closeAllSessions() {
        sessions.values().forEach(TerminalSession::close);
        sessions.clear();
        hiddenSessions.values().forEach(TerminalSession::close);
        hiddenSessions.clear();
        sessionUserMap.clear();
    }

    // 获取所有持久化的会话
    public List<TerminalHistoryMeta> getAllPersistedSessions() {
        return sessionDbService.getAllActiveSessions(null);
    }

    // 获取指定用户的会话
    public List<TerminalHistoryMeta> getSessionsForUser(Long userId) {
        return sessionDbService.getAllActiveSessions(userId);
    }

    // 获取历史输出
    public String getHistory(String sessionId) {
        return sessionDbService.getHistory(sessionId);
    }

    public String getDefaultWorkingDirectory(String projectPath) {
        if (projectPath != null && !projectPath.isEmpty()) {
            File projectDir = new File(projectPath);
            if (projectDir.exists() && projectDir.isDirectory()) {
                return projectPath;
            }
        }
        return System.getProperty("user.home");
    }
}
