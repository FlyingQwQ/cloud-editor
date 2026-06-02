<template>
  <div
    class="terminal-panel"
    :class="{ 'terminal-fullscreen': isMaximized }"
    :style="isMaximized ? {} : { height: panelHeight + 'px' }"
    ref="panel"
  >
    <!-- 拖动调整高度的把手 -->
    <div
      v-if="!isMaximized"
      class="resize-handle-top"
      @mousedown="startResize"
    ></div>

    <!-- 终端标签栏 -->
    <div class="terminal-tabs">
      <div class="tab-list">
        <div
          v-for="term in terminals"
          :key="term.id"
          class="tab-item"
          :class="{ active: activeTerminalId === term.id }"
          @click="switchTerminal(term.id)"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="4 17 10 11 4 5"/>
            <line x1="12" y1="19" x2="20" y2="19"/>
          </svg>
          <span>{{ term.name }}</span>
          <button class="tab-close" @click.stop="closeTerminal(term.id)" :title="$t('common.close')">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="tab-actions">
        <button class="action-btn" @click="createTerminal" :title="$t('terminal.newTerminal') + ' (Ctrl+Shift+`)'">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </button>
        <button class="action-btn" @click="toggleMaximize" :title="isMaximized ? $t('terminal.restore') : $t('terminal.maximize')">
          <svg v-if="isMaximized" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
          </svg>
          <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
          </svg>
        </button>
        <button class="action-btn close-btn" @click="handleHide" :title="$t('terminal.hide') + ' (Ctrl+`)'">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- 终端内容区域 -->
    <div class="terminal-content" ref="terminalContainer">
      <div
        v-for="term in terminals"
        :key="term.uid"
        class="terminal-instance"
        :class="{ active: activeTerminalId === term.id }"
        :ref="el => setTerminalRef(term.uid, el)"
      ></div>

      <!-- 空状态 -->
      <div v-if="terminals.length === 0" class="terminal-empty">
        <p>{{ $t('terminal.noTerminal') }}</p>
        <button class="create-btn" @click="createTerminal">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <span>{{ $t('terminal.newTerminal') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { SearchAddon } from '@xterm/addon-search';
import '@xterm/xterm/css/xterm.css';
import TerminalService from '../services/terminalService';
import { getTerminalThemeFromMonaco } from '../themes/themeService';
import fsService from '../services/fsService';
import { terminalBridge } from '../services/terminalBridge';

export default {
  name: 'TerminalPanel',

  props: {
    cwd: {
      type: String,
      default: null
    },
    theme: {
      type: String,
      default: 'oneDark'
    }
  },

  data() {
    return {
      terminals: [],
      activeTerminalId: null,
      terminalRefs: {},
      terminalInstances: {},
      terminalServices: {},
      panelHeight: 200,
      isMaximized: false,
      defaultHeight: 200,
      isResizing: false,
      startY: 0,
      startHeight: 0
    };
  },

  computed: {
    currentTheme() {
      return this.theme || 'oneDark';
    }
  },

  watch: {
    currentTheme(newTheme) {
      // 主题变化时更新所有终端的主题
      Object.values(this.terminalInstances).forEach(instance => {
        if (instance.terminal) {
          instance.terminal.options.theme = this.getTerminalTheme(newTheme);
        }
      });
    }
  },

  mounted() {
    terminalBridge.setPanel(this);
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('mousemove', this.handleDragResize);
    document.addEventListener('mouseup', this.stopResize);

    // 从后端恢复终端会话
    this.restoreSessions();
  },

  beforeDestroy() {
    terminalBridge.clearPanel();
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('mousemove', this.handleDragResize);
    document.removeEventListener('mouseup', this.stopResize);
    // 组件销毁时通知后端保存历史
    for (const term of this.terminals) {
      const service = this.terminalServices[term.id];
      if (service && service.isConnected()) {
        service.hide();
      }
    }
  },

  methods: {
    setTerminalRef(id, el) {
      if (el) {
        this.terminalRefs[id] = el;
      }
    },

    startResize(e) {
      this.isResizing = true;
      this.startY = e.clientY;
      this.startHeight = this.panelHeight;
      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
    },

    handleDragResize(e) {
      if (!this.isResizing) return;

      const deltaY = this.startY - e.clientY;
      const newHeight = Math.max(100, Math.min(500, this.startHeight + deltaY));

      if (this.isMaximized && newHeight !== this.startHeight) {
        this.isMaximized = false;
      }

      this.panelHeight = newHeight;
      this.fitAllTerminals();
    },

    stopResize() {
      if (this.isResizing) {
        this.isResizing = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        this.defaultHeight = this.panelHeight;
      }
    },

    async restoreSessions() {
      // 从后端获取会话列表
      try {
        const response = await fsService.getTerminalSessions();
        const sessions = response.data || [];
        console.log('Backend sessions:', sessions);

        if (sessions.length === 0) return;

        // 创建终端 UI（不立即连接）
        for (const session of sessions) {
          // 检查是否已经存在该终端（避免重复添加）
          if (this.terminals.some(t => t.id === session.id)) {
            console.log('Terminal already exists, skipping:', session.id);
            continue;
          }

          const term = {
            id: session.id,
            uid: session.id,  // 恢复的会话使用 sessionId 作为 uid
            name: session.name || `Terminal ${session.id.substring(0, 8)}`,
            cwd: session.cwd || ''
          };

          this.terminals.push(term);
        }

        // 等待 DOM 渲染
        await this.$nextTick();

        // 设置第一个为活动终端（如果当前没有活动终端）
        if (this.terminals.length > 0 && !this.activeTerminalId) {
          this.activeTerminalId = this.terminals[0].id;
          console.log('Restored terminal sessions:', this.terminals.length);
        }
      } catch (error) {
        console.error('Failed to restore sessions:', error);
      }
    },

    async createTerminal() {
      const tempId = `temp-${Date.now()}`;
      const uid = tempId;  // 稳定的唯一标识，不会改变
      const term = {
        id: tempId,
        uid: uid,  // 用于 Vue key，保持稳定
        name: 'Terminal',  // 临时名称，等待后端分配
        cwd: this.cwd || ''
      };

      this.terminals.push(term);
      this.activeTerminalId = tempId;

      // Emit terminal open event for extension system
      if (this.$eventBus) {
        this.$eventBus.$emit('terminal-open', {
          terminal: {
            id: tempId,
            name: term.name,
            cwd: term.cwd
          }
        });
      }

      // 等待 DOM 渲染完成
      await this.$nextTick();

      // 等待 ref 设置完成
      await new Promise(resolve => setTimeout(resolve, 50));

      // 检查 container 是否存在
      if (!this.terminalRefs[tempId]) {
        console.warn('Terminal container not ready, retrying...');
        await this.$nextTick();
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      await this.initTerminalConnection(term);
    },

    async initTerminalConnection(term) {
      const container = this.terminalRefs[term.uid];
      console.log('initTerminalConnection called for:', term.id, 'uid:', term.uid, 'container:', container ? 'found' : 'not found');

      if (!container) {
        console.error('Container not found for terminal:', term.id);
        console.log('Available refs:', Object.keys(this.terminalRefs));
        return;
      }

      // 创建 xterm 实例
      const terminal = new Terminal({
        fontFamily: "'JetBrains Mono', 'Consolas', 'Courier New', monospace",
        fontSize: 13,
        lineHeight: 1.2,
        theme: this.getTerminalTheme(this.currentTheme),
        cursorBlink: true,
        cursorStyle: 'block',
        scrollback: 10000,
        allowTransparency: false,
        convertEol: true
      });

      // 添加插件
      const fitAddon = new FitAddon();
      const searchAddon = new SearchAddon();
      const webLinksAddon = new WebLinksAddon();

      terminal.loadAddon(fitAddon);
      terminal.loadAddon(searchAddon);
      terminal.loadAddon(webLinksAddon);

      // 打开终端
      terminal.open(container);

      // 保存实例 - 使用 uid 作为 key
      const instance = { terminal, fitAddon, searchAddon, inputCallback: null, uid: term.uid };
      this.terminalInstances[term.uid] = instance;

      // 创建 WebSocket 连接
      const service = new TerminalService();
      service.uid = term.uid;  // 保存 uid 用于调试
      this.terminalServices[term.uid] = service;

      service.onOutput = (data) => {
        console.log('onOutput called, data length:', data?.length || 0);
        terminal.write(data);
        this._notifyBridgeOutput(term.uid, data);
      };

      service.onReady = (sessionId, cwd, history, name) => {
        console.log('onReady called with sessionId:', sessionId, 'name:', name, 'uid:', term.uid);

        // 更新终端 ID 为后端返回的真实 ID
        const oldId = term.id;
        if (oldId !== sessionId && oldId.startsWith('temp-')) {
          console.log('Updating terminal ID from', oldId, 'to', sessionId);

          // 更新 terminals 列表中的 ID 和名称
          const termIndex = this.terminals.findIndex(t => t.uid === term.uid);
          if (termIndex >= 0) {
            this.terminals[termIndex].id = sessionId;
            if (name) {
              this.terminals[termIndex].name = name;
            }
          }

          // 更新 activeTerminalId
          if (this.activeTerminalId === oldId) {
            this.activeTerminalId = sessionId;
          }

          // terminalInstances, terminalServices, terminalRefs 都使用 uid 作为 key，不需要更新

          console.log('ID update complete. terminalInstances keys:', Object.keys(this.terminalInstances));
        } else if (name) {
          // 恢复会话时更新名称
          const termIndex = this.terminals.findIndex(t => t.uid === term.uid);
          if (termIndex >= 0) {
            this.terminals[termIndex].name = name;
          }
        }

        // 如果有历史输出，先写入
        if (history) {
          terminal.write('\x1b[33m[Session restored]\x1b[0m\r\n');
          terminal.write(history);
        }
      };

      service.onClose = () => {
        terminal.write('\r\n\x1b[33m[Connection closed]\x1b[0m\r\n');
      };

      service.onError = (message) => {
        terminal.write(`\r\n\x1b[31m${message}\x1b[0m\r\n`);
        // 显示通知
        if (this.$eventBus) {
          this.$eventBus.$emit('show-notification', {
            type: 'error',
            message: message
          });
        }
      };

      // 处理用户输入
      instance.inputCallback = (data) => {
        // 使用 uid 查找 service
        const currentService = this.terminalServices[term.uid];
        if (currentService && currentService.isConnected()) {
          currentService.input(data);
        } else {
          console.warn('Terminal service not connected for input, uid:', term.uid);
        }
      };
      terminal.onData(instance.inputCallback);

      // 处理终端大小变化
      terminal.onResize(({ cols, rows }) => {
        if (service.isConnected()) {
          service.resize(cols, rows);
        }
      });

      // 连接并初始化
      try {
        await service.connect(term.cwd);
        fitAddon.fit();
        service.resize(terminal.cols, terminal.rows);
        terminal.focus();
      } catch (error) {
        console.error('Failed to connect terminal:', error);
        terminal.write('\r\n\x1b[31mFailed to connect to terminal server\x1b[0m\r\n');
        terminal.write('\r\n\x1b[33mPlease ensure the backend is running on localhost:8080\x1b[0m\r\n');
      }
    },

    async restoreTerminalConnection(term) {
      const container = this.terminalRefs[term.uid];
      if (!container) return;

      // 创建 xterm 实例
      const terminal = new Terminal({
        fontFamily: "'JetBrains Mono', 'Consolas', 'Courier New', monospace",
        fontSize: 13,
        lineHeight: 1.2,
        theme: this.getTerminalTheme(this.currentTheme),
        cursorBlink: true,
        cursorStyle: 'block',
        scrollback: 10000,
        allowTransparency: false,
        convertEol: true
      });

      // 添加插件
      const fitAddon = new FitAddon();
      const searchAddon = new SearchAddon();
      const webLinksAddon = new WebLinksAddon();

      terminal.loadAddon(fitAddon);
      terminal.loadAddon(searchAddon);
      terminal.loadAddon(webLinksAddon);

      // 打开终端
      terminal.open(container);

      // 保存实例 - 使用 uid
      const instance = { terminal, fitAddon, searchAddon, inputCallback: null, uid: term.uid };
      this.terminalInstances[term.uid] = instance;

      // 恢复会话
      const service = new TerminalService();
      service.uid = term.uid;
      this.terminalServices[term.uid] = service;

      service.onOutput = (data) => {
        terminal.write(data);
        this._notifyBridgeOutput(term.uid, data);
      };

      service.onReady = (sessionId, cwd, history, name) => {
        console.log('restoreTerminalConnection onReady:', sessionId, 'name:', name);
        // 更新名称
        if (name) {
          const termIndex = this.terminals.findIndex(t => t.uid === term.uid);
          if (termIndex >= 0) {
            this.terminals[termIndex].name = name;
          }
        }
        // 写入历史输出
        if (history) {
          terminal.write('\x1b[33m[Session restored]\x1b[0m\r\n');
          terminal.write(history);
        }
      };

      service.onError = (message) => {
        terminal.write(`\r\n\x1b[31m${message}\x1b[0m\r\n`);
        if (this.$eventBus) {
          this.$eventBus.$emit('show-notification', {
            type: 'error',
            message: message
          });
        }
      };

      // 处理用户输入
      instance.inputCallback = (data) => {
        const currentService = this.terminalServices[term.uid];
        if (currentService && currentService.isConnected()) {
          currentService.input(data);
        } else {
          console.warn('Terminal service not connected for input (restore), uid:', term.uid);
        }
      };
      terminal.onData(instance.inputCallback);

      // 处理终端大小变化
      terminal.onResize(({ cols, rows }) => {
        if (service.isConnected()) {
          service.resize(cols, rows);
        }
      });

      try {
        await service.restore(term.id, term.cwd);
        fitAddon.fit();
        service.resize(terminal.cols, terminal.rows);
        terminal.focus();
      } catch (error) {
        console.warn('Failed to restore session, creating new one:', error);
        terminal.write('\x1b[33m[Creating new session]\x1b[0m\r\n');
        await service.connect(term.cwd);
        fitAddon.fit();
      }
    },

    // 重新连接已存在的终端（隐藏后再显示）
    async reconnectTerminal(term) {
      const instance = this.terminalInstances[term.uid];
      if (!instance) {
        console.warn('reconnectTerminal: instance not found for', term.uid);
        return;
      }

      console.log('Reconnecting terminal:', term.uid);

      // 清理旧的连接
      const oldService = this.terminalServices[term.uid];
      if (oldService) {
        oldService.disconnect();
      }

      const service = new TerminalService();
      service.uid = term.uid;
      this.terminalServices[term.uid] = service;

      service.onOutput = (data) => {
        instance.terminal.write(data);
        this._notifyBridgeOutput(term.uid, data);
      };

      service.onReady = (sessionId, cwd, history, name) => {
        console.log('reconnectTerminal onReady:', sessionId, 'name:', name, 'uid:', term.uid);
        // 更新名称
        if (name) {
          const termIndex = this.terminals.findIndex(t => t.uid === term.uid);
          if (termIndex >= 0) {
            this.terminals[termIndex].name = name;
          }
        }
        // 写入历史输出
        if (history) {
          instance.terminal.write('\x1b[33m[Session restored]\x1b[0m\r\n');
          instance.terminal.write(history);
        }
      };

      try {
        await service.restore(term.id, term.cwd);
        instance.fitAddon.fit();
        service.resize(instance.terminal.cols, instance.terminal.rows);
        console.log('Reconnected terminal successfully:', term.uid, 'connected:', service.isConnected());
      } catch (error) {
        console.warn('Failed to reconnect, creating new session:', error);
        instance.terminal.write('\x1b[33m[Creating new session]\x1b[0m\r\n');
        await service.connect(term.cwd);
        instance.fitAddon.fit();
      }
    },

    switchTerminal(id) {
      this.activeTerminalId = id;

      // Emit terminal active change event for extension system
      if (this.$eventBus) {
        const term = this.terminals.find(t => t.id === id);
        if (term) {
          this.$eventBus.$emit('terminal-active-change', {
            terminal: {
              id: id,
              name: term.name
            }
          });
        }
      }

      this.$nextTick(async () => {
        // 通过 id 找到 term，然后使用 uid 查找实例
        const term = this.terminals.find(t => t.id === id);
        if (!term) return;

        const instance = this.terminalInstances[term.uid];

        if (instance) {
          // 终端实例已存在，检查连接
          const service = this.terminalServices[term.uid];
          if (!service || !service.isConnected()) {
            // 需要重新连接
            await this.reconnectTerminal(term);
          }
          instance.terminal.focus();
          instance.fitAddon.fit();
        } else {
          // 终端实例不存在，需要创建连接
          await this.restoreTerminalConnection(term);
        }
      });
    },

    hideTerminal(id) {
      // 通过 id 找到 term，然后使用 uid 查找 service
      const term = this.terminals.find(t => t.id === id);
      if (!term) return;

      const service = this.terminalServices[term.uid];
      if (service) {
        service.hide();
      }
      console.log('Hidden terminal:', id);
    },

    handleHide() {
      // 让后端保存所有终端历史
      for (const term of this.terminals) {
        const service = this.terminalServices[term.uid];
        if (service && service.isConnected()) {
          service.hide();
        }
      }
      this.$emit('hide');
    },

    closeTerminal(id) {
      // 通过 id 找到 term
      const term = this.terminals.find(t => t.id === id);
      if (!term) return;

      // Emit terminal close event for extension system
      if (this.$eventBus) {
        this.$eventBus.$emit('terminal-close', {
          terminal: {
            id: id,
            name: term.name
          }
        });
      }

      const service = this.terminalServices[term.uid];
      if (service) {
        service.close();
        delete this.terminalServices[term.uid];
      }

      // 销毁终端实例
      const instance = this.terminalInstances[term.uid];
      if (instance) {
        instance.terminal.dispose();
        delete this.terminalInstances[term.uid];
      }

      // 从列表中移除
      const index = this.terminals.findIndex(t => t.id === id);
      if (index > -1) {
        this.terminals.splice(index, 1);
      }

      // 切换到另一个终端
      if (this.activeTerminalId === id && this.terminals.length > 0) {
        const nextTerm = this.terminals[Math.min(index, this.terminals.length - 1)];
        this.activeTerminalId = nextTerm.id;
        this.$nextTick(() => {
          const newInstance = this.terminalInstances[nextTerm.uid];
          if (newInstance) {
            newInstance.terminal.focus();
          }
        });
      } else if (this.terminals.length === 0) {
        this.activeTerminalId = null;
      }
    },

    hideAllTerminals() {
      for (const term of this.terminals) {
        this.hideTerminal(term.id);
      }

      // 断开所有 WebSocket 连接
      for (const [id, service] of Object.entries(this.terminalServices)) {
        service.disconnect();
      }
      this.terminalServices = {};
    },

    closeAllTerminals() {
      // Close each terminal properly
      [...this.terminals].forEach(t => this.closeTerminal(t.id));

      // Clear all state
      this.terminals = [];
      this.activeTerminalId = null;
      this.terminalInstances = {};
      this.terminalServices = {};
      this.terminalRefs = {};
    },

    // Reset terminal panel (called when user logs out)
    // This disconnects WebSocket without deleting session data
    resetPanel() {
      // Disconnect all WebSocket connections WITHOUT sending close message
      // This preserves session data for future restoration
      for (const service of Object.values(this.terminalServices)) {
        if (service) {
          service.disconnect(); // Just disconnect, don't send close
        }
      }

      // Dispose all terminal instances
      for (const instance of Object.values(this.terminalInstances)) {
        if (instance && instance.terminal) {
          instance.terminal.dispose();
        }
      }

      // Clear all state
      this.terminals = [];
      this.activeTerminalId = null;
      this.terminalInstances = {};
      this.terminalServices = {};
      this.terminalRefs = {};
    },

    fitAllTerminals() {
      Object.values(this.terminalInstances).forEach(instance => {
        try {
          instance.fitAddon.fit();
        } catch (e) {
          // 忽略错误
        }
      });
    },

    handleResize() {
      this.fitAllTerminals();
    },

    toggleMaximize() {
      this.isMaximized = !this.isMaximized;
      this.$emit('maximize', this.isMaximized);
      this.$nextTick(() => {
        this.fitAllTerminals();
      });
    },

    getTerminalTheme(themeId) {
      return getTerminalThemeFromMonaco(themeId);
    },

    async focus() {
      if (this.activeTerminalId) {
        const term = this.terminals.find(t => t.id === this.activeTerminalId);
        if (!term) return;

        const instance = this.terminalInstances[term.uid];
        const service = this.terminalServices[term.uid];

        if (instance) {
          // 检查是否需要重新连接
          if (!service || !service.isConnected()) {
            await this.reconnectTerminal(term);
          }
          instance.terminal.focus();
          instance.fitAddon.fit();
        } else {
          // 实例不存在，需要创建
          await this.restoreTerminalConnection(term);
        }
      } else if (this.terminals.length > 0) {
        // 有终端但没有活动的，激活第一个
        this.activeTerminalId = this.terminals[0].id;
        await this.focus();
      }
    },

    _notifyBridgeOutput(uid, data) {
      const term = this.terminals.find(t => t.uid === uid);
      if (term) {
        terminalBridge.notifyOutput(term.id, data);
      }
    },

    getTerminalList() {
      return this.terminals.map(t => ({
        id: t.id,
        name: t.name,
        cwd: t.cwd || '',
        isActive: t.id === this.activeTerminalId
      }));
    },

    getTerminalLogs(terminalId) {
      const term = this.terminals.find(t => t.id === terminalId);
      if (!term) return '';

      const instance = this.terminalInstances[term.uid];
      if (!instance || !instance.terminal) return '';

      const buffer = instance.terminal.buffer.active;
      const lines = [];
      for (let i = 0; i < buffer.length; i++) {
        const line = buffer.getLine(i);
        if (line) {
          lines.push(line.translateToString());
        }
      }
      return lines.join('\n');
    },

    sendCommand(terminalId, command) {
      const term = this.terminals.find(t => t.id === terminalId);
      if (!term) return;

      const service = this.terminalServices[term.uid];
      if (service && service.isConnected()) {
        service.input(command);
      }
    }
  }
};
</script>

<style scoped>
@import '../styles/terminal.css';

.resize-handle-top {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 6px;
  cursor: row-resize;
  background: transparent;
  transition: background 0.15s ease;
  z-index: 10;
  margin-top: -2px;
}

.resize-handle-top:hover {
  background: var(--accent-primary);
}

.terminal-fullscreen {
  position: fixed !important;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  height: 100vh !important;
  z-index: 1000;
  border-radius: 0;
}
</style>