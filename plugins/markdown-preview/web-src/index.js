/**
 * Markdown Preview Plugin - Frontend Entry Point
 *
 * Uses the IIFE plugin sandbox pattern:
 * - Access host dependencies via window.__pluginSandbox
 * - Export activate/deactivate via window.__pluginExports
 *
 * Bundles the MarkdownRenderer logic inline (marked + highlight.js)
 * since this is an IIFE bundle that cannot use dynamic imports.
 */

const readme = `# Markdown Preview 插件

## 简介

为 Markdown 文件（\`.md\`）提供实时预览功能，支持语法高亮渲染，可在侧边面板中查看渲染后的 HTML 效果。

## 功能特性

- **实时预览**：在侧边面板中渲染 Markdown 内容为 HTML
- **语法高亮**：代码块支持语法高亮显示
- **同步滚动**：编辑器与预览面板同步滚动
- **快捷键**：\`Ctrl+M\` 快速切换预览面板

## 注册命令

| 命令 ID | 说明 |
|---------|------|
| \`markdown.preview.open\` | 打开 Markdown 预览 |
| \`markdown.preview.toggle\` | 切换 Markdown 预览 |

## 注册快捷键

| 快捷键 | 命令 | 优先级 |
|--------|------|--------|
| \`Ctrl+M\` | \`markdown.preview.toggle\` | 200 |

## 技术实现

- 纯前端插件，无 Java 后端代码
- 使用 \`marked\` 库解析 Markdown，\`highlight.js\` 实现代码块高亮
- 通过 \`api.panels.registerPanel\` 注册预览面板
- 监听文档变更事件，实时更新预览内容

## 项目结构

\`\`\`
markdown-preview/
├── pom.xml
├── src/main/resources/META-INF/
│   └── plugin.properties
└── web-src/
    ├── index.js                     # 入口：命令注册、面板创建、预览逻辑
    ├── MarkdownPanel.vue            # 预览面板 Vue 组件
    ├── manifest.json
    ├── package.json
    └── vite.config.js
\`\`\`

## 构建

\`\`\`bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
\`\`\`

构建产物：\`target/markdown-preview-plugin-1.0.0.jar\``;
import { marked } from 'marked';
import hljs from 'highlight.js';

// ============================================================
// MarkdownRenderer (inlined from MarkdownRenderer.js)
// ============================================================

/**
 * Escape HTML special characters
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  var escapeMap = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  return str.replace(/[&<>"']/g, function(c) { return escapeMap[c]; });
}

// Create a custom renderer for code highlighting
var renderer = new marked.Renderer();

// Override code block rendering - handle both old and new marked API
renderer.code = function(code, language) {
  // Handle new marked API where code might be an object
  var codeText = code;
  var lang = language;

  if (typeof code === 'object' && code !== null) {
    codeText = code.text || code.raw || '';
    lang = code.lang || language || '';
  }

  // Ensure codeText is a string
  if (typeof codeText !== 'string') {
    codeText = String(codeText || '');
  }

  var highlighted;
  if (lang && hljs.getLanguage(lang)) {
    try {
      highlighted = hljs.highlight(codeText, { language: lang }).value;
    } catch (e) {
      console.error('Highlight error:', e);
      highlighted = escapeHtml(codeText);
    }
  } else {
    try {
      highlighted = hljs.highlightAuto(codeText).value;
    } catch (e) {
      highlighted = escapeHtml(codeText);
    }
  }
  return '<pre><code class="hljs language-' + (lang || 'plaintext') + '">' + highlighted + '</code></pre>';
};

// Configure marked options
marked.setOptions({
  renderer: renderer,
  gfm: true,
  breaks: true,
  pedantic: false,
  mangle: false,
  headerIds: true
});

/**
 * Render Markdown to HTML
 * @param {string} content - Markdown content
 * @param {object} options - Render options
 * @returns {string} HTML content
 */
function renderMarkdown(content, options) {
  if (!content) return '';
  options = options || {};

  try {
    return marked.parse(content);
  } catch (e) {
    console.error('Markdown render error:', e);
    return '<pre>' + escapeHtml(content) + '</pre>';
  }
}

/**
 * Get base styles for markdown preview
 * @returns {string} CSS styles
 */
