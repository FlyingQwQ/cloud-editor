/**
 * Test Plugin - 前端入口
 * 使用 .vue 单文件组件，通过 Vite + @vitejs/plugin-vue2 编译
 * 参考 git-diff 和 ai-agent 插件的注册模式
 */

const readme = `# Test Plugin 插件

## 简介

扩展 API 功能演示插件，展示编辑器插件系统支持的所有扩展点，包括命令、快捷键、视图、面板、状态栏、通知、输出通道、配置、Webview 等。用于开发参考和功能验证。

## 功能特性

### 命令（12 个）

| 命令 ID | 说明 |
|---------|------|
| \`testPlugin.hello\` | 显示欢迎通知 |
| \`testPlugin.showInfo\` | 显示信息通知 |
| \`testPlugin.showWarning\` | 显示警告通知 |
| \`testPlugin.showError\` | 显示错误通知 |
| \`testPlugin.showProgress\` | 显示进度通知 |
| \`testPlugin.togglePanel\` | 切换固定面板 |
| \`testPlugin.openTempPanel\` | 打开临时 Webview 面板 |
| \`testPlugin.openMultiPanel\` | 打开多实例面板 |
| \`testPlugin.openNativePanel\` | 打开原生 Vue 面板 |
| \`testPlugin.updateStatus\` | 更新状态栏文本 |
| \`testPlugin.logToOutput\` | 写入输出通道 |
| \`testPlugin.getEditorInfo\` | 获取当前编辑器信息 |

### 快捷键

| 快捷键 | 命令 | 优先级 |
|--------|------|--------|
| \`Ctrl+Shift+T\` | \`testPlugin.togglePanel\` | 200 |
| \`Ctrl+Alt+H\` | \`testPlugin.hello\` | 200 |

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

\`\`\`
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
\`\`\`

## 构建

\`\`\`bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
\`\`\`

构建产物：\`target/test-plugin-plugin-1.0.0.jar\``;
import TestPanel from './TestPanel.vue';
import NativePanel from './NativePanel.vue';

// ==================== Webview HTML 生成器 ====================

function generateWebviewHTML(panelId, title) {
  return '<!DOCTYPE html>\
<html>\
<head>\
  <meta charset="UTF-8">\
  <style>\
    * { margin: 0; padding: 0; box-sizing: border-box; }\
    body {\
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\
      padding: 16px;\
      background: var(--bg-primary, #1e1e1e);\
      color: var(--text-primary, #cccccc);\
    }\
    h2 { font-size: 16px; margin-bottom: 12px; }\
    .info { background: var(--bg-secondary, #252526); padding: 12px; border-radius: 6px; margin-bottom: 12px; }\
    .info p { font-size: 13px; margin: 4px 0; }\
    .label { color: var(--text-secondary, #999); }\
    .value { color: var(--text-primary, #ccc); font-family: monospace; }\
    .btn {\
      padding: 6px 14px; border: 1px solid var(--border-primary, #444);\
      background: var(--bg-tertiary, #333); color: var(--text-primary, #ccc);\
      border-radius: 4px; cursor: pointer; font-size: 12px; margin: 4px;\
    }\
    .btn:hover { background: var(--bg-hover, #3a3a3a); }\
    .counter { font-size: 24px; font-weight: 600; color: var(--accent-primary, #007acc); text-align: center; margin: 12px 0; }\
    .counter-controls { text-align: center; margin: 8px 0; }\
    #log { background: var(--bg-tertiary, #1a1a1a); padding: 8px; border-radius: 4px; font-family: monospace; font-size: 12px; max-height: 200px; overflow-y: auto; }\
    #log div { padding: 2px 0; border-bottom: 1px solid var(--border-primary, #333); }\
  </style>\
</head>\
<body>\
  <h2>' + title + '</h2>\
  <div class="info">\
    <p><span class="label">面板 ID:</span> <span class="value">' + panelId + '</span></p>\
    <p><span class="label">渲染方式:</span> <span class="value">Webview (iframe)</span></p>\
    <p><span class="label">时间:</span> <span class="value" id="time"></span></p>\
  </div>\
  <div class="counter" id="count">0</div>\
  <div class="counter-controls">\
    <button class="btn" onclick="changeCount(-1)">-</button>\
    <button class="btn" onclick="changeCount(1)">+</button>\
    <button class="btn" onclick="count=0;document.getElementById(\'count\').textContent=0">重置</button>\
  </div>\
  <h3 style="font-size:13px;margin:12px 0 8px;">消息日志</h3>\
  <div id="log"></div>\
  <script>\
    var count = 0;\
    function changeCount(d) {\
      count += d;\
      document.getElementById(\'count\').textContent = count;\
      addLog(\'计数器 \' + (d > 0 ? \'+\' : \'\' ) + d);\
    }\
    function addLog(msg) {\
      var log = document.getElementById(\'log\');\
      var div = document.createElement(\'div\');\
      div.textContent = new Date().toLocaleTimeString() + \' - \' + msg;\
      log.insertBefore(div, log.firstChild);\
    }\
    setInterval(function() {\
      document.getElementById(\'time\').textContent = new Date().toLocaleString();\
    }, 1000);\
    addLog(\'面板已加载\');\
  </script>\
</body>\
</html>';
}

