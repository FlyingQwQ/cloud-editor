package com.editor.extensions.agent.tools;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

/**
 * 工具接口
 */
public interface Tool {
    /**
     * 获取工具名称
     */
    String getName();

    /**
     * 获取工具描述
     */
    String getDescription();

    /**
     * 获取输入参数 Schema
     */
    ObjectNode getInputSchema();

    /**
     * 执行工具
     * @param input 输入参数
     * @param context 执行上下文
     * @return 执行结果
     */
    ToolResult execute(JsonNode input, ToolContext context);

    /**
     * 是否需要确认
     */
    default boolean requiresConfirmation() {
        return false;
    }

    /**
     * 是否为危险操作
     */
    default boolean isDangerous() {
        return false;
    }
}
