// Keyboard shortcuts configuration
// Using Alt-based shortcuts as primary to avoid browser conflicts
// Ctrl shortcuts are kept as alternatives where safe
export const shortcuts = [
  {
    category: 'Command Palette',
    items: [
      { key: 'F1', action: 'Show Commands', description: '打开命令面板 (推荐)' },
      { key: 'Alt+P', action: 'Show Commands', description: '打开命令面板' },
    ]
  },
  {
    category: 'File',
    items: [
      { key: 'Alt+O', action: 'Quick Open', description: '快速打开文件 (推荐)' },
      { key: 'Alt+S', action: 'Save File', description: '保存当前文件 (推荐)' },
      { key: 'Alt+Shift+O', action: 'Open Folder', description: '打开文件夹 (推荐)' },
      { key: 'Ctrl+P', action: 'Quick Open', description: '快速打开文件 (备用)' },
      { key: 'Ctrl+S', action: 'Save File', description: '保存当前文件 (备用)' },
      { key: 'Ctrl+O', action: 'Open Folder', description: '打开文件夹 (备用)' },
    ]
  },
  {
    category: 'Edit',
    items: [
      { key: 'Ctrl+Z', action: 'Undo', description: '撤销' },
      { key: 'Ctrl+Y', action: 'Redo', description: '重做' },
      { key: 'Ctrl+F', action: 'Find', description: '查找' },
      { key: 'Ctrl+H', action: 'Replace', description: '替换' },
      { key: 'Ctrl+A', action: 'Select All', description: '全选' },
      { key: 'Alt+/', action: 'Toggle Comment', description: '切换注释 (推荐)' },
    ]
  },
  {
    category: 'Navigation',
    items: [
      { key: 'Alt+G', action: 'Go to Line', description: '跳转到指定行 (推荐)' },
      { key: 'Alt+→', action: 'Next Tab', description: '下一个标签页 (推荐)' },
      { key: 'Alt+←', action: 'Previous Tab', description: '上一个标签页 (推荐)' },
      { key: 'Ctrl+G', action: 'Go to Line', description: '跳转到指定行 (备用)' },
    ]
  },
  {
    category: 'View',
    items: [
      { key: 'Alt+1', action: 'Explorer', description: '打开资源管理器 (推荐)' },
      { key: 'Alt+2', action: 'Search', description: '打开搜索 (推荐)' },
      { key: 'Alt+3', action: 'Extensions', description: '打开扩展 (推荐)' },
      { key: 'Alt+B', action: 'Toggle Sidebar', description: '切换侧边栏 (推荐)' },
      { key: 'Alt+Shift+B', action: 'Toggle Right Panel', description: '切换右侧边栏 (推荐)' },
      { key: 'Alt+`', action: 'Toggle Terminal', description: '切换终端面板 (推荐)' },
      { key: 'Ctrl+B', action: 'Toggle Sidebar', description: '切换侧边栏 (备用)' },
      { key: 'Ctrl+`', action: 'Toggle Terminal', description: '切换终端面板 (备用)' },
    ]
  },
  {
    category: 'Editor',
    items: [
      { key: 'Alt+Shift+F', action: 'Format Document', description: '格式化文档 (推荐)' },
      { key: 'Alt+Up', action: 'Move Line Up', description: '向上移动行' },
      { key: 'Alt+Down', action: 'Move Line Down', description: '向下移动行' },
      { key: 'Ctrl+Shift+Up', action: 'Copy Line Up', description: '向上复制行' },
      { key: 'Ctrl+Shift+Down', action: 'Copy Line Down', description: '向下复制行' },
      { key: 'Ctrl+[', action: 'Indent Less', description: '减少缩进' },
      { key: 'Ctrl+]', action: 'Indent More', description: '增加缩进' },
    ]
  },
  {
    category: 'Settings',
    items: [
      { key: 'Alt+,', action: 'Open Settings', description: '打开设置 (推荐)' },
      { key: 'Ctrl+,', action: 'Open Settings', description: '打开设置 (备用)' },
    ]
  }
];

