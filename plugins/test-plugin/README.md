# Test Plugin 插件

## 简介

扩展 API 功能演示插件，展示编辑器插件系统支持的所有扩展点，包括命令、快捷键、视图、面板、状态栏、通知、输出通道、配置、Webview 等。用于开发参考和功能验证。

## 功能特性

### 命令（12 个）

| 命令 ID | 说明 |
|---------|------|
| `testPlugin.hello` | 显示欢迎通知 |
| `testPlugin.showInfo` | 显示信息通知 |
| `testPlugin.showWarning` | 显示警告通知 |
| `testPlugin.showError` | 显示错误通知 |
| `testPlugin.showProgress` | 显示进度通知 |
| `testPlugin.togglePanel` | 切换固定面板 |
| `testPlugin.openTempPanel` | 打开临时 Webview 面板 |
| `testPlugin.openMultiPanel` | 打开多实例面板 |
| `testPlugin.openNativePanel` | 打开原生 Vue 面板 |
| `testPlugin.updateStatus` | 更新状态栏文本 |
| `testPlugin.logToOutput` | 写入输出通道 |
| `testPlugin.getEditorInfo` | 获取当前编辑器信息 |

### 快捷键

| 快捷键 | 命令 | 优先级 |
|--------|------|--------|
| `Ctrl+Shift+T` | `testPlugin.togglePanel` | 200 |
| `Ctrl+Alt+H` | `testPlugin.hello` | 200 |

### 其他扩展点演示

- **侧边栏视图**：注册带图标的侧边栏面板
- **右键菜单**：注册编辑器上下文菜单项
- **状态栏**：创建可点击的状态栏项
- **输出通道**：创建命名输出通道并写入日志
- **Webview 面板**：通过 iframe 展示自定义 HTML 内容
- **原生 Vue 面板**：直接渲染 Vue 组件（无 iframe 开销）
- **配置监听**：监听配置变更并响应
- **全局状态**：持久化插件状态到 localStorage

## 项目结构

```
test-plugin/
├── pom.xml
├── src/main/resources/META-INF/
│   └── plugin.properties
└── web-src/
    ├── index.js                     # 入口：注册所有扩展点
    ├── TestPanel.vue                # 测试面板 Vue 组件
    ├── NativePanel.vue              # 原生 Vue 面板组件
    ├── manifest.json
    ├── package.json
    └── vite.config.js
```

## 构建

```bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
```

构建产物：`target/test-plugin-plugin-1.0.0.jar`
