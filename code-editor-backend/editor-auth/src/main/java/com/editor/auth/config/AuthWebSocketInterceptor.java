package com.editor.auth.config;

import cn.dev33.satoken.stp.StpUtil;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.util.Map;

@Component
public class AuthWebSocketInterceptor implements HandshakeInterceptor {

    @Override
    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
                                   WebSocketHandler wsHandler, Map<String, Object> attributes) {

        String token = extractToken(request);

        if (token == null) {
            System.out.println("WebSocket handshake rejected: no token provided");
            return false;
        }

        try {
            Object loginId = StpUtil.getLoginIdByToken(token);
            if (loginId == null) {
                System.out.println("WebSocket handshake rejected: invalid token");
                return false;
            }

            attributes.put("userId", Long.parseLong(loginId.toString()));
            attributes.put("token", token);
            System.out.println("WebSocket handshake accepted for user: " + loginId);
            return true;
        } catch (Exception e) {
            System.out.println("WebSocket handshake rejected: token validation failed - " + e.getMessage());
            return false;
        }
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response,
                               WebSocketHandler wsHandler, Exception exception) {
    }

    private String extractToken(ServerHttpRequest request) {
        if (request instanceof ServletServerHttpRequest) {
            ServletServerHttpRequest servletRequest = (ServletServerHttpRequest) request;
            String token = servletRequest.getServletRequest().getParameter("token");
            if (token != null && !token.isEmpty()) {
                return token;
            }

            String header = servletRequest.getServletRequest().getHeader("Authorization");
            if (header != null && !header.isEmpty()) {
                return header;
            }
        }
        return null;
    }
}