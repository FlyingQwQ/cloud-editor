package com.editor.extensions.git;

import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;

/**
 * Git 扩展模块
 * 用于实现 Git 历史浏览和差异查看功能
 *
 * 模块结构：
 * - controller/   API 控制器
 * - service/       业务服务
 * - dto/           数据传输对象
 */
@Configuration
@ComponentScan(basePackages = "com.editor.extensions.git")
public class GitModule {
    // Git 扩展模块入口
    // Spring Boot 会自动扫描并注册所有组件
}