# Markdown Preview 插件

## 简介

为 Markdown 文件（`.md`）提供实时预览功能，支持语法高亮渲染，可在侧边面板中查看渲染后的 HTML 效果。

## 功能特性

- **实时预览**：在侧边面板中渲染 Markdown 内容为 HTML
- **语法高亮**：代码块支持语法高亮显示
- **同步滚动**：编辑器与预览面板同步滚动
- **快捷键**：`Ctrl+M` 快速切换预览面板

## 注册命令

| 命令 ID | 说明 |
|---------|------|
| `markdown.preview.open` | 打开 Markdown 预览 |
| `markdown.preview.toggle` | 切换 Markdown 预览 |

## 注册快捷键

| 快捷键 | 命令 | 优先级 |
|--------|------|--------|
| `Ctrl+M` | `markdown.preview.toggle` | 200 |

## 技术实现

- 纯前端插件，无 Java 后端代码
- 使用 `marked` 库解析 Markdown，`highlight.js` 实现代码块高亮
- 通过 `api.panels.registerPanel` 注册预览面板
- 监听文档变更事件，实时更新预览内容

## 项目结构

```
markdown-preview/
├── pom.xml
├── src/main/resources/META-INF/
│   └── plugin.properties
└── web-src/
    ├── index.js                     # 入口：命令注册、面板创建、预览逻辑
    ├── MarkdownPanel.vue            # 预览面板 Vue 组件
    ├── manifest.json
    ├── package.json
    └── vite.config.js
```

## 构建

```bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
```

构建产物：`target/markdown-preview-plugin-1.0.0.jar`
