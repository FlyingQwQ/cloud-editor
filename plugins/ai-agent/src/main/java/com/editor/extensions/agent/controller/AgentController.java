package com.editor.extensions.agent.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.editor.extensions.agent.dto.AgentRequest;
import com.editor.extensions.agent.dto.AgentResponse;
import com.editor.extensions.agent.dto.SessionDTO;
import com.editor.extensions.agent.dto.ToolCallDTO;
import com.editor.extensions.agent.entity.AgentSession;
import com.editor.extensions.agent.service.AgentService;
import com.editor.extensions.agent.service.SessionManager;
import com.editor.extensions.agent.tools.ToolResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Agent REST API 控制器
 */
@Slf4j
@RestController
@RequestMapping("/api/agent")
@RequiredArgsConstructor
public class AgentController {
    private final AgentService agentService;
    private final SessionManager sessionManager;

    /**
     * 获取会话列表
     */
    @GetMapping("/sessions")
    public List<SessionDTO> getSessions() {
        Long userId = StpUtil.getLoginIdAsLong();
        List<AgentSession> sessions = sessionManager.getSessions(userId);
        return sessions.stream()
                .map(this::toSessionDTO)
                .collect(Collectors.toList());
    }

    /**
     * 创建新会话
     */
    @PostMapping("/sessions")
    public SessionDTO createSession(@RequestBody(required = false) CreateSessionRequest request) {
        Long userId = StpUtil.getLoginIdAsLong();
        String projectPath = request != null ? request.getProjectPath() : null;
        AgentSession session = sessionManager.createSession(userId, projectPath);
        return toSessionDTO(session);
    }

    /**
     * 获取会话详情
     */
    @GetMapping("/sessions/{id}")
    public SessionDTO getSession(@PathVariable String id) {
        AgentSession session = sessionManager.getSession(id);
        if (session == null) {
            return null;
        }
        return toSessionDTO(session);
    }

    /**
     * 删除会话
     */
    @DeleteMapping("/sessions/{id}")
    public void deleteSession(@PathVariable String id) {
        sessionManager.deleteSession(id);
    }

    /**
     * 获取会话消息历史
     */
    @GetMapping("/sessions/{id}/messages")
    public List<AgentMessageDTO> getMessages(@PathVariable String id) {
        return sessionManager.getMessages(id).stream()
                .map(this::toMessageDTO)
                .collect(Collectors.toList());
    }

    /**
     * 清空对话
     */
    @PostMapping("/sessions/{id}/clear")
    public void clearSession(@PathVariable String id) {
        agentService.clearSession(id);
    }

    /**
     * 代码回滚
     */
    @PostMapping("/sessions/{id}/rollback")
    public RollbackResponse rollback(@PathVariable String id, @RequestBody(required = false) RollbackRequest request) {
        String editId = request != null ? request.getEditId() : null;
        boolean success = agentService.rollbackEdit(id, editId);
        return new RollbackResponse(success);
    }

    /**
     * 发送消息（流式响应）
     */
    @PostMapping(value = "/chat", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<AgentResponse> chat(@RequestBody AgentRequest request) {
        Long userId = StpUtil.getLoginIdAsLong();
        return agentService.chat(request, userId);
    }

    /**
     * 执行工具调用
     */
    @PostMapping("/tools/execute")
    public ToolResult executeTool(@RequestBody ToolCallDTO toolCall) {
        Long userId = StpUtil.getLoginIdAsLong();
        return agentService.executeTool(toolCall, userId);
    }

    /**
     * 获取可用工具列表
     */
    @GetMapping("/tools")
    public Object getTools() {
        return agentService.getAvailableTools();
    }

    /**
     * 转换为 SessionDTO
     */
    private SessionDTO toSessionDTO(AgentSession session) {
        SessionDTO dto = new SessionDTO();
        dto.setId(session.getId());
        dto.setTitle(session.getTitle());
        dto.setProjectPath(session.getProjectPath());
        dto.setMessageCount(session.getMessageCount());
        dto.setCreatedAt(session.getCreatedAt());
        dto.setUpdatedAt(session.getUpdatedAt());
        return dto;
    }

    /**
     * 转换为 MessageDTO
     */
    private AgentMessageDTO toMessageDTO(com.editor.extensions.agent.entity.AgentMessage message) {
        AgentMessageDTO dto = new AgentMessageDTO();
        dto.setId(message.getId());
        dto.setSessionId(message.getSessionId());
        dto.setRole(message.getRole());
        dto.setContent(message.getContent());
        dto.setCreatedAt(message.getCreatedAt());
        dto.setIsToolResult(message.getIsToolResult());
        dto.setToolCallId(message.getToolCallId());
        dto.setToolCalls(message.getToolCalls());
        return dto;
    }

    // 内部 DTO 类
    @lombok.Data
    public static class CreateSessionRequest {
        private String projectPath;
    }

    @lombok.Data
    public static class RollbackRequest {
        private String editId;
    }

    @lombok.Data
    public static class RollbackResponse {
        private boolean success;
        public RollbackResponse(boolean success) {
            this.success = success;
        }
    }

    @lombok.Data
    public static class AgentMessageDTO {
        private String id;
        private String sessionId;
        private String role;
        private String content;
        private Long createdAt;
        private Boolean isToolResult;
        private String toolCallId;
        private String toolCalls;
    }
}