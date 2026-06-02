# Git Diff 插件

## 简介

Git 差异查看器插件，支持浏览 Git 提交历史，并使用 Monaco Diff Editor 查看文件变更差异，帮助开发者追踪代码变更。

## 功能特性

- **提交历史浏览**：查看当前仓库的 Git 提交记录列表
- **差异查看**：使用 Monaco Diff Editor 并排展示文件的新旧版本
- **文件列表**：查看每次提交中变更的文件列表
- **侧边栏面板**：在侧边栏中展示 Git 历史界面

## 技术实现

- 前端插件 + Java 后端 REST API
- 后端通过 JGit 执行 Git 命令，获取提交历史和文件差异
- 前端通过 `httpApi` 调用后端接口，使用 Monaco Diff Editor 渲染差异
- 使用 Vue 组件构建历史列表和差异展示界面

## 项目结构

```
git-diff/
├── pom.xml
├── src/main/
│   ├── java/com/editor/extensions/git/
│   │   ├── GitPluginEntry.java      # 插件入口
│   │   ├── controller/              # REST API 控制器
│   │   └── service/                 # Git 操作服务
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

构建产物：`target/git-diff-plugin-1.0.0.jar`
