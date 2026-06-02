package com.editor.config;

import com.editor.auth.config.AuthWebSocketInterceptor;
import com.editor.terminal.TerminalWebSocketHandler;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final TerminalWebSocketHandler terminalHandler;
    private final AuthWebSocketInterceptor authInterceptor;

    public WebSocketConfig(TerminalWebSocketHandler terminalHandler, AuthWebSocketInterceptor authInterceptor) {
        this.terminalHandler = terminalHandler;
        this.authInterceptor = authInterceptor;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(terminalHandler, "/ws/terminal")
                .addInterceptors(authInterceptor)
                .setAllowedOrigins("*");
    }
}