function getBaseStyles() {
  return '\
    * {\
      box-sizing: border-box;\
    }\
\
    html, body {\
      margin: 0;\
      padding: 0;\
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;\
      font-size: 14px;\
      line-height: 1.6;\
    }\
\
    .markdown-body {\
      padding: 24px;\
      max-width: 900px;\
      margin: 0 auto;\
    }\
\
    .markdown-body h1,\
    .markdown-body h2,\
    .markdown-body h3,\
    .markdown-body h4,\
    .markdown-body h5,\
    .markdown-body h6 {\
      margin-top: 24px;\
      margin-bottom: 16px;\
      font-weight: 600;\
      line-height: 1.25;\
    }\
\
    .markdown-body h1 { font-size: 2em; border-bottom: 1px solid #eaecef; padding-bottom: .3em; }\
    .markdown-body h2 { font-size: 1.5em; border-bottom: 1px solid #eaecef; padding-bottom: .3em; }\
    .markdown-body h3 { font-size: 1.25em; }\
    .markdown-body h4 { font-size: 1em; }\
    .markdown-body h5 { font-size: .875em; }\
    .markdown-body h6 { font-size: .85em; color: #6a737d; }\
\
    .markdown-body p {\
      margin-top: 0;\
      margin-bottom: 16px;\
    }\
\
    .markdown-body a {\
      color: #0366d6;\
      text-decoration: none;\
    }\
\
    .markdown-body a:hover {\
      text-decoration: underline;\
    }\
\
    .markdown-body code {\
      padding: .2em .4em;\
      margin: 0;\
      font-size: 85%;\
      background-color: rgba(27, 31, 35, .05);\
      border-radius: 3px;\
      font-family: "JetBrains Mono", "SF Mono", Consolas, Liberation Mono, Menlo, monospace;\
    }\
\
    .markdown-body pre {\
      padding: 16px;\
      overflow: auto;\
      font-size: 85%;\
      line-height: 1.45;\
      background-color: #f6f8fa;\
      border-radius: 6px;\
      margin-bottom: 16px;\
    }\
\
    .markdown-body pre code {\
      background-color: transparent;\
      padding: 0;\
    }\
\
    .markdown-body blockquote {\
      padding: 0 1em;\
      color: #6a737d;\
      border-left: .25em solid #dfe2e5;\
      margin: 0 0 16px 0;\
    }\
\
    .markdown-body ul,\
    .markdown-body ol {\
      padding-left: 2em;\
      margin-top: 0;\
      margin-bottom: 16px;\
    }\
\
    .markdown-body li {\
      margin-top: .25em;\
    }\
\
    .markdown-body table {\
      border-spacing: 0;\
      border-collapse: collapse;\
      margin-bottom: 16px;\
      width: 100%;\
    }\
\
    .markdown-body table th,\
    .markdown-body table td {\
      padding: 6px 13px;\
      border: 1px solid #dfe2e5;\
    }\
\
    .markdown-body table th {\
      font-weight: 600;\
      background-color: #f6f8fa;\
    }\
\
    .markdown-body table tr {\
      background-color: #fff;\
      border-top: 1px solid #c6cbd1;\
    }\
\
    .markdown-body table tr:nth-child(2n) {\
      background-color: #f6f8fa;\
    }\
\
    .markdown-body img {\
      max-width: 100%;\
      box-sizing: content-box;\
      background-color: #fff;\
    }\
\
    .markdown-body hr {\
      height: .25em;\
      padding: 0;\
      margin: 24px 0;\
      background-color: #e1e4e8;\
      border: 0;\
    }\
\
    .markdown-body task-list-item {\
      list-style-type: none;\
    }\
\
    .markdown-body task-list-item input {\
      margin: 0 .35em .25em -1.6em;\
      vertical-align: middle;\
    }\
  ';
}

/**
 * Get theme-specific styles
 * @param {boolean} darkMode - Whether dark mode is enabled
 * @returns {string} CSS styles
 */
