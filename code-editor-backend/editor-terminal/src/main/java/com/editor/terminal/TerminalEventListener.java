package com.editor.terminal;

import com.editor.auth.event.UserLogoutEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 终端事件监听器 - 处理用户登出等事件
 */
@Component
public class TerminalEventListener {

    private static final Logger log = LoggerFactory.getLogger(TerminalEventListener.class);

    private final TerminalSessionManager sessionManager;
    private final TerminalWebSocketHandler webSocketHandler;

    public TerminalEventListener(TerminalSessionManager sessionManager, TerminalWebSocketHandler webSocketHandler) {
        this.sessionManager = sessionManager;
        this.webSocketHandler = webSocketHandler;
    }

    /**
     * 监听用户登出事件，断开该用户的所有终端连接
     */
    @EventListener
    public void onUserLogout(UserLogoutEvent event) {
        Long userId = event.getUserId();
        log.info("Received UserLogoutEvent for user: {}", userId);
        webSocketHandler.disconnectUserSessions(userId);
    }
}
