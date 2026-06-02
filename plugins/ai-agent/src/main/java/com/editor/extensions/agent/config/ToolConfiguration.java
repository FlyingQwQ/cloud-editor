package com.editor.extensions.agent.config;

import com.editor.extensions.agent.tools.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;

import jakarta.annotation.PostConstruct;

/**
 * Agent 工具配置
 * 自动注册所有内置工具
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class ToolConfiguration {
    private final ToolRegistry toolRegistry;
    private final FileReadTool fileReadTool;
    private final FileWriteTool fileWriteTool;
    private final FileEditTool fileEditTool;
    private final GlobTool globTool;
    private final GrepTool grepTool;
    private final BashTool bashTool;

    @PostConstruct
    public void registerTools() {
        log.info("Registering built-in tools...");

        toolRegistry.register(fileReadTool);
        toolRegistry.register(fileWriteTool);
        toolRegistry.register(fileEditTool);
        toolRegistry.register(globTool);
        toolRegistry.register(grepTool);
        toolRegistry.register(bashTool);

        log.info("Registered {} tools", toolRegistry.getToolNames().size());
    }
}