function getThemeStyles(darkMode) {
  if (darkMode) {
    return '\
      .markdown-body-dark {\
        color: #c9d1d9;\
        background-color: #0d1117;\
      }\
\
      .markdown-body-dark h1,\
      .markdown-body-dark h2 {\
        border-bottom-color: #30363d;\
      }\
\
      .markdown-body-dark h6 {\
        color: #8b949e;\
      }\
\
      .markdown-body-dark a {\
        color: #58a6ff;\
      }\
\
      .markdown-body-dark code {\
        background-color: rgba(110, 118, 129, 0.2);\
      }\
\
      .markdown-body-dark pre {\
        background-color: #161b22;\
      }\
\
      .markdown-body-dark blockquote {\
        color: #8b949e;\
        border-left-color: #3b434b;\
      }\
\
      .markdown-body-dark table th,\
      .markdown-body-dark table td {\
        border-color: #30363d;\
      }\
\
      .markdown-body-dark table th {\
        background-color: #21262d;\
      }\
\
      .markdown-body-dark table tr {\
        background-color: #0d1117;\
        border-top-color: #30363d;\
      }\
\
      .markdown-body-dark table tr:nth-child(2n) {\
        background-color: #161b22;\
      }\
\
      .markdown-body-dark hr {\
        background-color: #30363d;\
      }\
    ';
  }

  return '\
    .markdown-body-light {\
      color: #24292f;\
      background-color: #ffffff;\
    }\
  ';
}

/**
 * Get highlight.js styles
 * @param {boolean} darkMode - Whether dark mode is enabled
 * @returns {string} CSS styles
 */
function getHighlightStyles(darkMode) {
  return '\
    .hljs {\
      background: ' + (darkMode ? '#161b22' : '#f6f8fa') + ';\
      color: ' + (darkMode ? '#c9d1d9' : '#24292f') + ';\
    }\
    .hljs-comment,\
    .hljs-quote {\
      color: ' + (darkMode ? '#8b949e' : '#6a737d') + ';\
      font-style: italic;\
    }\
    .hljs-keyword,\
    .hljs-selector-tag,\
    .hljs-addition {\
      color: ' + (darkMode ? '#ff7b72' : '#d73a49') + ';\
    }\
    .hljs-number,\
    .hljs-string,\
    .hljs-meta .hljs-meta-string,\
    .hljs-literal,\
    .hljs-doctag,\
    .hljs-regexp {\
      color: ' + (darkMode ? '#a5d6ff' : '#032f62') + ';\
    }\
    .hljs-title,\
    .hljs-section,\
    .hljs-name,\
    .hljs-selector-id,\
    .hljs-selector-class {\
      color: ' + (darkMode ? '#d2a8ff' : '#6f42c1') + ';\
    }\
    .hljs-attribute,\
    .hljs-attr,\
    .hljs-variable,\
    .hljs-template-variable,\
    .hljs-class .hljs-title,\
    .hljs-type {\
      color: ' + (darkMode ? '#79c0ff' : '#005cc5') + ';\
    }\
    .hljs-symbol,\
    .hljs-bullet,\
    .hljs-subst,\
    .hljs-meta,\
    .hljs-meta .hljs-keyword,\
    .hljs-selector-attr,\
    .hljs-selector-pseudo,\
    .hljs-link {\
      color: ' + (darkMode ? '#7ee787' : '#22863a') + ';\
    }\
    .hljs-built_in,\
    .hljs-deletion {\
      color: ' + (darkMode ? '#ffa657' : '#b31d28') + ';\
    }\
    .hljs-emphasis {\
      font-style: italic;\
    }\
    .hljs-strong {\
      font-weight: bold;\
    }\
  ';
}

/**
 * Generate full HTML document for preview
 * @param {string} content - Markdown content
 * @param {object} options - Options
 * @returns {string} Full HTML document
 */
function renderMarkdownDocument(content, options) {
  options = options || {};
  var title = options.title || 'Markdown Preview';
  var theme = options.theme || 'github';
  var darkMode = options.darkMode || false;

  var bodyHtml = renderMarkdown(content);
  var themeClass = darkMode ? 'markdown-body-dark' : 'markdown-body-light';

  return '<!DOCTYPE html>\
<html>\
<head>\
  <meta charset="UTF-8">\
  <meta name="viewport" content="width=device-width, initial-scale=1.0">\
  <title>' + escapeHtml(title) + '</title>\
  <style>\
    ' + getBaseStyles() + '\
    ' + getThemeStyles(darkMode) + '\
    ' + getHighlightStyles(darkMode) + '\
  </style>\
</head>\
<body>\
  <div class="markdown-body ' + themeClass + '">\
    ' + bodyHtml + '\
  </div>\
</body>\
</html>';
}

// ============================================================
// Plugin State
// ============================================================

var PANEL_ID = 'markdown-preview-panel';
var store = null;
var eventBus = null;
var apiRef = null;
var panelRegistered = false;
var isVisible = false;

