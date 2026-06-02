/**
 * Git Diff Plugin Frontend Entry
 *
 * Built by Vite into an IIFE bundle.
 * Host dependencies (api, store, eventBus) accessed via window.__pluginSandbox.
 */

import Vue from 'vue';
import { createGitStore } from './store/gitStore.js';
import GitHistoryPanel from './components/GitHistoryPanel.vue';
import DiffViewerPanel from './components/DiffViewerPanel.vue';

const readme = `# Git 差异查看器

浏览 git 提交历史并使用 Monaco 差异编辑器查看文件差异。

## 功能

- 查看 git 提交历史
- 查看文件差异对比
- 支持多标签页 - 每个文件对比打开独立的标签页
- 查看分支列表

## 使用

- Ctrl+Shift+G 显示 Git 历史侧边栏
`;

const VIEW_ID = 'git-history-sidebar';
const GIT_DIFF_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/></svg>';

let store = null;
let eventBus = null;
let apiRef = null;

function generateDiffPanelId(commitHash, filePath) {
  const safePath = filePath.replace(/[/\\:]/g, '_');
  return `git-diff-${commitHash?.substring(0, 8) || 'unknown'}-${safePath}`;
}

function getFilename(filePath) {
  if (!filePath) return '未知';
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] || filePath;
}

const panelDisposables = new Map();

function cleanupDiffPanels() {
  panelDisposables.forEach((disposable) => {
    try {
      disposable.dispose();
    } catch (e) {
      // Panel may already be removed
    }
  });
  panelDisposables.clear();
}

async function openDiffPanel(commitHash, filePath) {
  if (!apiRef || !store) return;

  const panelId = generateDiffPanelId(commitHash, filePath);
  const filename = getFilename(filePath);
  const title = `Git 差异: ${filename}`;

  // Use the api's panels registry for panel management
  let panel = apiRef.panels.getPanel(panelId);

  if (!panel) {
    const disposable = apiRef.panels.registerPanel({
      id: panelId,
      title: title,
      location: 'editor',
      component: DiffViewerPanel,
      icon: GIT_DIFF_ICON,
      order: 10,
      visible: true,
      props: {
        commitHash,
        filePath
      }
    });

    panelDisposables.set(panelId, disposable);

    // Show the panel
    apiRef.panels.showPanel(panelId);
  } else {
    apiRef.panels.showPanel(panelId);
  }

  // Load diff data
  const currentCommitHash = store.state.git.selectedCommitHash;
  if (currentCommitHash !== commitHash) {
    await store.dispatch('git/selectCommit', commitHash);
  }
  await store.dispatch('git/loadFileDiff', { commitHash, filePath });
}

async function activate(context, api) {
  console.log('Git Diff plugin activated');

  // Get host dependencies from sandbox
  const sandbox = window.__pluginSandbox || {};
  store = sandbox.store;
  eventBus = sandbox.eventBus || api._eventBus;
  apiRef = api;

  // Register Vuex module
  if (store && !store.hasModule('git')) {
    store.registerModule('git', createGitStore());
  }

  // Register component
  api.components.register('GitHistoryPanel', GitHistoryPanel);

  // Register sidebar view
  const viewDisposable = api.views.registerView({
    id: VIEW_ID,
    title: 'Git 历史',
    icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/></svg>',
    component: GitHistoryPanel,
    location: 'sidebar',
    order: 50,
    visible: true
  });
  context.subscriptions.add(viewDisposable);

  // Register commands
  const commands = [
    api.commands.registerCommand('git.showHistory', () => {
      if (eventBus) {
        eventBus.$emit('focus-sidebar-view', VIEW_ID);
      }
    }, { title: '显示 Git 历史', category: 'Git' }),

    api.commands.registerCommand('git.refresh', () => {
      store?.dispatch('git/refresh');
    }, { title: '刷新 Git 状态', category: 'Git' }),

    api.commands.registerCommand('git.openDiff', (commitHash, filePath) => {
      openDiffPanel(commitHash, filePath);
    }, { title: '打开文件差异', category: 'Git' }),

    api.commands.registerCommand('git.closeAllDiffs', () => {
      cleanupDiffPanels();
    }, { title: '关闭所有差异查看器', category: 'Git' }),

    api.commands.registerCommand('git.clearSelection', () => {
      store?.dispatch('git/selectCommit', null);
      store?.dispatch('git/selectFile', null);
    }, { title: '清除选择', category: 'Git' })
  ];

  commands.forEach(cmd => context.subscriptions.add(cmd));

  // Register keybinding
  const keybinding = api.keybindings.registerKeybinding({
    key: 'ctrl+shift+g',
    command: 'git.showHistory',
    weight: 200,
    extensionId: 'plugin.git-diff'
  });
  context.subscriptions.add(keybinding);

  // Watch for rootPath changes
  if (store) {
    const unwatchRootPath = store.watch(
      (state, getters) => getters.rootPath,
      async (newPath, oldPath) => {
        if (newPath !== oldPath) {
          cleanupDiffPanels();
          store.dispatch('git/reset');
          const status = await store.dispatch('git/checkGitStatus');
          if (store.state.git.isGitRepo) {
            await store.dispatch('git/loadCommits');
          }
        }
      }
    );
    context.subscriptions.add({ dispose: unwatchRootPath });
  }

  // Listen for workspace changes
  if (eventBus) {
    const workspaceChangeHandler = async () => {
      cleanupDiffPanels();
      store.dispatch('git/reset');
      await store.dispatch('git/checkGitStatus');
      if (store.state.git.isGitRepo) {
        await store.dispatch('git/loadCommits');
      }
    };
    eventBus.$on('workspace-changed', workspaceChangeHandler);
    context.subscriptions.add({
      dispose: () => eventBus.$off('workspace-changed', workspaceChangeHandler)
    });
  }

  // Initial git status check
  if (store && store.getters.rootPath) {
    const status = await store.dispatch('git/checkGitStatus');
    if (store.state.git.isGitRepo) {
      await store.dispatch('git/loadCommits');
    }
  }

  return {
    deactivate() {
      console.log('Git Diff plugin deactivated');
      cleanupDiffPanels();
      if (store && store.hasModule('git')) {
        store.unregisterModule('git');
      }
    },

    async refresh() {
      await store?.dispatch('git/refresh');
    },

    async openDiff(commitHash, filePath) {
      await openDiffPanel(commitHash, filePath);
    },

    closeAllDiffs() {
      cleanupDiffPanels();
    },

    getStore() {
      return store?.state.git;
    }
  };
}

window.__pluginExports = {
  activate,
  deactivate: null,
  readme
};