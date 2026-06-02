package com.editor.extensions.agent;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;

/**
 * Agent 扩展模块
 * 用于实现 AI Agent 相关功能
 *
 * 模块结构：
 * - controller/   API 控制器
 * - service/      业务服务
 * - dto/          数据传输对象
 * - entity/       实体类
 * - mapper/       数据访问层
 * - tools/        Agent 可调用的工具
 * - config/       配置类
 */
@Configuration
@ComponentScan(basePackages = "com.editor.extensions.agent")
@MapperScan("com.editor.extensions.agent.mapper")
public class AgentModule {
    // Agent 扩展模块入口
    // Spring Boot 会自动扫描并注册所有组件
}
