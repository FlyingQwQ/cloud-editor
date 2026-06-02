package com.editor.extensions.agent.service;

import com.editor.extensions.agent.config.AIModelConfig;
import com.editor.extensions.agent.dto.AgentResponse;
import com.editor.extensions.agent.dto.ToolCallDTO;
import com.editor.extensions.agent.tools.ToolRegistry;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Flux;

import jakarta.annotation.PostConstruct;
import java.util.*;

/**
 * Claude API 客户端服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ClaudeApiService {
    private final AIModelConfig config;
    private final ToolRegistry toolRegistry;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private WebClient webClient;

    @PostConstruct
    public void init() {
        WebClient.Builder builder = WebClient.builder()
                .baseUrl(config.getApiUrl())
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE);

        String provider = config.getProvider().toLowerCase();
        String apiKey = config.getApiKey();

        if ("xfyun".equals(provider)) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey);
            builder.defaultHeader("anthropic-version", "2023-06-01");
            log.info("Using Xfyun API with Bearer authentication, URL: {}", config.getApiUrl());
        } else if ("deepseek".equals(provider)) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey);
            log.info("Using DeepSeek API with Bearer authentication");
        } else if ("openai".equals(provider)) {
            builder.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey);
            log.info("Using OpenAI API with Bearer authentication");
        } else {
            builder.defaultHeader("anthropic-version", "2023-06-01");
            builder.defaultHeader("x-api-key", apiKey);
            log.info("Using Anthropic API with x-api-key authentication");
        }

        this.webClient = builder.build();
    }

    /**
     * 发送消息并获取流式响应
     */
    public Flux<AgentResponse> chatStream(List<Map<String, Object>> messages, String sessionId) {
        if (!config.isConfigured()) {
            log.warn("AI API key not configured");
            return Flux.just(
                    AgentResponse.error("AI API 未配置，请在 application.yml 中设置 ai.api-key")
            );
        }

        try {
            Map<String, Object> requestBody = buildRequestBody(messages);

            log.info("Sending request to AI API, provider: {}, model: {}", config.getProvider(), config.getModel());
            log.debug("Request body: {}", objectMapper.writeValueAsString(requestBody));

            // 用于累积工具调用的状态
            Map<Integer, StringBuilder> toolInputBuilders = new HashMap<>();
            Map<Integer, String> toolIds = new HashMap<>();
            Map<Integer, String> toolNames = new HashMap<>();

            return webClient.post()
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToFlux(String.class)
                    .concatMap(chunk -> {
                        // 处理每个数据块
                        List<AgentResponse> responses = new ArrayList<>();
                        String[] lines = chunk.split("\n");

                        for (String line : lines) {
                            if (line.trim().isEmpty()) continue;

                            AgentResponse response = processLine(line, toolInputBuilders, toolIds, toolNames);
                            if (response != null) {
                                responses.add(response);
                            }
                        }

                        return Flux.fromIterable(responses);
                    })
                    // 在流结束时处理剩余的工具调用
                    .concatWith(Flux.defer(() -> {
                        List<AgentResponse> finalResponses = new ArrayList<>();

                        // 处理所有累积的工具调用
                        for (Map.Entry<Integer, StringBuilder> entry : toolInputBuilders.entrySet()) {
                            Integer index = entry.getKey();
                            String inputJson = entry.getValue().toString();
                            String id = toolIds.get(index);
                            String name = toolNames.get(index);

                            if (id != null && name != null) {
                                try {
                                    Map<String, Object> input = new HashMap<>();
                                    if (!inputJson.isEmpty()) {
                                        input = objectMapper.readValue(inputJson, Map.class);
                                    }

                                    ToolCallDTO toolCall = new ToolCallDTO();
                                    toolCall.setId(id);
                                    toolCall.setName(name);
                                    toolCall.setInput(input);

                                    finalResponses.add(AgentResponse.toolUse(toolCall));
                                    log.info("Tool call completed: id={}, name={}", id, name);

                                } catch (Exception e) {
                                    log.error("Failed to parse tool input: {}", inputJson, e);
                                }
                            }
                        }

                        return Flux.fromIterable(finalResponses);
                    }))
                    .onErrorResume(error -> {
                        log.error("Error calling AI API: {}", error.getMessage());
                        return Flux.just(
                                AgentResponse.error("AI API 调用失败: " + error.getMessage())
                        );
                    });

        } catch (Exception e) {
            log.error("Failed to build request", e);
            return Flux.just(
                    AgentResponse.error("构建请求失败: " + e.getMessage())
            );
        }
    }

    /**
     * 处理单行流式数据
     */
    private AgentResponse processLine(String line,
                                       Map<Integer, StringBuilder> toolInputBuilders,
                                       Map<Integer, String> toolIds,
                                       Map<Integer, String> toolNames) {
        try {
            String event = line.trim();
            if (event.isEmpty()) {
                return null;
            }

            // 移除 data: 前缀
            if (event.startsWith("data: ")) {
                event = event.substring(6);
            }

            if (event.isEmpty()) {
                return null;
            }

            Map<String, Object> data = objectMapper.readValue(event, Map.class);
            String type = (String) data.get("type");

            if (type == null) {
                return null;
            }

            switch (type) {
                case "content_block_start":
                    return handleContentBlockStart(data, toolInputBuilders, toolIds, toolNames);
                case "content_block_delta":
                    return handleContentBlockDelta(data, toolInputBuilders);
                case "message_stop":
                    // 消息结束，返回 null，让 concatWith 处理最终的响应
                    return null;
                case "error":
                    Map<String, Object> error = (Map<String, Object>) data.get("error");
                    String message = error != null ? (String) error.get("message") : "Unknown error";
                    return AgentResponse.error(message);
                default:
                    return null;
            }

        } catch (Exception e) {
            log.debug("Failed to parse event: {}", line);
            return null;
        }
    }

    /**
     * 处理 content_block_start 事件
     */
    private AgentResponse handleContentBlockStart(Map<String, Object> data,
                                                   Map<Integer, StringBuilder> toolInputBuilders,
                                                   Map<Integer, String> toolIds,
                                                   Map<Integer, String> toolNames) {
        Integer index = (Integer) data.get("index");
        Map<String, Object> contentBlock = (Map<String, Object>) data.get("content_block");

        if (contentBlock == null) {
            return null;
        }

        String blockType = (String) contentBlock.get("type");

        if ("tool_use".equals(blockType)) {
            String id = (String) contentBlock.get("id");
            String name = (String) contentBlock.get("name");

            toolIds.put(index, id);
            toolNames.put(index, name);
            toolInputBuilders.put(index, new StringBuilder());

            log.debug("Tool use started: id={}, name={}", id, name);
        }

        return null;
    }

    /**
     * 处理 content_block_delta 事件
     */
    private AgentResponse handleContentBlockDelta(Map<String, Object> data,
                                                   Map<Integer, StringBuilder> toolInputBuilders) {
        Integer index = (Integer) data.get("index");
        Map<String, Object> delta = (Map<String, Object>) data.get("delta");

        if (delta == null) {
            return null;
        }

        String deltaType = (String) delta.get("type");

        if ("text_delta".equals(deltaType)) {
            String text = (String) delta.get("text");
            if (text != null && !text.isEmpty()) {
                return AgentResponse.message(text);
            }
        } else if ("input_json_delta".equals(deltaType)) {
            String partialJson = (String) delta.get("partial_json");
            if (partialJson != null && toolInputBuilders.containsKey(index)) {
                toolInputBuilders.get(index).append(partialJson);
                log.debug("Tool input delta for index {}: {} chars", index, partialJson.length());
            }
        }

        return null;
    }

    /**
     * 构建请求体
     */
    private Map<String, Object> buildRequestBody(List<Map<String, Object>> messages) {
        Map<String, Object> body = new HashMap<>();
        body.put("model", config.getModel());
        body.put("max_tokens", config.getMaxTokens());
        body.put("stream", true);

        // 过滤系统消息
        List<Map<String, Object>> filteredMessages = new ArrayList<>();
        for (Map<String, Object> msg : messages) {
            String role = (String) msg.get("role");
            if (!"system".equals(role)) {
                filteredMessages.add(msg);
            }
        }
        body.put("messages", filteredMessages);

        // 添加系统消息
        for (Map<String, Object> msg : messages) {
            if ("system".equals(msg.get("role"))) {
                body.put("system", msg.get("content"));
                break;
            }
        }

        // 添加工具定义
        body.put("tools", toolRegistry.getDefinitions());

        return body;
    }
}