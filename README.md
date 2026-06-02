# Cloud Editor

<p align="center">
  <strong>一个运行在浏览器上的云端代码编辑器</strong>
</p>

<p align="center">
  <a href="#功能特性">功能特性</a> •
  <a href="#技术栈">技术栈</a> •
  <a href="#插件系统">插件系统</a> •
  <a href="#预览图">预览图</a> •
  <a href="#快速开始">快速开始</a> •
  <a href="#贡献指南">贡献指南</a>
</p>

---

## 📖 项目简介

Cloud Editor 是一个基于 Web 的云端代码编辑器，类似于 VS Code 的浏览器版本。它提供了完整的代码编辑体验，包括文件管理、代码高亮、终端集成、插件扩展等功能，让开发者可以在任何设备上通过浏览器进行代码开发和协作。

## ✨ 功能特性

### 🎨 编辑器核心

- **Monaco Editor 集成** - 使用 VS Code 同款编辑器引擎，支持语法高亮、智能补全、代码折叠
- **多标签页编辑** - 支持同时打开多个文件，标签页可拖拽排序
- **文件树管理** - 完整的文件浏览器，支持创建、删除、重命名、移动文件/文件夹
- **面包屑导航** - 显示当前文件路径，快速跳转到上级目录
- **命令面板** - 类似 VS Code 的 Command Palette，快速执行命令
- **快速打开** - 快捷键快速搜索并打开文件
- **跳转到行** - 快速跳转到指定行号

### 🔍 搜索功能

- **全局搜索** - 在整个项目中搜索文本
- **文件内搜索** - 单文件内的查找和替换
- **搜索结果高亮** - 搜索结果在编辑器中高亮显示

### 💻 终端集成

- **多终端实例** - 支持创建多个终端标签页
- **终端最大化** - 终端面板可最大化/还原
- **WebSocket 连接** - 实时终端交互，支持 xterm.js
- **终端搜索** - 终端内容搜索功能
- **Web Links** - 终端中的链接可点击打开

### 🎯 主题系统

- **内置多款主题** - One Dark Pro、Dracula、High Contrast 等
- **Monaco 主题同步** - 编辑器与 UI 主题统一
- **主题实时切换** - 无需刷新即可切换主题

### 🔐 权限管理

- **用户认证** - 基于 Sa-Token 的登录认证系统
- **角色管理** - 支持多角色、多权限的 RBAC 系统
- **权限管理** - 精细化的权限控制
- **我的权限** - 查看当前用户拥有的权限

### 🌐 国际化

- **多语言支持** - 支持中文、英文
- **动态切换** - 实时切换语言无需刷新

### 📦 文件操作

- **文件上传** - 支持拖拽上传和选择上传
- **文件下载** - 单文件或文件夹打包下载
- **进度显示** - 上传/下载进度实时显示
- **图片预览** - 支持图片文件预览

### 🔔 通知系统

- **消息通知** - 不同级别的通知提示
- **进度通知** - 后台任务进度显示
- **通知历史** - 可查看历史通知记录

### ⌨️ 快捷键系统

- **丰富快捷键** - 类似 VS Code 的快捷键绑定
- **快捷键自定义** - 可自定义快捷键映射
- **快捷键帮助** - 快捷键设置页面

---

## 🛠 技术栈

### 前端技术

| 技术 | 版本 | 说明 |
|------|------|------|
| Vue 2 | 2.7.16 | 核心框架 |
| Vuex | 3.6.2 | 状态管理 |
| Vue Router | 3.6.5 | 路由管理 |
| Monaco Editor | 0.34.1 | 代码编辑器引擎 |
| xterm.js | 5.5.0 | 终端模拟器 |
| Vite | 3.2.11 | 构建工具 |
| Axios | 1.15.2 | HTTP 客户端 |
| highlight.js | 11.11.1 | 代码高亮 |
| marked | 18.0.3 | Markdown 解析 |

### 后端技术

| 技术 | 版本 | 说明 |
|------|------|------|
| Spring Boot | 3.2.2 | 核心框架 |
| Java | 17 | 编程语言 |
| MyBatis-Plus | 3.5.5 | ORM 框架 |
| Sa-Token | 1.37.0 | 认证授权框架 |
| Hutool | 5.8.25 | Java 工具库 |
| WebSocket | - | 终端通信 |

---

## 🔌 插件系统

Cloud Editor 采用双层扩展架构，支持前端 JavaScript 扩展和后端 Java 插件。

### 架构设计

```
┌─────────────────────────────────────────────┐
│              前端扩展系统                      │
│  (JavaScript/Vue - 类似 VS Code API)         │
├─────────────────────────────────────────────┤
│              REST API 通信层                  │
├─────────────────────────────────────────────┤
│              后端插件系统                      │
│  (Java - 动态 JAR 加载 + Spring 扩展)         │
└─────────────────────────────────────────────┘
```

### 内置插件

| 插件 | 功能 |
|------|------|
| **Vue Completion** | Vue SFC 智能代码补全（模板 + 选项式 API + 组合式 API） |
| **Vue Highlight** | Vue 单文件组件语法高亮 |
| **Auto Rename Tag** | HTML/Vue 标签自动同步重命名 |
| **Markdown Preview** | Markdown 实时预览 |
| **Git Diff** | Git 差异对比视图 |
| **AI Agent** | AI 辅助编程助手 |