// Note: The following shortcuts are browser-reserved and cannot be overridden:
// - Ctrl+Tab / Ctrl+Shift+Tab (tab switching)
// - Ctrl+1-9 (switch to specific tab)
// - Alt+Tab (OS window switching)
// - Ctrl+W (close tab - partial override)
// Use Alt-based alternatives instead.

// Create keyboard shortcut handler
class ShortcutManager {
  constructor(store, router) {
    this.store = store;
    this.router = router;
    this.handlers = new Map();
    this.enabled = true;
  }

  // Register default handlers
  registerDefaults() {
    // File operations
    this.register('Ctrl+O', () => this.openFolder());
    this.register('Ctrl+S', () => this.saveCurrentFile());
    this.register('Ctrl+W', () => this.closeCurrentTab());

    // Navigation
    this.register('Ctrl+Tab', () => this.nextTab());
    this.register('Ctrl+Shift+Tab', () => this.prevTab());

    // View switching
    this.register('Ctrl+1', () => this.router.push('/editor'));
    this.register('Ctrl+2', () => this.router.push('/search'));
    this.register('Ctrl+3', () => this.router.push('/git'));
    this.register('Ctrl+4', () => this.router.push('/extensions'));
    this.register('Ctrl+B', () => this.toggleSidebar());
    this.register('Ctrl+Shift+B', () => this.toggleRightPanel());
  }

  // Register a shortcut handler
  register(keyCombo, handler) {
    this.handlers.set(this.normalizeKey(keyCombo), handler);
  }

  // Normalize key combination to standard format
  normalizeKey(keyCombo) {
    return keyCombo.toLowerCase().replace(/\s+/g, '');
  }

  // Parse keyboard event to key combination string
  parseEvent(event) {
    const parts = [];
    if (event.ctrlKey || event.metaKey) parts.push('ctrl');
    if (event.shiftKey) parts.push('shift');
    if (event.altKey) parts.push('alt');

    // Get the key
    let key = event.key.toLowerCase();
    if (key === ' ') key = 'space';
    if (key.length === 1 && key.match(/[a-z]/)) {
      parts.push(key);
    } else {
      parts.push(key);
    }

    return parts.join('+');
  }

  // Handle keyboard event
  handle(event) {
    if (!this.enabled) return false;

    const keyCombo = this.parseEvent(event);
    const handler = this.handlers.get(keyCombo);

    if (handler) {
      event.preventDefault();
      event.stopPropagation();
      handler();
      return true;
    }

    return false;
  }

  // Enable/disable shortcuts
  setEnabled(enabled) {
    this.enabled = enabled;
  }

  // File operations
  async openFolder() {
    try {
      const handle = await this.store.dispatch('openFolder');
      if (handle) {
        await this.store.dispatch('buildFileTree', { dirHandle: handle });
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error(err);
      }
    }
  }

  async saveCurrentFile() {
    const path = this.store.state.activeTabPath;
    if (path) {
      await this.store.dispatch('saveFile', path);
    }
  }

  closeCurrentTab() {
    const path = this.store.state.activeTabPath;
    if (path) {
      this.store.dispatch('closeTab', path);
    }
  }

  nextTab() {
    const tabs = this.store.state.openTabs;
    const activePath = this.store.state.activeTabPath;
    if (tabs.length === 0) return;

    const currentIndex = tabs.findIndex(t => t.path === activePath);
    const nextIndex = (currentIndex + 1) % tabs.length;
    const nextPath = tabs[nextIndex].path;

    this.store.dispatch('openFile', nextPath);
  }

  prevTab() {
    const tabs = this.store.state.openTabs;
    const activePath = this.store.state.activeTabPath;
    if (tabs.length === 0) return;

    const currentIndex = tabs.findIndex(t => t.path === activePath);
    const prevIndex = currentIndex === 0 ? tabs.length - 1 : currentIndex - 1;
    const prevPath = tabs[prevIndex].path;

    this.store.dispatch('openFile', prevPath);
  }

  toggleSidebar() {
    // This would toggle sidebar visibility if implemented
    console.log('Toggle sidebar');
  }

  toggleRightPanel() {
    // This would toggle right panel visibility if implemented
    console.log('Toggle right panel');
  }
}

export { ShortcutManager };