function generateMultiWebviewHTML(panelId, instanceId) {
  return '<!DOCTYPE html>\
<html>\
<head>\
  <meta charset="UTF-8">\
  <style>\
    * { margin: 0; padding: 0; box-sizing: border-box; }\
    body {\
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\
      padding: 16px;\
      background: var(--bg-primary, #1e1e1e);\
      color: var(--text-primary, #cccccc);\
    }\
    h2 { font-size: 16px; margin-bottom: 12px; }\
    .instance-badge {\
      display: inline-block; padding: 2px 8px; background: var(--accent-primary, #007acc);\
      color: #fff; border-radius: 3px; font-size: 11px; margin-bottom: 12px;\
    }\
    .info { background: var(--bg-secondary, #252526); padding: 12px; border-radius: 6px; }\
    .info p { font-size: 13px; margin: 4px 0; }\
    .label { color: var(--text-secondary, #999); }\
    .value { color: var(--text-primary, #ccc); font-family: monospace; }\
  </style>\
</head>\
<body>\
  <span class="instance-badge">实例 #' + instanceId + '</span>\
  <h2>多例面板</h2>\
  <div class="info">\
    <p><span class="label">面板 ID:</span> <span class="value">' + panelId + '</span></p>\
    <p><span class="label">实例 ID:</span> <span class="value">' + instanceId + '</span></p>\
    <p><span class="label">时间:</span> <span class="value" id="time"></span></p>\
  </div>\
  <script>\
    setInterval(function() {\
      document.getElementById(\'time\').textContent = new Date().toLocaleString();\
    }, 1000);\
  </script>\
</body>\
</html>';
}

// ==================== 插件状态 ====================

var PANEL_ID = 'testPlugin.panel';
var SIDEBAR_VIEW_ID = 'testPlugin.sidebar';
var TEMP_PANEL_ID = 'testPlugin.tempPanel';
var MULTI_PANEL_ID_PREFIX = 'testPlugin.multiPanel';
var NATIVE_PANEL_ID = 'testPlugin.nativePanel';

var ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

var multiPanelCounter = 0;
var statusBarItem = null;
var outputChannel = null;
var store = null;
var eventBus = null;
var apiRef = null;

// ==================== 插件激活 ====================

