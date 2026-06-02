<template>
  <div class="ai-agent-panel">
    <!-- 会话列表侧边栏 - 只在展开时显示 -->
    <div v-if="!sidebarCollapsed" class="sessions-sidebar">
      <div class="sidebar-header">
        <span>历史会话</span>
      </div>
      <div class="sessions-list">
        <div
          v-for="session in sessions"
          :key="session.id"
          class="session-item"
          :class="{ active: session.id === currentSessionId }"
          @click="selectSession(session.id)"
        >
          <div class="session-title">{{ session.title || '新对话' }}</div>
          <div class="session-meta">
            <span class="session-count">{{ session.messageCount || 0 }} 条消息</span>
            <span class="session-time">{{ formatSessionTime(session.updatedAt) }}</span>
          </div>
          <button class="session-delete" @click.stop="deleteSession(session.id)" title="删除会话">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
        </div>
        <div v-if="sessions.length === 0" class="no-sessions">
          暂无历史会话
        </div>
      </div>
    </div>

    <!-- 主内容区域 -->
    <div class="main-content">
      <!-- 头部工具栏 -->
      <div class="panel-header">
        <div class="header-title">
          <button class="sidebar-toggle" @click="toggleSidebar" :title="sidebarCollapsed ? '展开历史' : '收起历史'">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path v-if="sidebarCollapsed" d="M9 18l6-6-6-6"/>
              <path v-else d="M6 9l6 6 6-6"/>
            </svg>
          </button>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/>
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
          </svg>
          <span>AI Agent</span>
        </div>
        <div class="header-actions">
          <button class="action-btn" @click="newSession" title="新建会话">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
          </button>
          <button class="action-btn" @click="clearSession" title="清空对话" :disabled="!hasMessages">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
          <button class="action-btn" @click="rollback" title="回滚上次修改" :disabled="!canRollback">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- 消息列表 -->
      <div class="messages-container" ref="messagesContainer">
        <!-- 加载历史会话中 -->
        <div v-if="isLoadingSession" class="session-loading">
          <div class="loading-spinner"></div>
          <span>加载历史对话...</span>
        </div>

        <template v-else>
          <div v-if="messages.length === 0" class="empty-state">
            <div class="empty-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
              </svg>
            </div>
            <p>开始与 AI Agent 对话</p>
            <p class="hint">输入问题或描述你想要完成的任务</p>
          </div>

          <div v-else class="messages-list">
            <ChatMessage
              v-for="message in messages"
              :key="message.id"
              :message="message"
              @retry="handleRetry"
            />
            <!-- Thinking 卡片 - 显示推理过程 -->
            <ChatMessage
              v-if="thinkingMessage"
              :key="thinkingMessage.id"
              :message="thinkingMessage"
            />
          </div>

          <!-- 加载指示器 -->
          <div v-if="isLoading" class="loading-indicator">
            <div class="loading-spinner"></div>
            <span v-if="toolExecuting">正在执行工具: {{ toolExecuting }}...</span>
            <span v-else-if="retryCount > 0">重试 {{ retryCount }}/10...</span>
            <span v-else>AI 正在思考...</span>
          </div>
        </template>
      </div>

      <!-- 错误提示 -->
      <div v-if="error" class="error-banner">
        <span>{{ error }}</span>
        <button @click="clearError">×</button>
      </div>

      <!-- 输入区域 -->
      <div class="input-container">
        <textarea
          ref="inputArea"
          v-model="inputText"
          @keydown.enter.exact.prevent="sendMessage"
          @keydown.enter.shift="inputText += '\n'"
          placeholder="输入消息... (Enter 发送, Shift+Enter 换行)"
          rows="3"
          :disabled="isLoading"
        ></textarea>
        <button
          class="send-btn"
          :class="{ 'stop-btn': isLoading }"
          @click="isLoading ? stopGeneration() : sendMessage()"
          :disabled="!isLoading && !canSend"
        >
          <svg v-if="isLoading" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="6" width="12" height="12" rx="2"/>
          </svg>
          <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
          </svg>
        </button>
      </div>

      <!-- 项目上下文提示 -->
      <div v-if="projectPath" class="context-bar">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/>
        </svg>
        <span>{{ projectPath }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import ChatMessage from './ChatMessage.vue';

export default {
  name: 'AgentPanel',

  components: {
    ChatMessage
  },

  data() {
    return {
      inputText: '',
      sidebarCollapsed: true  // 默认折叠
    };
  },

  computed: {
    // 安全获取 agent state
    agentState() {
      return this.$store.state.agent || {};
    },

    isLoading() {
      return this.agentState.isLoading || false;
    },

    error() {
      return this.agentState.error || null;
    },

    projectContext() {
      return this.agentState.projectContext || null;
    },

    editHistory() {
      return this.agentState.editHistory || [];
    },

    currentSessionId() {
      return this.agentState.currentSessionId || null;
    },

    sessions() {
      return this.agentState.sessions || [];
    },

    retryCount() {
      return this.agentState.retryCount || 0;
    },

    // 当前会话的消息列表
    messages() {
      const messagesMap = this.agentState.messages || {};
      const rawMessages = messagesMap[this.currentSessionId] || [];
      // 过滤掉空的 assistant 消息（content 为空）
      return rawMessages.filter(msg => {
        // 保留所有非 assistant 消息
        if (msg.role !== 'assistant') return true;
        // 保留有内容的 assistant 消息
        return msg.content && msg.content.trim().length > 0;
      });
    },

    // 是否有消息
    hasMessages() {
      return this.messages.length > 0;
    },

    // 是否可以发送
    canSend() {
      return this.inputText.trim() && !this.isLoading;
    },

    // 是否可以回滚
    canRollback() {
      return this.editHistory && this.editHistory.length > 0;
    },

    // 项目路径
    projectPath() {
      return this.projectContext?.projectPath;
    },

    // 工具执行状态
    toolExecuting() {
      return this.agentState.toolExecuting || null;
    },

    // 思考消息
    thinkingMessage() {
      return this.agentState.thinkingMessage || null;
    },

    // 加载历史会话中
    isLoadingSession() {
      return this.agentState.isLoadingSession || false;
    }
  },

  methods: {
    // 直接使用 dispatch 而不是 mapActions
    async createSession() {
      return this.$store.dispatch('agent/createSession');
    },

    async sendAgentMessage(content) {
      return this.$store.dispatch('agent/sendMessage', content);
    },

    async clearCurrentSession() {
      return this.$store.dispatch('agent/clearCurrentSession');
    },

    async rollbackLastEdit() {
      return this.$store.dispatch('agent/rollbackLastEdit');
    },

    async initialize() {
      return this.$store.dispatch('agent/initialize');
    },

    async selectSessionAction(sessionId) {
      return this.$store.dispatch('agent/selectSession', sessionId);
    },

    async deleteSessionAction(sessionId) {
      return this.$store.dispatch('agent/deleteSession', sessionId);
    },

    // 发送消息
    async sendMessage() {
      if (!this.canSend) return;

      const content = this.inputText.trim();
      this.inputText = '';

      await this.sendAgentMessage(content);

      // 滚动到底部
      this.$nextTick(() => {
        this.scrollToBottom();
      });
    },

    // 新建会话
    async newSession() {
      await this.createSession();
    },

    // 选择会话
    async selectSession(sessionId) {
      await this.selectSessionAction(sessionId);
    },

    // 删除会话
    async deleteSession(sessionId) {
      if (confirm('确定要删除这个会话吗？')) {
        await this.deleteSessionAction(sessionId);
      }
    },

    // 清空会话
    async clearSession() {
      if (confirm('确定要清空当前对话吗？')) {
        await this.clearCurrentSession();
      }
    },

    // 回滚
    async rollback() {
      if (confirm('确定要回滚上次修改吗？')) {
        await this.rollbackLastEdit();
      }
    },

    // 清除错误
    clearError() {
      this.$store.commit('agent/SET_ERROR', null);
    },

    // 切换侧边栏
    toggleSidebar() {
      this.sidebarCollapsed = !this.sidebarCollapsed;
    },

    // 格式化会话时间
    formatSessionTime(timestamp) {
      if (!timestamp) return '';
      const date = new Date(timestamp);
      const now = new Date();
      const diff = now - date;

      // 1小时内
      if (diff < 3600000) {
        const minutes = Math.floor(diff / 60000);
        return minutes <= 1 ? '刚刚' : `${minutes}分钟前`;
      }
      // 今天
      if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      }
      // 昨天
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      if (date.toDateString() === yesterday.toDateString()) {
        return '昨天';
      }
      // 一周内
      if (diff < 7 * 24 * 3600000) {
        const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        return days[date.getDay()];
      }
      // 更早
      return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
    },

    // 处理重试
    handleRetry(messageId) {
      this.$store.dispatch('agent/retryMessage', messageId);
    },

    // 停止生成
    stopGeneration() {
      this.$store.dispatch('agent/stopGeneration');
    },

    // 滚动到底部
    scrollToBottom() {
      const container = this.$refs.messagesContainer;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }
  },

  mounted() {
    // 初始化
    this.initialize();
  },

  watch: {
    messages: {
      handler() {
        this.$nextTick(() => {
          this.scrollToBottom();
        });
      },
      deep: true
    }
  }
};
</script>

