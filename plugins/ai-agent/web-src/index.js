/**
 * AI Agent Plugin Frontend Entry
 *
 * This file is built by Vite into an IIFE bundle.
 * Host dependencies (api, store, eventBus) are accessed via window.__pluginSandbox.
 * Vue is accessed via the global window.Vue (external dependency).
 */

import Vue from 'vue';
import { createAgentStore } from './store/agentStore.js';
import { AgentService } from './services/AgentService.js';
import AgentPanel from './components/AgentPanel.vue';

// Read README content inline (no ?raw import in plugin context)
const readme = `# AI Agent

AI 编程助手，支持代码编写、对话历史、代码回滚等功能。

## 功能

- 与 AI 对话，获取编程建议
- 代码编写和修改（支持文件读写工具）
- 对话历史管理
- 代码回滚功能
- 推理过程展示

## 使用

- 点击右侧面板图标打开 AI Agent
- Ctrl+Shift+A 切换面板
`;

const PANEL_ID = 'ai-agent-panel';

// State variables - accessed from sandbox
let store = null;
let eventBus = null;
let agentService = null;

async function activate(context, api) {
  console.log('AI Agent plugin activated');

  // Get host dependencies from sandbox
  const sandbox = window.__pluginSandbox || {};
  store = sandbox.store;
  eventBus = sandbox.eventBus || api._eventBus;

  // Register Vuex module
  if (store && !store.hasModule('agent')) {
    store.registerModule('agent', createAgentStore());
  }

  // Initialize service
  agentService = new AgentService(eventBus);

  // Register component (AgentPanel is imported statically, Vite compiles the .vue)
  const componentDisposable = api.components.register('AgentPanel', AgentPanel);
  context.subscriptions.add(componentDisposable);

  // Register right-side panel
  const panelDisposable = api.panels.registerPanel({
    id: PANEL_ID,
    title: 'AI Agent',
    location: 'right',
    component: 'AgentPanel',
    order: 0,
    visible: false,
    pinned: true,
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
  });
  context.subscriptions.add(panelDisposable);

  // Register commands
  const commands = [
    api.commands.registerCommand('aiAgent.togglePanel', () => {
      const panel = api.panels.getPanel(PANEL_ID);
      if (panel?.visible) {
        api.panels.hidePanel(PANEL_ID);
      } else {
        api.panels.showPanel(PANEL_ID);
      }
    }, { title: '切换 AI Agent 面板', category: 'AI Agent' }),

    api.commands.registerCommand('aiAgent.newSession', () => {
      if (store) {
        store.dispatch('agent/createSession');
      }
    }, { title: '新建会话', category: 'AI Agent' }),

    api.commands.registerCommand('aiAgent.clearSession', () => {
      if (store) {
        store.dispatch('agent/clearCurrentSession');
      }
    }, { title: '清空对话', category: 'AI Agent' }),

    api.commands.registerCommand('aiAgent.rollback', () => {
      if (store) {
        store.dispatch('agent/rollbackLastEdit');
      }
    }, { title: '回滚上次修改', category: 'AI Agent' })
  ];

  commands.forEach(cmd => context.subscriptions.add(cmd));

  // Register keybinding
  const keybinding = api.keybindings.registerKeybinding({
    key: 'ctrl+shift+a',
    command: 'aiAgent.togglePanel',
    weight: 200,
    extensionId: 'plugin.ai-agent'
  });
  context.subscriptions.add(keybinding);

  // Listen for project changes
  const projectChangeDisposable = api.workspace.onDidChangeFiles(() => {
    if (store) {
      store.dispatch('agent/updateProjectContext');
    }
  });
  context.subscriptions.add(projectChangeDisposable);

  // Listen for panel show events
  if (eventBus) {
    const panelShowHandler = (data) => {
      if (data.id === PANEL_ID) {
        if (store) {
          store.dispatch('agent/initialize');
        }
      }
    };
    eventBus.$on('webview-panel-show', panelShowHandler);
    context.subscriptions.add({
      dispose: () => eventBus.$off('webview-panel-show', panelShowHandler)
    });
  }

  return {
    deactivate() {
      console.log('AI Agent plugin deactivated');
      if (agentService) {
        agentService.disconnect();
      }
      if (store && store.hasModule('agent')) {
        store.unregisterModule('agent');
      }
    },

    sendMessage(content) {
      if (store) {
        store.dispatch('agent/sendMessage', content);
      }
    },

    togglePanel() {
      api.commands.executeCommand('aiAgent.togglePanel');
    }
  };
}

// Assign exports to __pluginExports for PluginModuleLoader to read
window.__pluginExports = {
  activate,
  deactivate: null,  // deactivate is returned from activate()
  readme
};