function activate(context, api) {
  console.log('[TestPlugin] 插件已激活');

  // 获取宿主依赖
  var sandbox = window.__pluginSandbox || {};
  store = sandbox.store;
  eventBus = sandbox.eventBus || (api ? api._eventBus : null);
  apiRef = api;

  // ==================== 注册组件 ====================

  // 先注册 Vue 组件到 ComponentRegistry，面板/视图可以通过字符串引用
  api.components.register('TestPanel', TestPanel);
  api.components.register('NativePanel', NativePanel);
  context.subscriptions.add(api.components.register('TestPluginPanel', TestPanel));

  // ==================== 侧边栏视图注册 ====================

  var viewDisposable = api.views.registerView({
    id: SIDEBAR_VIEW_ID,
    title: 'Test Plugin',
    icon: ICON_SVG,
    component: TestPanel,
    location: 'sidebar',
    order: 100
  });
  context.subscriptions.add(viewDisposable);

  // ==================== 面板注册 ====================

  // 常驻面板 (pinned) - 右侧面板
  var panelDisposable = api.panels.registerPanel({
    id: PANEL_ID,
    title: 'Test Plugin',
    location: 'right',
    icon: ICON_SVG,
    component: TestPanel,
    order: 1,
    pinned: true,
    visible: false
  });
  context.subscriptions.add(panelDisposable);

  // 一次性面板 - 使用 Webview HTML
  var tempPanelDisposable = api.panels.registerPanel({
    id: TEMP_PANEL_ID,
    title: '一次性面板 (Webview)',
    location: 'right',
    component: 'WebviewPanelContent',
    order: 2,
    pinned: false,
    visible: false
  });
  context.subscriptions.add(tempPanelDisposable);

  // 多例面板 - 不预注册，每次命令调用时动态创建新实例

  // 原生 Vue 面板
  var nativePanelDisposable = api.panels.registerPanel({
    id: NATIVE_PANEL_ID,
    title: '原生 Vue 面板',
    location: 'right',
    component: NativePanel,
    order: 4,
    pinned: false,
    visible: false
  });
  context.subscriptions.add(nativePanelDisposable);

  // ==================== 命令注册 ====================

  var commands = [
    api.commands.registerCommand('testPlugin.hello', function (name) {
      api.notifications.info('你好' + (name ? ', ' + name : '') + '！来自测试插件的问候');
    }, { title: '打招呼', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.showInfo', function () {
      api.notifications.info('这是一条信息通知');
    }, { title: '显示信息', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.showWarning', function () {
      api.notifications.warning('这是一条警告通知');
    }, { title: '显示警告', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.showError', function () {
      api.notifications.error('这是一条错误通知');
    }, { title: '显示错误', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.showProgress', function () {
      var notification = api.notifications.progress('处理中...');
      var total = 5;
      var current = 0;
      var interval = setInterval(function () {
        current++;
        notification.message = '步骤 ' + current + '/' + total;
        if (current >= total) {
          clearInterval(interval);
          notification.close();
          api.notifications.info('处理完成！');
        }
      }, 800);
    }, { title: '显示进度', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.togglePanel', function () {
      api.panels.togglePanel(PANEL_ID);
    }, { title: '切换右侧面板', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.openTempPanel', function () {
      api.panels.showPanel(TEMP_PANEL_ID);
    }, { title: '打开一次性面板', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.openMultiPanel', function () {
      multiPanelCounter++;
      var instanceId = MULTI_PANEL_ID_PREFIX + '.' + multiPanelCounter;
      var disposable = api.panels.registerPanel({
        id: instanceId,
        title: '多例面板 #' + multiPanelCounter,
        location: 'right',
        component: 'WebviewPanelContent',
        order: 3,
        pinned: false,
        visible: true
      });
      context.subscriptions.add(disposable);
      // Show the panel and trigger webview content update
      api.panels.showPanel(instanceId);
    }, { title: '打开多例面板', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.openNativePanel', function () {
      api.panels.showPanel(NATIVE_PANEL_ID);
    }, { title: '打开原生 Vue 面板', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.updateStatus', function () {
      var msgs = ['就绪', '工作中...', '空闲', '测试中'];
      var msg = msgs[Math.floor(Math.random() * msgs.length)];
      if (statusBarItem) {
        statusBarItem.text = msg;
      }
      api.notifications.info('状态栏已更新: ' + msg);
    }, { title: '更新状态栏', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.logToOutput', function () {
      if (outputChannel) {
        var now = new Date().toLocaleTimeString();
        outputChannel.appendLine('[' + now + '] 测试日志输出 - 随机数: ' + Math.floor(Math.random() * 1000));
        outputChannel.show();
        api.notifications.info('已输出到 "测试输出" 通道');
      }
    }, { title: '输出到日志通道', category: 'Test Plugin' }),

    api.commands.registerCommand('testPlugin.getEditorInfo', function () {
      var sandboxStore = window.__pluginSandbox ? window.__pluginSandbox.store : null;
      if (sandboxStore) {
        var activePath = sandboxStore.getters.activeTabPath || '无';
        var content = sandboxStore.getters.activeFileContent || '';
        api.notifications.info('当前文件: ' + activePath + '\n内容长度: ' + content.length);
      } else {
        api.notifications.warning('无法获取编辑器信息');
      }
    }, { title: '获取编辑器信息', category: 'Test Plugin' })
  ];

  commands.forEach(function (cmd) {
    context.subscriptions.add(cmd);
  });

  // ==================== 快捷键注册 ====================

  var keybinding1 = api.keybindings.registerKeybinding({
    key: 'Ctrl+Shift+T',
    command: 'testPlugin.togglePanel',
    weight: 200,
    extensionId: 'plugin.test-plugin'
  });
  context.subscriptions.add(keybinding1);

  var keybinding2 = api.keybindings.registerKeybinding({
    key: 'Ctrl+Alt+H',
    command: 'testPlugin.hello',
    weight: 200,
    extensionId: 'plugin.test-plugin'
  });
  context.subscriptions.add(keybinding2);

  // ==================== 事件监听 ====================

  statusBarItem = api.window.createStatusBarItem('testPlugin.status', 'right', 100);
  statusBarItem.text = 'Test Plugin';
  statusBarItem.tooltip = 'Test Plugin 状态项 - 点击执行命令';
  statusBarItem.command = 'testPlugin.updateStatus';
  statusBarItem.show();

  // ==================== 输出通道 ====================

  outputChannel = api.window.createOutputChannel('Test Plugin');
  outputChannel.appendLine('[TestPlugin] 插件已激活');

  // ==================== 事件监听 ====================

  // 文档变化事件
  context.subscriptions.add(
    api.workspace.onDidChangeTextDocument(function (e) {
      var path = e && e.document ? e.document.path : 'unknown';
      if (outputChannel) {
        outputChannel.appendLine('[文档变化] ' + path);
      }
    })
  );

  // 配置变化事件
  context.subscriptions.add(
    api.workspace.onDidChangeConfiguration(function (e) {
      if (e && e.affectsConfiguration && e.affectsConfiguration('testPlugin')) {
        var config = api.workspace.getConfiguration('testPlugin');
        if (outputChannel) {
          outputChannel.appendLine('[配置变化] enableFeature = ' + config.get('enableFeature'));
        }
      }
    })
  );

  // ==================== 保存状态 ====================

  context.globalState.update('activated', true);
  context.globalState.update('activatedAt', new Date().toISOString());

  // ==================== Webview 面板内容更新 ====================

  if (eventBus) {
    // 面板显示时更新 Webview 内容
    var panelShowHandler = function (data) {
      if (data.id === TEMP_PANEL_ID) {
        eventBus.$emit('webview-html-update', {
          id: TEMP_PANEL_ID,
          html: generateWebviewHTML(TEMP_PANEL_ID, '一次性面板')
        });
      } else if (data.id.startsWith(MULTI_PANEL_ID_PREFIX + '.')) {
        var instanceNum = parseInt(data.id.split('.').pop(), 10);
        eventBus.$emit('webview-html-update', {
          id: data.id,
          html: generateMultiWebviewHTML(data.id, instanceNum)
        });
      }
    };
    eventBus.$on('webview-panel-show', panelShowHandler);
    context.subscriptions.add({ dispose: function () { eventBus.$off('webview-panel-show', panelShowHandler); } });

    // 面板准备好时更新内容
    var panelReadyHandler = function (data) {
      if (data.id === TEMP_PANEL_ID) {
        eventBus.$emit('webview-html-update', {
          id: TEMP_PANEL_ID,
          html: generateWebviewHTML(TEMP_PANEL_ID, '一次性面板')
        });
      } else if (data.id.startsWith(MULTI_PANEL_ID_PREFIX + '.')) {
        var instanceNum = parseInt(data.id.split('.').pop(), 10);
        eventBus.$emit('webview-html-update', {
          id: data.id,
          html: generateMultiWebviewHTML(data.id, instanceNum)
        });
      }
    };
    eventBus.$on('webview-panel-ready', panelReadyHandler);
    context.subscriptions.add({ dispose: function () { eventBus.$off('webview-panel-ready', panelReadyHandler); } });
  }

  return {
    deactivate: function () {
      console.log('[TestPlugin] deactivated');
      statusBarItem = null;
      outputChannel = null;
      store = null;
      eventBus = null;
      apiRef = null;
    }
  };
}

