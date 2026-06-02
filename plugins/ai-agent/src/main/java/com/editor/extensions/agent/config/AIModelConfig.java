package com.editor.extensions.agent.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * AI 模型配置
 * 支持多种 AI 平台：Anthropic Claude、OpenAI、DeepSeek、讯飞星火等
 */
@Data
@Configuration
@ConfigurationProperties(prefix = "ai")
public class AIModelConfig {
    /**
     * AI 提供商 (anthropic, openai, deepseek, xfyun, custom)
     */
    private String provider = "anthropic";

    /**
     * API Key
     */
    private String apiKey;

    /**
     * API 基础 URL (可选，用于自定义端点或代理)
     * 例如：
     * - DeepSeek: https://api.deepseek.com/v1
     * - 讯飞星火: https://maas-coding-api.cn-huabei-1.xf-yun.com/anthropic
     * - 自定义代理: https://your-proxy.com/v1
     */
    private String apiBaseUrl;

    /**
     * 模型名称
     * - Anthropic: claude-sonnet-4-20250514, claude-opus-4-20250514
     * - DeepSeek: deepseek-chat, deepseek-coder
     * - 讯飞星火: 根据平台提供的模型名称
     */
    private String model = "claude-sonnet-4-20250514";

    /**
     * 最大输出 token 数
     */
    private int maxTokens = 4096;

    /**
     * 温度参数
     */
    private double temperature = 0.7;

    /**
     * 是否启用流式响应
     */
    private boolean streamingEnabled = true;

    /**
     * 请求超时时间（毫秒）
     */
    private int timeout = 120000;

    /**
     * 获取完整的 API URL
     * 注意：
     * - Anthropic: /v1/messages
     * - 讯飞星火 Maas API: /anthropic/v1/messages
     */
    public String getApiUrl() {
        // 如果自定义了 API 基础 URL，优先使用
        if (apiBaseUrl != null && !apiBaseUrl.isEmpty()) {
            // 确保不以 / 结尾
            String baseUrl = apiBaseUrl.endsWith("/") ? apiBaseUrl.substring(0, apiBaseUrl.length() - 1) : apiBaseUrl;
            // 如果已经包含完整路径，直接返回
            if (baseUrl.contains("/messages") || baseUrl.contains("/chat/completions")) {
                return baseUrl;
            }
            // 对于 xfyun，添加 /anthropic/v1/messages
            if ("xfyun".equalsIgnoreCase(provider)) {
                return baseUrl + "/anthropic/v1/messages";
            }
            // 否则添加 /v1/messages 端点
            return baseUrl + "/v1/messages";
        }

        // 默认 URL 根据提供商选择
        return switch (provider.toLowerCase()) {
            case "anthropic" -> "https://api.anthropic.com/v1/messages";
            case "openai" -> "https://api.openai.com/v1/chat/completions";
            case "deepseek" -> "https://api.deepseek.com/v1/chat/completions";
            // 讯飞星火 Maas API 使用 /anthropic/v1/messages
            case "xfyun" -> "https://maas-coding-api.cn-huabei-1.xf-yun.com/anthropic/v1/messages";
            default -> "https://api.anthropic.com/v1/messages";
        };
    }

    /**
     * 获取 API 基础 URL（不含端点）
     */
    public String getApiBaseUrl() {
        if (apiBaseUrl != null && !apiBaseUrl.isEmpty()) {
            String baseUrl = apiBaseUrl.endsWith("/") ? apiBaseUrl.substring(0, apiBaseUrl.length() - 1) : apiBaseUrl;
            // 移除端点后缀
            if (baseUrl.endsWith("/messages")) {
                baseUrl = baseUrl.substring(0, baseUrl.length() - "/messages".length());
            } else if (baseUrl.endsWith("/chat/completions")) {
                baseUrl = baseUrl.substring(0, baseUrl.length() - "/chat/completions".length());
            }
            return baseUrl;
        }

        return switch (provider.toLowerCase()) {
            case "anthropic" -> "https://api.anthropic.com/v1";
            case "openai" -> "https://api.openai.com/v1";
            case "deepseek" -> "https://api.deepseek.com/v1";
            case "xfyun" -> "https://maas-api.cn-huabei-1.xf-yun.com/v1";
            default -> "https://api.anthropic.com/v1";
        };
    }

    /**
     * 检查是否已配置 API Key
     */
    public boolean isConfigured() {
        return apiKey != null && !apiKey.isEmpty();
    }

    /**
     * 是否使用 Anthropic 兼容格式
     * 大多数平台都支持 Anthropic 格式的 API
     */
    public boolean isAnthropicCompatible() {
        return switch (provider.toLowerCase()) {
            case "anthropic", "deepseek", "xfyun", "custom" -> true;
            case "openai" -> false;
            default -> true;
        };
    }
}