// ============================================================
// Plugin Functions
// ============================================================

/**
 * Handle document change event
 * @param {object} data - Document change data
 */
function handleDocumentChange(data) {
  var panel = apiRef ? apiRef.panels.getPanel(PANEL_ID) : null;
  if (!panel || !panel.visible || !data || !data.document) return;

  var path = data.document.path;
  var content = data.document.content;
  if (!path) return;

  var ext = path.split('.').pop();
  if (ext) ext = ext.toLowerCase();
  if (ext === 'md' || ext === 'markdown') {
    updatePreviewContent(content, path);
  }
}

/**
 * Open Markdown preview (called by command)
 */
function openPreview() {
  console.log('Markdown Preview: openPreview called');

  if (!panelRegistered) {
    console.warn('Markdown Preview: Panel not registered yet');
    return;
  }

  // Show the panel using api
  apiRef.panels.showPanel(PANEL_ID);

  // Update content after panel is shown
  setTimeout(function() {
    var activePath = store ? store.getters.activeTabPath : null;
    console.log('Markdown Preview: activePath:', activePath);

    if (activePath) {
      var ext = activePath.split('.').pop();
      if (ext) ext = ext.toLowerCase();
      if (ext === 'md' || ext === 'markdown') {
        var content = store ? store.getters.activeFileContent : '';
        updatePreviewContent(content, activePath);
      } else {
        updatePreviewContent('# Markdown 预览\n\n打开一个 `.md` 文件查看预览效果。', '');
      }
    } else {
      updatePreviewContent('# Markdown 预览\n\n打开一个 `.md` 文件查看预览效果。', '');
    }
  }, 100);
}

/**
 * Toggle Markdown preview (called by command)
 */
function togglePreview() {
  var panel = apiRef ? apiRef.panels.getPanel(PANEL_ID) : null;
  var isCurrentlyVisible = panel ? panel.visible : false;
  console.log('Markdown Preview: togglePreview called, isVisible:', isCurrentlyVisible);

  if (isCurrentlyVisible) {
    closePreview();
  } else {
    openPreview();
  }
}

/**
 * Close Markdown preview
 */
function closePreview() {
  if (apiRef) {
    apiRef.panels.hidePanel(PANEL_ID);
  }
}

/**
 * Update preview content
 * @param {string} content - Markdown content
 * @param {string} filePath - File path
 */
function updatePreviewContent(content, filePath) {
  console.log('Markdown Preview: updatePreviewContent called, content length:', content ? content.length : 0);

  // Get file name for title
  var fileName = '预览';
  if (filePath) {
    var parts = filePath.split('/');
    var winParts = filePath.split('\\');
    fileName = parts[parts.length - 1] || winParts[winParts.length - 1] || '预览';
  }

  // Check if dark mode
  var settings = store ? store.getters.settings : null;
  var darkMode = settings && settings.theme && settings.theme.includes('dark');

  // Render Markdown to HTML
  var html = renderMarkdownDocument(content, {
    title: fileName,
    darkMode: darkMode
  });

  console.log('Markdown Preview: rendered html length:', html ? html.length : 0);

  // Emit event to update webview content
  if (eventBus) {
    console.log('Markdown Preview: Emitting webview-html-update event');
    eventBus.$emit('webview-html-update', {
      id: PANEL_ID,
      html: html
    });
  }
}

/**
 * Handle panel show event - update content when panel becomes visible
 */
function handlePanelShow(data) {
  if (data.id === PANEL_ID) {
    console.log('Markdown Preview: panel show event received');
    isVisible = true;
    // Update content
    var activePath = store ? store.getters.activeTabPath : null;
    if (activePath) {
      var ext = activePath.split('.').pop();
      if (ext) ext = ext.toLowerCase();
      if (ext === 'md' || ext === 'markdown') {
        var content = store ? store.getters.activeFileContent : '';
        updatePreviewContent(content, activePath);
      } else {
        updatePreviewContent('# Markdown 预览\n\n打开一个 `.md` 文件查看预览效果。', '');
      }
    } else {
      updatePreviewContent('# Markdown 预览\n\n打开一个 `.md` 文件查看预览效果。', '');
    }
  }
}

/**
 * Handle panel ready event - update content when component mounted
 */
