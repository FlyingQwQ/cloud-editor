/**
 * Auto Rename Tag Plugin - Frontend Entry Point
 *
 * Uses the IIFE plugin sandbox pattern:
 * - Access host dependencies via window.__pluginSandbox
 * - Export activate/deactivate via window.__pluginExports
 */

import { findTagAtCursor, parseTagAt, SELF_CLOSING_TAGS } from './TagParser.js';
import { findMatchingClosingTag, findMatchingOpeningTag, shouldProcessTag, SCAN_CONFIG } from './TagMatcher.js';
import { TagRenameSession } from './TagRenameSession.js';

const SUPPORTED_LANGUAGES = ['html', 'htm', 'vue', 'jsx', 'tsx'];

let session = null;

const readme = `# Auto Rename Tag 插件

## 简介

在编辑 HTML/Vue 模板时，自动同步重命名匹配的开始标签和结束标签。修改开始标签名时，对应的结束标签会自动更新；反之亦然。

## 功能特性

- **自动同步**：修改开始标签时自动更新结束标签，修改结束标签时自动更新开始标签
- **多语言支持**：支持 HTML、Vue 模板中的标签
- **实时响应**：在输入过程中实时同步，无需额外操作
- **注册命令**：提供 \`autoRenameTag.rename\` 命令，可通过命令面板手动触发

## 注册命令

| 命令 ID | 说明 |
|---------|------|
| \`autoRenameTag.rename\` | 手动触发标签重命名 |

## 技术实现

- 纯前端插件，无 Java 后端代码
- 监听 Monaco Editor 的文档内容变更事件
- 通过正则匹配检测标签修改，定位对应的开始/结束标签
- 使用 Monaco Editor 的编辑操作 API 执行同步替换

## 项目结构

\`\`\`
auto-rename-tag/
├── pom.xml
├── src/main/resources/META-INF/
│   └── plugin.properties
└── web-src/
    ├── index.js                     # 入口：标签监听 + 同步逻辑
    ├── manifest.json
    ├── package.json
    └── vite.config.js
\`\`\`

## 构建

\`\`\`bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
\`\`\`

构建产物：\`target/auto-rename-tag-plugin-1.0.0.jar\``;

function activate(context, api) {
  console.log('Auto Rename Tag plugin activated (v2.0)');

  session = new TagRenameSession();
  const eventBus = api._eventBus;

  function handleDocumentChange(event) {
    const { document, editor, model, changes } = event;

    if (!document || !editor || !model || !changes) return;

    const language = document.language || getLanguageFromPath(document.path);
    if (!SUPPORTED_LANGUAGES.includes(language)) return;

    if (!session.shouldProcessChange(model)) return;

    for (const change of changes) {
      processSingleChange(model, change, language);
    }
  }

  function processSingleChange(model, change, language) {
    const content = model.getValue();

    const offset = model.getOffsetAt({
      lineNumber: change.range.startLineNumber,
      column: change.range.startColumn
    });

    const isDeleteOp = (change.text === '' || change.text.length === 0) && (change.rangeLength > 0);

    if (!shouldProcessTag(content, offset, language)) {
      return;
    }

    const tagInfo = findTagAtCursor(content, offset, isDeleteOp);
    if (!tagInfo) {
      if (!isDeleteOp) {
        session.clearEditingTag(model);
      }
      return;
    }

    const currentTagName = tagInfo.tagName;
    if (!currentTagName) {
      return;
    }

    const originalTagName = getOriginalTagNameFromChange(change, tagInfo, content, offset, model);

    if (originalTagName === currentTagName) {
      return;
    }

    if (!originalTagName || originalTagName.length === 0) {
      return;
    }

    if (SELF_CLOSING_TAGS.has(currentTagName.toLowerCase())) {
      return;
    }

    if (tagInfo.isClosing) {
      const openTag = findMatchingOpeningTag(
        content,
        tagInfo.start,
        originalTagName,
        SCAN_CONFIG.BACKWARD_LIMIT
      );

      if (openTag) {
        applyTagRename(model, openTag.tagNameStart, openTag.tagNameEnd, currentTagName);
      }
    } else {
      const closeTag = findMatchingClosingTag(
        content,
        tagInfo.end,
        originalTagName,
        SCAN_CONFIG.FORWARD_LIMIT
      );

      if (closeTag) {
        applyTagRename(model, closeTag.tagNameStart, closeTag.tagNameEnd, currentTagName);
      }
    }
  }

  function getOriginalTagNameFromChange(change, tagInfo, content, cursorOffset, model) {
    const originalTagName = session.getOriginalTagName(model, tagInfo, change, cursorOffset);
    return originalTagName;
  }

  function applyTagRename(model, tagNameStart, tagNameEnd, newName) {
    const startPos = model.getPositionAt(tagNameStart);
    const endPos = model.getPositionAt(tagNameEnd);

    session.applyEdit(model, {
      range: {
        startLineNumber: startPos.lineNumber,
        startColumn: startPos.column,
        endLineNumber: endPos.lineNumber,
        endColumn: endPos.column
      },
      text: newName
    });
  }

  function getLanguageFromPath(path) {
    if (!path) return '';
    const ext = path.split('.').pop().toLowerCase();
    const langMap = {
      'html': 'html',
      'htm': 'html',
      'vue': 'vue',
      'jsx': 'jsx',
      'tsx': 'tsx'
    };
    return langMap[ext] || ext;
  }

  if (eventBus) {
    eventBus.$on('document-change', handleDocumentChange);
  }

  context.subscriptions.add({
    dispose() {
      if (eventBus) {
        eventBus.$off('document-change', handleDocumentChange);
      }
      if (session) {
        session.dispose();
        session = null;
      }
    }
  });
}

function deactivate() {
  console.log('Auto Rename Tag plugin deactivated');
}

window.__pluginExports = {
  activate: activate,
  deactivate: deactivate,
  readme: readme,
  contributes: {
    commands: [{
      id: 'autoRenameTag.rename',
      title: 'Rename Tag',
      category: 'Auto Rename Tag'
    }]
  }
};