<style scoped>
.ai-agent-panel {
  display: flex;
  height: 100%;
  background: var(--bg-primary, #1e1e1e);
  color: var(--text-primary, #d4d4d4);
}

/* 会话列表侧边栏 */
.sessions-sidebar {
  width: 200px;
  min-width: 200px;
  background: var(--bg-secondary, #252526);
  border-right: 1px solid var(--border-color, #333);
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border-color, #333);
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary, #9d9d9d);
}

.sessions-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.session-item {
  padding: 8px 24px 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  margin-bottom: 4px;
  position: relative;
  transition: background 0.15s ease;
}

.session-item:hover {
  background: var(--hover-bg, #3c3c3c);
}

.session-item.active {
  background: var(--active-bg, #37373d);
}

.session-title {
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 4px;
}

.session-meta {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-muted, #6d6d6d);
}

.session-delete {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  background: transparent;
  border: none;
  color: var(--text-muted, #6d6d6d);
  cursor: pointer;
  padding: 4px;
  opacity: 0;
  transition: opacity 0.15s ease;
}

.session-item:hover .session-delete {
  opacity: 1;
}

.session-delete:hover {
  color: var(--error-text, #f48771);
}

.no-sessions {
  text-align: center;
  color: var(--text-muted, #6d6d6d);
  font-size: 12px;
  padding: 20px 10px;
}

/* 主内容区域 */
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border-color, #333);
  background: var(--bg-secondary, #252526);
}

.header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.sidebar-toggle {
  background: transparent;
  border: none;
  color: var(--text-secondary, #9d9d9d);
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  margin-right: 4px;
}

.sidebar-toggle:hover {
  color: var(--text-primary, #d4d4d4);
  background: var(--hover-bg, #3c3c3c);
}

.header-actions {
  display: flex;
  gap: 4px;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: var(--text-secondary, #9d9d9d);
  cursor: pointer;
  border-radius: 4px;
}

.action-btn:hover:not(:disabled) {
  background: var(--hover-bg, #3c3c3c);
  color: var(--text-primary, #d4d4d4);
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  color: var(--text-secondary, #9d9d9d);
}

.empty-icon {
  margin-bottom: 16px;
  opacity: 0.5;
}

.hint {
  font-size: 12px;
  margin-top: 8px;
  opacity: 0.7;
}

.messages-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.session-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 16px;
  color: var(--text-secondary, #9d9d9d);
}

.session-loading .loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--border-color, #333);
  border-top-color: var(--accent-color, #007acc);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  color: var(--text-secondary, #9d9d9d);
}

.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--border-color, #333);
  border-top-color: var(--accent-color, #007acc);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: var(--error-bg, #5a1d1d);
  color: var(--error-text, #f48771);
  font-size: 12px;
}

.error-banner button {
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;
  font-size: 16px;
  padding: 0 4px;
}

.input-container {
  display: flex;
  gap: 10px;
  padding: 16px;
  background: var(--bg-primary, #1e1e1e);
}

.input-container textarea {
  flex: 1;
  background: var(--bg-tertiary, #2d2d2d);
  border: 1px solid var(--border-color, #404040);
  border-radius: 8px;
  padding: 10px 12px;
  color: var(--text-primary, #e0e0e0);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  resize: none;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.input-container textarea:focus {
  border-color: var(--accent-color, #007acc);
  box-shadow: 0 0 0 2px rgba(0, 122, 204, 0.2);
}

.input-container textarea::placeholder {
  color: var(--text-muted, #6b6b6b);
}

.send-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #007acc 0%, #005a9e 100%);
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  align-self: flex-end;
  transition: all 0.2s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.send-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #0098ff 0%, #007acc 100%);
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.send-btn.stop-btn {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
}

.send-btn.stop-btn:hover {
  background: linear-gradient(135deg, #f87171 0%, #ef4444 100%);
}

.context-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: var(--bg-tertiary, #2d2d2d);
  color: var(--text-muted, #6d6d6d);
  font-size: 11px;
  border-top: 1px solid var(--border-color, #333);
}
</style>
