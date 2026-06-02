# Auto Rename Tag 插件

## 简介

在编辑 HTML/Vue 模板时，自动同步重命名匹配的开始标签和结束标签。修改开始标签名时，对应的结束标签会自动更新；反之亦然。

## 功能特性

- **自动同步**：修改开始标签时自动更新结束标签，修改结束标签时自动更新开始标签
- **多语言支持**：支持 HTML、Vue 模板中的标签
- **实时响应**：在输入过程中实时同步，无需额外操作
- **注册命令**：提供 `autoRenameTag.rename` 命令，可通过命令面板手动触发

## 注册命令

| 命令 ID | 说明 |
|---------|------|
| `autoRenameTag.rename` | 手动触发标签重命名 |

## 技术实现

- 纯前端插件，无 Java 后端代码
- 监听 Monaco Editor 的文档内容变更事件
- 通过正则匹配检测标签修改，定位对应的开始/结束标签
- 使用 Monaco Editor 的编辑操作 API 执行同步替换

## 项目结构

```
auto-rename-tag/
├── pom.xml
├── src/main/resources/META-INF/
│   └── plugin.properties
└── web-src/
    ├── index.js                     # 入口：标签监听 + 同步逻辑
    ├── manifest.json
    ├── package.json
    └── vite.config.js
```

## 构建

```bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
```

构建产物：`target/auto-rename-tag-plugin-1.0.0.jar`
