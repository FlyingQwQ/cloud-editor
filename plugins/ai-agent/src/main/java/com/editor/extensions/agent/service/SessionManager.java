package com.editor.extensions.agent.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.editor.extensions.agent.entity.AgentMessage;
import com.editor.extensions.agent.entity.AgentSession;
import com.editor.extensions.agent.mapper.AgentMessageMapper;
import com.editor.extensions.agent.mapper.AgentSessionMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * 会话管理服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SessionManager {
    private final AgentSessionMapper sessionMapper;
    private final AgentMessageMapper messageMapper;

    /**
     * 创建新会话
     */
    @Transactional
    public AgentSession createSession(Long userId, String projectPath) {
        AgentSession session = new AgentSession();
        session.setId(UUID.randomUUID().toString());
        session.setUserId(userId);
        session.setProjectPath(projectPath);
        session.setTitle("New Chat");
        session.setMessageCount(0);
        session.setCreatedAt(System.currentTimeMillis());
        session.setUpdatedAt(System.currentTimeMillis());
        session.setDeleted(false);

        sessionMapper.insert(session);
        log.info("Created session: {} for user: {}", session.getId(), userId);
        return session;
    }

    /**
     * 获取用户的会话列表
     */
    public List<AgentSession> getSessions(Long userId) {
        return sessionMapper.selectList(
                new LambdaQueryWrapper<AgentSession>()
                        .eq(AgentSession::getUserId, userId)
                        .eq(AgentSession::getDeleted, false)
                        .orderByDesc(AgentSession::getUpdatedAt)
        );
    }

    /**
     * 获取会话详情
     */
    public AgentSession getSession(String sessionId) {
        return sessionMapper.selectById(sessionId);
    }

    /**
     * 获取会话消息
     */
    public List<AgentMessage> getMessages(String sessionId) {
        return messageMapper.selectList(
                new LambdaQueryWrapper<AgentMessage>()
                        .eq(AgentMessage::getSessionId, sessionId)
                        .orderByAsc(AgentMessage::getCreatedAt)
        );
    }

    /**
     * 添加消息
     */
    @Transactional
    public AgentMessage addMessage(String sessionId, String role, String content) {
        AgentMessage message = new AgentMessage();
        message.setId(UUID.randomUUID().toString());
        message.setSessionId(sessionId);
        message.setRole(role);
        message.setContent(content);
        message.setCreatedAt(System.currentTimeMillis());
        message.setIsToolResult(false);

        messageMapper.insert(message);

        // 更新会话消息计数和时间
        AgentSession session = sessionMapper.selectById(sessionId);
        if (session != null) {
            session.setMessageCount(session.getMessageCount() + 1);
            session.setUpdatedAt(System.currentTimeMillis());

            // 如果是第一条用户消息，设置标题
            if ("user".equals(role) && session.getMessageCount() == 1) {
                String title = content.length() > 50 ? content.substring(0, 50) + "..." : content;
                session.setTitle(title);
            }

            sessionMapper.updateById(session);
        }

        return message;
    }

    /**
     * 添加工具调用消息
     */
    @Transactional
    public AgentMessage addToolCallMessage(String sessionId, String role, String content, String toolCalls) {
        AgentMessage message = new AgentMessage();
        message.setId(UUID.randomUUID().toString());
        message.setSessionId(sessionId);
        message.setRole(role);
        message.setContent(content);
        message.setToolCalls(toolCalls);
        message.setCreatedAt(System.currentTimeMillis());
        message.setIsToolResult(false);

        messageMapper.insert(message);

        AgentSession session = sessionMapper.selectById(sessionId);
        if (session != null) {
            session.setMessageCount(session.getMessageCount() + 1);
            session.setUpdatedAt(System.currentTimeMillis());
            sessionMapper.updateById(session);
        }

        return message;
    }

    /**
     * 添加工具结果消息
     */
    @Transactional
    public AgentMessage addToolResultMessage(String sessionId, String toolCallId, String content) {
        AgentMessage message = new AgentMessage();
        message.setId(UUID.randomUUID().toString());
        message.setSessionId(sessionId);
        message.setRole("user");
        message.setContent(content);
        message.setToolCallId(toolCallId);
        message.setIsToolResult(true);
        message.setCreatedAt(System.currentTimeMillis());

        messageMapper.insert(message);

        AgentSession session = sessionMapper.selectById(sessionId);
        if (session != null) {
            session.setMessageCount(session.getMessageCount() + 1);
            session.setUpdatedAt(System.currentTimeMillis());
            sessionMapper.updateById(session);
        }

        return message;
    }

    /**
     * 清空会话消息
     */
    @Transactional
    public void clearMessages(String sessionId) {
        messageMapper.delete(
                new LambdaQueryWrapper<AgentMessage>()
                        .eq(AgentMessage::getSessionId, sessionId)
        );

        AgentSession session = sessionMapper.selectById(sessionId);
        if (session != null) {
            session.setMessageCount(0);
            session.setUpdatedAt(System.currentTimeMillis());
            sessionMapper.updateById(session);
        }

        log.info("Cleared messages for session: {}", sessionId);
    }

    /**
     * 删除会话
     */
    @Transactional
    public void deleteSession(String sessionId) {
        // 软删除会话
        AgentSession session = sessionMapper.selectById(sessionId);
        if (session != null) {
            session.setDeleted(true);
            sessionMapper.updateById(session);
        }

        // 删除消息
        messageMapper.delete(
                new LambdaQueryWrapper<AgentMessage>()
                        .eq(AgentMessage::getSessionId, sessionId)
        );

        log.info("Deleted session: {}", sessionId);
    }
}