### 插件开发能力

前端扩展 API 包括：

- **api.commands** - 命令注册与执行
- **api.window** - 窗口、面板、通知管理
- **api.workspace** - 工作区、文件系统操作
- **api.editor** - 编辑器实例、文档、选区操作
- **api.languages** - 语言特性（补全、诊断、符号等）
- **api.menus** - 菜单项注册
- **api.views** - 侧边栏视图注册
- **api.panels** - 编辑器面板注册
- **api.keybindings** - 快捷键绑定
- **api.notifications** - 通知管理
- **api.themes** - 主题注册
- **api.terminal** - 终端操作
- **api.webviews** - Webview 面板

---

## 📸 预览图

### 编辑器主界面
![编辑器主界面](previewImage/cd7c657d85c25176f7fc370631241b4e.png)

### 文件树与代码编辑
![文件树与代码编辑](previewImage/410f4b9ec6aded1d92720579d38ff7a5.png)

### 终端集成
![终端集成](previewImage/bf3404b69fa0c58c8837bfd0c5881ae7.png)

### 多标签页编辑
![多标签页编辑](previewImage/10671847205ea40dd21c3193aedfc21a.png)

### 搜索面板
![搜索面板](previewImage/36c35556f22f5f9c9da17cc467e0ff8f.png)

### 主题切换
![主题切换](previewImage/60828558a9ae6437751d4565c620434a.png)

### 命令面板
![命令面板](previewImage/a49d9597970ebff9dd8ff211346e9e22.png)

### 插件管理
![插件管理](previewImage/0ae1ceca3b5113ec5d728d483784ad13.png)

### 设置页面
![设置页面](previewImage/61c77cb0e48ef963984dfa91adcba4de.png)

### Markdown 预览插件
![Markdown 预览插件](previewImage/fdccf28d19586aef0e08989145e7d303.png)

---

## 🚀 快速开始

### 环境要求

- Node.js 16+
- Java 17+
- Maven 3.6+

### 后端启动

```bash
cd code-editor-backend

# 构建项目
mvn clean install -DskipTests

# 启动基础服务
cd editor-base
mvn spring-boot:run
```

### 前端启动

```bash
cd code-editor-project

# 安装依赖
npm install

# 开发模式启动
npm run dev

# 生产构建
npm run build
```

### 插件构建

每个插件都需要单独构建：

```bash
# 前端构建
cd plugins/<plugin-name>/web-src
npm install
npm run build

# 后端构建
cd plugins/<plugin-name>
mvn package -DskipTests
```

---

## 📁 项目结构

```
cloud-editor/
├── code-editor-backend/          # 后端服务
│   ├── editor-auth/              # 认证模块
│   ├── editor-base/              # 基础服务模块
│   ├── editor-terminal/          # 终端服务模块
│   ├── editor-plugin/            # 插件管理模块
│   └── editor-plugin-parent/     # 插件父工程
│
├── code-editor-project/          # 前端项目
│   ├── src/
│   │   ├── components/           # Vue 组件
│   │   ├── extensions/           # 扩展系统核心
│   │   ├── services/             # 前端服务层
│   │   ├── store/                # Vuex 状态管理
│   │   ├── themes/               # 主题定义
│   │   ├── locales/              # 国际化文件
│   │   └── views/                # 页面组件
│   └── vite.config.js            # Vite 配置
│
├── plugins/                      # 插件目录
│   ├── ai-agent/                 # AI 助手插件
│   ├── auto-rename-tag/          # 标签重命名插件
│   ├── git-diff/                 # Git Diff 插件
│   ├── markdown-preview/         # Markdown 预览插件
│   ├── vue-completion/           # Vue 补全插件
│   └── vue-highlight/            # Vue 高亮插件
│
├── pluginDocs/                   # 插件开发文档
│
└── previewImage/                 # 预览截图
```

---

## 📚 插件开发文档

详细的插件开发文档请参阅 [pluginDocs](pluginDocs/) 目录：

- [概述与生命周期](pluginDocs/guide/overview.html)
- [项目结构](pluginDocs/guide/project-structure.html)
- [manifest.json 清单](pluginDocs/guide/manifest.html)
- [前端 API 参考](pluginDocs/api/commands.html)
- [后端开发指南](pluginDocs/backend/plugin-entry.html)
- [常见问题](pluginDocs/faq/common-issues.html)

---

## 🤝 贡献指南

欢迎参与 Cloud Editor 的开发！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

### 开发规范

- 遵循 Vue 2 官方风格指南
- Java 代码遵循阿里巴巴 Java 开发手册
- 提交信息使用约定式提交格式

---

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

---

## 🙏 致谢

感谢以下开源项目：

- [Monaco Editor](https://github.com/microsoft/monaco-editor) - 代码编辑器引擎
- [xterm.js](https://github.com/xtermjs/xterm.js) - 终端模拟器
- [Vue.js](https://github.com/vuejs/vue) - 渐进式 JavaScript 框架
- [Spring Boot](https://github.com/spring-projects/spring-boot) - Java Web 框架

---

<p align="center">
  Made with ❤️ by Cloud Editor Team
</p>