function handlePanelReady(data) {
  if (data.id === PANEL_ID) {
    console.log('Markdown Preview: panel ready event received');
    // Update content
    var activePath = store ? store.getters.activeTabPath : null;
    if (activePath) {
      var ext = activePath.split('.').pop();
      if (ext) ext = ext.toLowerCase();
      if (ext === 'md' || ext === 'markdown') {
        var content = store ? store.getters.activeFileContent : '';
        updatePreviewContent(content, activePath);
      } else {
        updatePreviewContent('# Markdown 预览\n\n打开一个 `.md` 文件查看预览效果。', '');
      }
    } else {
      updatePreviewContent('# Markdown 预览\n\n打开一个 `.md` 文件查看预览效果。', '');
    }
  }
}

// ============================================================
// Activate / Deactivate
// ============================================================

function activate(context, api) {
  console.log('Markdown Preview plugin activated');

  // Get host dependencies from sandbox
  var sandbox = window.__pluginSandbox || {};
  store = sandbox.store;
  eventBus = sandbox.eventBus || (api ? api._eventBus : null);
  apiRef = api;

  console.log('Markdown Preview - store:', store ? 'ok' : 'null');
  console.log('Markdown Preview - eventBus:', eventBus ? 'ok' : 'null');

  // Use host-provided WebviewPanelContent (pre-compiled, no runtime compiler needed)
  // The host registers this component in ComponentRegistry during initializeBuiltins()
  var hasWebviewPanel = api.components && api.components.has('WebviewPanelContent');
  if (!hasWebviewPanel) {
    console.warn('[markdown-preview] WebviewPanelContent not available from host');
  }

  // Register the panel
  var panelDisposable = api.panels.registerPanel({
    id: PANEL_ID,
    title: 'Markdown 预览',
    location: 'right',
    component: 'WebviewPanelContent',
    order: 0,
    visible: false,
    pinned: false  // Temporary panel, shown in tabs
  });
  context.subscriptions.add(panelDisposable);
  panelRegistered = true;

  // Register commands
  var openCmd = api.commands.registerCommand(
    'markdown.preview.open',
    openPreview,
    { title: '打开 Markdown 预览', category: 'Markdown' }
  );
  context.subscriptions.add(openCmd);

  var toggleCmd = api.commands.registerCommand(
    'markdown.preview.toggle',
    togglePreview,
    { title: '切换 Markdown 预览', category: 'Markdown' }
  );
  context.subscriptions.add(toggleCmd);

  // Register keybinding
  var keybinding = api.keybindings.registerKeybinding({
    key: 'ctrl+m',
    command: 'markdown.preview.toggle',
    weight: 200,
    extensionId: 'markdown-preview'
  });
  context.subscriptions.add(keybinding);

  // Register context menu item
  var menuDisposable = api.menus.registerMenuItem('editor/context', {
    command: 'markdown.preview.open',
    label: '打开 Markdown 预览',
    group: 'markdown',
    order: 1,
    when: 'resourceExtname == .md || resourceExtname == .markdown'
  });
  context.subscriptions.add(menuDisposable);

  // Listen to document changes via eventBus
  if (eventBus) {
    eventBus.$on('document-change', handleDocumentChange);

    // Listen to panel show event to update content when switching panels
    eventBus.$on('webview-panel-show', handlePanelShow);

    // Listen to panel ready event to update content when component mounted
    eventBus.$on('webview-panel-ready', handlePanelReady);
  }
}

function deactivate() {
  console.log('Markdown Preview plugin deactivated');
  if (eventBus) {
    eventBus.$off('document-change', handleDocumentChange);
    eventBus.$off('webview-panel-show', handlePanelShow);
    eventBus.$off('webview-panel-ready', handlePanelReady);
  }
  panelRegistered = false;
  store = null;
  eventBus = null;
  apiRef = null;
}

// ============================================================
// Export via window.__pluginExports
// ============================================================

window.__pluginExports = {
  activate: activate,
  deactivate: deactivate,
  readme: readme,
  contributes: {
    commands: [
      {
        id: 'markdown.preview.open',
        title: '打开 Markdown 预览',
        category: 'Markdown'
      },
      {
        id: 'markdown.preview.toggle',
        title: '切换 Markdown 预览',
        category: 'Markdown'
      }
    ],
    keybindings: [
      {
        key: 'ctrl+m',
        command: 'markdown.preview.toggle',
        weight: 200
      }
    ]
  }
};