// 关键：必须使用 __pluginExports（驼峰命名），不是 __plugin_exports
window.__pluginExports = {
  activate: activate,
  deactivate: null,  // deactivate 从 activate() 返回值获取
  readme: readme,
  contributes: {
    commands: [
      { "command": "testPlugin.hello", "title": "打招呼", "category": "Test Plugin" },
      { "command": "testPlugin.showInfo", "title": "显示信息", "category": "Test Plugin" },
      { "command": "testPlugin.showWarning", "title": "显示警告", "category": "Test Plugin" },
      { "command": "testPlugin.showError", "title": "显示错误", "category": "Test Plugin" },
      { "command": "testPlugin.showProgress", "title": "显示进度", "category": "Test Plugin" },
      { "command": "testPlugin.togglePanel", "title": "切换右侧面板", "category": "Test Plugin" },
      { "command": "testPlugin.openTempPanel", "title": "打开一次性面板", "category": "Test Plugin" },
      { "command": "testPlugin.openMultiPanel", "title": "打开多例面板", "category": "Test Plugin" },
      { "command": "testPlugin.openNativePanel", "title": "打开原生 Vue 面板", "category": "Test Plugin" },
      { "command": "testPlugin.updateStatus", "title": "更新状态栏", "category": "Test Plugin" },
      { "command": "testPlugin.logToOutput", "title": "输出到日志通道", "category": "Test Plugin" },
      { "command": "testPlugin.getEditorInfo", "title": "获取编辑器信息", "category": "Test Plugin" }
    ],
    keybindings: [
      { "key": "ctrl+shift+t", "command": "testPlugin.togglePanel", "weight": 200 },
      { "key": "ctrl+alt+h", "command": "testPlugin.hello", "weight": 200 }
    ],
    menus: {
      "editor/context": [
        { "command": "testPlugin.getEditorInfo", "label": "获取编辑器信息", "group": "testPlugin", "order": 1 },
        { "command": "testPlugin.showInfo", "label": "显示测试通知", "group": "testPlugin", "order": 2 }
      ]
    }
  }
};