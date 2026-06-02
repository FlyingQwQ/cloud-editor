<template>
  <div class="native-panel">
    <div class="panel-header">
      <h3>🎨 原生 Vue 面板</h3>
      <p class="subtitle">不使用 Webview，直接渲染 Vue 组件</p>
    </div>

    <div class="panel-content">
      <div class="info-card">
        <h4>面板信息</h4>
        <div class="info-row">
          <span class="label">面板 ID:</span>
          <span class="value">{{ panelId }}</span>
        </div>
        <div class="info-row">
          <span class="label">渲染方式:</span>
          <span class="value highlight">原生 Vue 组件</span>
        </div>
        <div class="info-row">
          <span class="label">更新时间:</span>
          <span class="value">{{ currentTime }}</span>
        </div>
      </div>

      <div class="counter-section">
        <h4>计数器演示</h4>
        <div class="counter-display">
          <button class="counter-btn" @click="count--">-</button>
          <span class="counter-value">{{ count }}</span>
          <button class="counter-btn" @click="count++">+</button>
        </div>
        <button class="reset-btn" @click="count = 0">重置</button>
      </div>

      <div class="advantages-section">
        <h4>原生面板优势</h4>
        <ul class="advantages-list">
          <li>✅ 直接使用 Vue 响应式数据</li>
          <li>✅ 更好的性能（无 iframe 开销）</li>
          <li>✅ 可以直接访问父组件上下文</li>
          <li>✅ 支持所有 Vue 特性（指令、插槽等）</li>
          <li>✅ 样式自动继承主题变量</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'NativePanel',
  props: {
    panelId: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      count: 0,
      currentTime: new Date().toLocaleString()
    };
  },
  mounted() {
    this.timer = setInterval(() => {
      this.currentTime = new Date().toLocaleString();
    }, 1000);
  },
  beforeDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }
};
</script>

<style scoped>
.native-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
}

.panel-header {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-primary);
}

.panel-header h3 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.panel-header .subtitle {
  font-size: 11px;
  color: var(--text-secondary);
  margin: 0;
}

.panel-content {
  flex: 1;
  padding: 12px;
  overflow-y: auto;
}

.info-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 16px;
}

.info-card h4,
.counter-section h4,
.advantages-section h4 {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  font-size: 12px;
}

.info-row .label {
  color: var(--text-secondary);
}

.info-row .value {
  color: var(--text-primary);
  font-family: 'JetBrains Mono', monospace;
}

.info-row .value.highlight {
  color: var(--accent-primary);
}

.counter-section {
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 16px;
}

.counter-display {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin: 12px 0;
}

.counter-btn {
  width: 32px;
  height: 32px;
  border: 1px solid var(--border-primary);
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border-radius: 4px;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.counter-btn:hover {
  background: var(--bg-hover);
  border-color: var(--accent-primary);
}

.counter-value {
  font-size: 24px;
  font-weight: 600;
  color: var(--accent-primary);
  min-width: 48px;
  text-align: center;
}

.reset-btn {
  width: 100%;
  padding: 6px 12px;
  border: 1px solid var(--border-primary);
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.reset-btn:hover {
  background: var(--bg-hover);
}

.advantages-section {
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: 6px;
  padding: 12px;
}

.advantages-list {
  margin: 0;
  padding-left: 16px;
  font-size: 11px;
  color: var(--text-secondary);
}

.advantages-list li {
  margin: 4px 0;
  line-height: 1.5;
}
</style>
