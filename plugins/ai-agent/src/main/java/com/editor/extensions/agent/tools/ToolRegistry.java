package com.editor.extensions.agent.tools;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import java.util.*;

/**
 * 工具注册表
 */
@Slf4j
@Component
public class ToolRegistry {
    private final Map<String, Tool> tools = new HashMap<>();
    private final ObjectMapper objectMapper = new ObjectMapper();

    // 自动注入所有 Tool 实现类
    private final List<Tool> toolList;

    public ToolRegistry(List<Tool> toolList) {
        this.toolList = toolList;
    }

    /**
     * 初始化内置工具
     */
    @PostConstruct
    public void init() {
        // 自动注册所有注入的工具
        for (Tool tool : toolList) {
            register(tool);
        }
        log.info("ToolRegistry initialized with {} tools", tools.size());
    }

    /**
     * 注册工具
     */
    public void register(Tool tool) {
        tools.put(tool.getName(), tool);
        log.info("Registered tool: {}", tool.getName());
    }

    /**
     * 获取工具
     */
    public Tool get(String name) {
        return tools.get(name);
    }

    /**
     * 检查工具是否存在
     */
    public boolean has(String name) {
        return tools.containsKey(name);
    }

    /**
     * 获取所有工具定义（用于 Claude API）
     */
    public List<Map<String, Object>> getDefinitions() {
        List<Map<String, Object>> definitions = new ArrayList<>();
        for (Tool tool : tools.values()) {
            Map<String, Object> def = new HashMap<>();
            def.put("name", tool.getName());
            def.put("description", tool.getDescription());

            Map<String, Object> inputSchema = new HashMap<>();
            inputSchema.put("type", "object");
            ObjectNode schema = tool.getInputSchema();
            if (schema.has("properties")) {
                inputSchema.put("properties", objectMapper.convertValue(schema.get("properties"), Map.class));
            }
            if (schema.has("required")) {
                inputSchema.put("required", objectMapper.convertValue(schema.get("required"), List.class));
            }
            def.put("input_schema", inputSchema);

            definitions.add(def);
        }
        return definitions;
    }

    /**
     * 获取所有工具名称
     */
    public Set<String> getToolNames() {
        return Collections.unmodifiableSet(tools.keySet());
    }
}
