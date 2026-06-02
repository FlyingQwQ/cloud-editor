# Vue Highlight 插件

## 简介

为 Vue 单文件组件（`.vue`）提供 Monarch 语法高亮支持。基于 Monaco Editor 的 Monarch 词法分析器，实现对 `<template>`、`<script>`、`<style>` 三大 SFC 块的精准分词和嵌入语言高亮。

## 功能特性

- **SFC 块识别**：自动识别 `<template>`、`<script>`、`<style>` 标签及其 `lang` 属性
- **嵌入语言高亮**：
  - `<template>` 区域 → HTML 语法高亮
  - `<script>` 区域 → JavaScript 语法高亮
  - `<style>` 区域 → CSS 语法高亮
- **语言配置**：自动闭合括号、引号配对、注释支持
- **模型自动切换**：监听编辑器就绪事件，将已打开的 `.vue` 文件自动切换到 `vue` 语言模式

## 技术实现

- 纯前端插件，无 Java 后端代码（使用 `EmptyPluginEntry`）
- 通过 Monaco Editor 的 `setMonarchTokensProvider` 注册自定义词法分析器
- 通过 `setLanguageConfiguration` 设置语言配置（括号配对、自动闭合等）
- 使用 IIFE 打包模式，通过 `window.__pluginExports` 导出 `activate`/`deactivate`

## 项目结构

```
vue-highlight/
├── pom.xml                          # Maven 构建配置
├── src/main/resources/META-INF/
│   └── plugin.properties            # 插件元数据
└── web-src/
    ├── index.js                     # 入口：Monarch 词法定义 + 注册逻辑
    ├── manifest.json                # 插件清单
    ├── package.json                 # npm 构建配置
    └── vite.config.js               # Vite 打包配置
```

## 构建

```bash
# 前端构建
cd web-src && npm install && npm run build

# Maven 打包（含前端构建）
cd .. && mvn package -DskipTests
```

构建产物：`target/vue-highlight-plugin-1.0.0.jar`

## 激活方式

启动时自动激活（`activationEvents: ["*"]`）
