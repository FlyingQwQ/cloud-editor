<template>
  <div class="test-panel">
    <div class="panel-header">
      <h2>🧪 Test Plugin</h2>
      <p class="subtitle">扩展 API 特性演示</p>
    </div>

    <div class="panel-content">
      <!-- 命令测试 -->
      <div class="section">
        <h3>命令测试</h3>
        <div class="button-group">
          <button @click="executeCommand('testPlugin.hello', 'Vue')">打招呼</button>
          <button @click="executeCommand('testPlugin.showInfo')">信息通知</button>
          <button @click="executeCommand('testPlugin.showWarning')">警告通知</button>
          <button @click="executeCommand('testPlugin.showError')">错误通知</button>
        </div>
      </div>

      <!-- 进度测试 -->
      <div class="section">
        <h3>进度测试</h3>
        <button @click="executeCommand('testPlugin.showProgress')">显示进度</button>
      </div>

      <!-- 面板测试 -->
      <div class="section">
        <h3>面板测试</h3>
        <div class="button-group">
          <button @click="executeCommand('testPlugin.togglePanel')">切换常驻面板 (Webview)</button>
          <button @click="executeCommand('testPlugin.openTempPanel')">打开一次性面板 (Webview)</button>
          <button @click="executeCommand('testPlugin.openMultiPanel')">打开多例面板 (Webview)</button>
          <button @click="executeCommand('testPlugin.openNativePanel')">打开原生 Vue 面板</button>
        </div>
      </div>

      <!-- 状态栏测试 -->
      <div class="section">
        <h3>状态栏测试</h3>
        <button @click="executeCommand('testPlugin.updateStatus')">更新状态栏</button>
      </div>

      <!-- 输出通道测试 -->
      <div class="section">
        <h3>输出通道</h3>
        <button @click="executeCommand('testPlugin.logToOutput')">输出日志</button>
      </div>

      <!-- 编辑器信息 -->
      <div class="section">
        <h3>编辑器信息</h3>
        <button @click="executeCommand('testPlugin.getEditorInfo')">获取信息</button>
      </div>

      <!-- 已注册特性列表 -->
      <div class="section">
        <h3>已注册特性</h3>
        <ul class="feature-list">
          <li>✅ Commands（命令）- 9 个命令</li>
          <li>✅ Keybindings（快捷键）- 2 个</li>
          <li>✅ Menus（菜单）- 2 个右键菜单项</li>
          <li>✅ Views（侧边栏视图）- 1 个</li>
          <li>✅ Panels（右侧面板）- 1 个</li>
          <li>✅ Status Bar（状态栏）- 1 个</li>
          <li>✅ Output Channel（输出通道）- 1 个</li>
          <li>✅ Notifications（通知）- info/warning/error/progress</li>
          <li>✅ Configuration（配置）- 2 个配置项</li>
          <li>✅ Event Listeners（事件监听）- 文档变化/选择变化/配置变化</li>
        </ul>
      </div>

      <!-- 快捷键列表 -->
      <div class="section">
        <h3>快捷键</h3>
        <ul class="keybinding-list">
          <li><kbd>Ctrl+Shift+T</kbd> 切换右侧面板</li>
          <li><kbd>Ctrl+Alt+H</kbd> 打招呼</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'TestPanel',
  methods: {
    executeCommand(command, ...args) {
      const sandbox = window.__pluginSandbox;
      if (sandbox && sandbox.api) {
        sandbox.api.commands.executeCommand(command, ...args);
      } else if (this.$eventBus) {
        this.$eventBus.$emit('execute-command', command);
      }
    }
  }
};
</script>

<style scoped>
.test-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
}

.panel-header {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-primary);
}

.panel-header h2 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.panel-header .subtitle {
  font-size: 12px;
  color: var(--text-secondary);
  margin: 0;
}

.panel-content {
  flex: 1;
  padding: 12px;
  overflow-y: auto;
}

.section {
  margin-bottom: 16px;
}

.section h3 {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.button-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

button {
  padding: 6px 12px;
  font-size: 12px;
  border: 1px solid var(--border-primary);
  background: var(--bg-secondary);
  color: var(--text-primary);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
}

button:hover {
  background: var(--bg-hover);
  border-color: var(--accent-primary);
}

button:active {
  background: var(--bg-active);
}

.feature-list,
.keybinding-list {
  margin: 0;
  padding-left: 16px;
  font-size: 12px;
  color: var(--text-secondary);
}

.feature-list li,
.keybinding-list li {
  margin: 4px 0;
  line-height: 1.5;
}

kbd {
  display: inline-block;
  padding: 2px 6px;
  font-size: 11px;
  font-family: 'JetBrains Mono', monospace;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 3px;
  color: var(--text-primary);
}
</style>
