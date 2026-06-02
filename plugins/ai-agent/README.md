# AI Agent 插件

## 简介

AI 编程助手插件，集成大语言模型能力，支持智能代码编写、多轮对话、代码回滚等功能，为开发者提供 AI 辅助编程体验。

## 功能特性

- **智能对话**：支持多轮对话，上下文连续，理解项目代码结构
- **代码生成**：根据自然语言描述生成代码片段
- **代码解释**：解释选中代码的逻辑和功能
- **代码回滚**：支持撤销 AI 生成的代码修改
- **对话历史**：保存和浏览历史对话记录
- **侧边栏面板**：在侧边栏中展示 AI 对话界面

## 技术实现

- 前端插件 + Java 后端 REST API
- 后端负责与大语言模型 API 通信，处理请求和响应
- 前端通过 `httpApi` 调用后端接口，展示对话界面
- 使用 Webview 面板渲染 AI 对话 UI
- 支持流式响应，实时显示 AI 生成内容

## 项目结构

```
ai-agent/
├── pom.xml
├── src/main/
│   ├── java/com/editor/extensions/ai/
│   │   ├── AiPluginEntry.java       # 插件入口
│   │   └── controller/              # REST API 控制器
│   └── resources/META-INF/
│       └── plugin.properties
└── web-src/
    ├── index.js                     # 前端入口
    ├── components/                  # Vue 组件
    ├── manifest.json
    ├── package.json
    └── vite.config.js
```

## 构建

```bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
```

构建产物：`target/ai-agent-plugin-1.0.0.jar`
