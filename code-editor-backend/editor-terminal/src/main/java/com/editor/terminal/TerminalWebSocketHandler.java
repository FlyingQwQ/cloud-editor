package com.editor.terminal;

import cn.dev33.satoken.stp.StpUtil;
import cn.hutool.json.JSONObject;
import cn.hutool.json.JSONUtil;
import com.editor.auth.mapper.PermissionMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class TerminalWebSocketHandler extends TextWebSocketHandler {
    private static final Logger log = LoggerFactory.getLogger(TerminalWebSocketHandler.class);

    private final TerminalSessionManager sessionManager;
    private final TerminalSessionDatabaseService sessionDbService;
    private final PermissionMapper permissionMapper;
    private final Map<String, TerminalSession> sessionMap = new ConcurrentHashMap<>();
    private final Map<String, String> projectPathMap = new ConcurrentHashMap<>();
    private final Map<String, Long> userIdMap = new ConcurrentHashMap<>();
    private final Map<String, String> tokenMap = new ConcurrentHashMap<>(); // Track tokens for validation

    public TerminalWebSocketHandler(TerminalSessionManager sessionManager, TerminalSessionDatabaseService sessionDbService, PermissionMapper permissionMapper) {
        this.sessionManager = sessionManager;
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

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        log.info("WebSocket connection established: {}", session.getId());

        // Get userId and token from handshake attributes (set by AuthWebSocketInterceptor)
        Long userId = (Long) session.getAttributes().get("userId");
        String token = (String) session.getAttributes().get("token");

        // Always put userId in map, even if null (for debugging)
        userIdMap.put(session.getId(), userId);
        if (token != null) {
            tokenMap.put(session.getId(), token);
        }

        if (userId != null) {
            log.info("WebSocket session {} associated with user {}", session.getId(), userId);

            // 检查终端访问权限
            if (!hasTerminalAccess(userId)) {
                log.warn("User {} does not have terminal access permission", userId);
                // 发送权限拒绝消息后关闭连接
                try {
                    JSONObject errorMsg = new JSONObject();
                    errorMsg.set("type", "error");
                    errorMsg.set("message", "您没有终端访问权限");
                    session.sendMessage(new TextMessage(errorMsg.toString()));
                } catch (Exception e) {
                    log.error("Error sending permission denied message", e);
                }
                session.close(CloseStatus.NOT_ACCEPTABLE);
                return;
            }
        } else {
            log.warn("WebSocket session {} has no userId (user not logged in or token invalid)", session.getId());
            // 未登录用户不允许访问终端
            try {
                JSONObject errorMsg = new JSONObject();
                errorMsg.set("type", "error");
                errorMsg.set("message", "请先登录");
                session.sendMessage(new TextMessage(errorMsg.toString()));
            } catch (Exception e) {
                log.error("Error sending login required message", e);
            }
            session.close(CloseStatus.NOT_ACCEPTABLE);
            return;
        }

        String projectPath = getPathParameter(session, "cwd");
        // ConcurrentHashMap 不允许 null 值，使用空字符串代替
        projectPathMap.put(session.getId(), projectPath != null ? projectPath : "");
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        String payload = message.getPayload();

        try {
            JSONObject json = JSONUtil.parseObj(payload);
            String type = json.getStr("type");

            switch (type) {
                case "init":
                    handleInit(session, json);
                    break;
                case "restore":
                    handleRestore(session, json);
                    break;
                case "input":
                    handleInput(session, json);
                    break;
                case "resize":
                    handleResize(session, json);
                    break;
                case "hide":
                    handleHide(session, json);
                    break;
                case "close":
                    handleClose(session, json);
                    break;
                default:
                    log.warn("Unknown message type: {}", type);
            }
        } catch (Exception e) {
            log.error("Error handling message: {}", payload, e);
        }
    }

    private void handleInit(WebSocketSession session, JSONObject json) throws IOException {
        int cols = json.getInt("cols", 80);
        int rows = json.getInt("rows", 24);

        String projectPath = projectPathMap.get(session.getId());
        String cwd = sessionManager.getDefaultWorkingDirectory(projectPath);
        Long userId = userIdMap.get(session.getId());

        // createSession 内部会发送 ready 消息
        TerminalSession terminalSession = sessionManager.createSession(session, cwd, cols, rows, userId);
        sessionMap.put(session.getId(), terminalSession);
    }

    private void handleRestore(WebSocketSession session, JSONObject json) throws IOException {
        String sessionId = json.getStr("sessionId");
        int cols = json.getInt("cols", 80);
        int rows = json.getInt("rows", 24);

        log.info("handleRestore called: sessionId={}, cols={}, rows={}", sessionId, cols, rows);

        TerminalSession terminalSession = sessionManager.restoreSession(session, sessionId, cols, rows);

        if (terminalSession != null) {
            sessionMap.put(session.getId(), terminalSession);
            log.info("Session restored successfully: {}", sessionId);
            // ready 消息已在 restoreSession 内部发送
        } else {
            log.warn("Session not found for restore: {}, creating new session", sessionId);
            // 会话不存在，创建新会话
            handleInit(session, json);
        }
    }

    private void handleInput(WebSocketSession session, JSONObject json) throws IOException {
        TerminalSession terminalSession = sessionMap.get(session.getId());
        if (terminalSession != null) {
            String data = json.getStr("data");
            log.debug("Input received for session {}, data length: {}", terminalSession.getSessionId(), data != null ? data.length() : 0);
            terminalSession.writeInput(data);
        } else {
            log.warn("handleInput: No terminal session found for WebSocket {}", session.getId());
        }
    }

    private void handleResize(WebSocketSession session, JSONObject json) {
        TerminalSession terminalSession = sessionMap.get(session.getId());
        if (terminalSession != null) {
            int cols = json.getInt("cols", 80);
            int rows = json.getInt("rows", 24);
            terminalSession.resize(cols, rows);
        }
    }

    private void handleHide(WebSocketSession session, JSONObject json) {
        TerminalSession terminalSession = sessionMap.remove(session.getId());
        if (terminalSession != null) {
            sessionManager.hideSession(terminalSession.getSessionId());
        }
    }

    private void handleClose(WebSocketSession session, JSONObject json) {
        TerminalSession terminalSession = sessionMap.remove(session.getId());
        if (terminalSession != null) {
            sessionManager.closeSession(terminalSession.getSessionId());
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        log.info("WebSocket connection closed: {}, status: {}", session.getId(), status);
        TerminalSession terminalSession = sessionMap.remove(session.getId());
        projectPathMap.remove(session.getId());
        userIdMap.remove(session.getId());
        tokenMap.remove(session.getId());
        // WebSocket 断开时，不销毁会话，而是标记为隐藏
        if (terminalSession != null) {
            sessionManager.hideSession(terminalSession.getSessionId());
        }
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
        log.error("WebSocket transport error: {}", session.getId(), exception);
    }

    // Disconnect all WebSocket sessions for a specific user (called when user logs out)
    public void disconnectUserSessions(Long userId) {
        log.info("Disconnecting all WebSocket sessions for user: {}", userId);
        for (Map.Entry<String, Long> entry : userIdMap.entrySet()) {
            if (userId.equals(entry.getValue())) {
                String sessionId = entry.getKey();
                try {
                    // Find and close the WebSocket session
                    TerminalSession terminalSession = sessionMap.get(sessionId);
                    if (terminalSession != null && terminalSession.getWebSocketSession() != null) {
                        terminalSession.getWebSocketSession().close(CloseStatus.GOING_AWAY);
                        log.info("Closed WebSocket session {} for user {}", sessionId, userId);
                    }
                } catch (Exception e) {
                    log.error("Error closing WebSocket session {} for user {}", sessionId, userId, e);
                }
            }
        }
    }

    // 获取所有可恢复的会话
    public List<TerminalHistoryMeta> getRestorableSessions() {
        return sessionManager.getAllPersistedSessions();
    }

    // 获取指定用户的可恢复会话
    public List<TerminalHistoryMeta> getRestorableSessionsForUser(Long userId) {
        return sessionManager.getSessionsForUser(userId);
    }

    // 获取当前WebSocket会话关联的用户ID
    public Long getUserIdForSession(String webSocketSessionId) {
        return userIdMap.get(webSocketSessionId);
    }

    private String getPathParameter(WebSocketSession session, String param) {
        String query = session.getUri().getQuery();
        if (query != null) {
            for (String pair : query.split("&")) {
                String[] kv = pair.split("=", 2);
                if (kv.length == 2 && kv[0].equals(param)) {
                    return URLDecoder.decode(kv[1], StandardCharsets.UTF_8);
                }
            }
        }
        return null;
    }
}