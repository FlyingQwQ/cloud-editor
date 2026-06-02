package com.editor.auth.event;

import org.springframework.context.ApplicationEvent;

/**
 * 用户登出事件 - 用于解耦 auth 模块和 terminal 模块
 */
public class UserLogoutEvent extends ApplicationEvent {

    private final Long userId;

    public UserLogoutEvent(Object source, Long userId) {
        super(source);
        this.userId = userId;
    }

    public Long getUserId() {
        return userId;
    }
}
