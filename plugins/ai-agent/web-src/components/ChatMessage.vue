<template>
  <div class="chat-message" :class="message.role">
    <!-- User 消息 -->
    <template v-if="message.role === 'user'">
      <div class="message-bubble user-bubble">
        <div class="bubble-content" v-html="formattedContent"></div>
      </div>
    </template>

    <!-- Assistant 消息 -->
    <template v-else-if="message.role === 'assistant'">
      <div class="assistant-message">
        <div class="assistant-content">
          <!-- 错误消息 -->
          <template v-if="message.isError && message.errorMessage">
            <div class="error-box">
              <div class="error-header">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
                <span>请求失败</span>
                <span class="retry-badge" v-if="message.retryAttempt">{{ message.retryAttempt }}/10</span>
              </div>
              <div class="error-message">{{ message.errorMessage }}</div>
              <button v-if="message.canRetry" class="retry-button" @click="handleRetry">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                重试
              </button>
            </div>
          </template>
          <!-- 正常消息 -->
          <template v-else>
            <div class="message-body" v-html="formattedContent"></div>
          </template>
        </div>
      </div>
    </template>

    <!-- Tool use 消息 -->
    <template v-else-if="message.role === 'tool_use'">
      <div class="tool-card">
        <!-- 文件工具特殊卡片 -->
        <template v-if="isFileTool">
          <div class="tool-card-header">
            <div class="tool-icon">
              <svg v-if="message.toolName === 'file_read'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <polyline points="14,2 14,8 20,8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <polyline points="14,2 14,8 20,8" />
                <line x1="12" y1="18" x2="12" y2="12" />
                <line x1="9" y1="15" x2="15" y2="15" />
              </svg>
            </div>
            <div class="tool-info">
              <span class="tool-name">{{ message.toolName === 'file_read' ? 'Read' : 'Write' }}</span>
              <span class="tool-file-name">{{ fileName }}</span>
            </div>
            <span class="tool-status" :class="{ success: message.resultContent && !message.isError, error: message.isError }">
              <template v-if="message.resultContent">
                {{ message.isError ? '失败' : '完成' }}
              </template>
              <template v-else>执行中...</template>
            </span>
          </div>
          <!-- 文件内容区域 -->
          <div class="file-content-wrapper" v-if="hasFileContent">
            <div class="file-preview" :class="{ collapsed: isFileCollapsed }">
              <div class="file-code" :class="{ error: message.isError }">
                <div class="code-lines">
                  <div class="code-line" v-for="(line, index) in codeLines" :key="index">
                    <span class="line-num">{{ index + 1 }}</span>
                    <span class="line-content" v-html="highlightLine(line)"></span>
                  </div>
                </div>
              </div>
              <div class="fade-overlay" v-if="isFileCollapsed && shouldShowFade"></div>
            </div>
            <button class="file-toggle-btn" @click="toggleFileCollapse">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path v-if="!isFileCollapsed" d="M9 18l6-6-6-6" />
                <path v-else d="M6 9l6 6 6-6" />
              </svg>
              <span>{{ isFileCollapsed ? '展开' : '收起' }}</span>
              <span class="line-count">{{ contentLines }} 行</span>
            </button>
          </div>
        </template>
        <!-- 普通工具卡片 -->
        <template v-else>
          <div class="tool-card-header">
            <div class="tool-icon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
              </svg>
            </div>
            <span class="tool-card-title">{{ message.toolName || 'Tool' }}</span>
            <span class="tool-status" :class="{ success: message.resultContent && !message.isError, error: message.isError }">
              <template v-if="message.resultContent">
                {{ message.isError ? '失败' : '完成' }}
              </template>
              <template v-else>执行中...</template>
            </span>
          </div>
          <div class="tool-card-body" v-if="message.toolInput">
            <div class="tool-section-label">输入参数</div>
            <pre class="tool-code">{{ formatToolInput(message.toolInput) }}</pre>
          </div>
          <div class="tool-card-result" v-if="message.resultContent">
            <div class="tool-section-label">执行结果</div>
            <pre class="tool-code" :class="{ error: message.isError }">{{ message.resultContent }}</pre>
          </div>
        </template>
      </div>
    </template>

    <!-- Thinking 消息 - 推理过程卡片 -->
    <template v-else-if="message.role === 'thinking'">
      <div class="thinking-card">
        <div class="thinking-card-header">
          <div class="thinking-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 2C8.5 2 6 4.5 6 7c0 1.5.5 3 2 4-1.5 1-2 2.5-2 4 0 3.5 3 6 6 6s6-2.5 6-6c0-1.5-.5-3-2-4 1.5-1 2-2.5 2-4 0-2.5-2.5-5-6-5z"/>
              <path d="M9 7c1 1 2 2 3 2s2-1 3-2" stroke-linecap="round"/>
              <path d="M9 12c1 1 2 2 3 2s2-1 3-2" stroke-linecap="round"/>
              <path d="M9 17c1 1 2 2 3 2s2-1 3-2" stroke-linecap="round"/>
            </svg>
          </div>
          <span class="thinking-title">推理过程</span>
          <span class="thinking-status" :class="{ done: message.isDone }">
            {{ message.isDone ? '完成' : '思考中...' }}
          </span>
        </div>
        <div class="thinking-card-body">
          <div class="thinking-content" v-html="formattedThinking"></div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import { marked } from 'marked';
import hljs from 'highlight.js';

marked.setOptions({
  highlight: function(code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(code, { language: lang }).value;
      } catch (e) {}
    }
    return hljs.highlightAuto(code).value;
  },
  breaks: true,
  gfm: true
});

const FILE_PREVIEW_LINES = 8;

// 文件扩展名到语言的映射
const EXT_TO_LANG = {
  '.js': 'javascript',
  '.ts': 'typescript',
  '.vue': 'vue',
  '.html': 'html',
  '.htm': 'html',
  '.css': 'css',
  '.scss': 'scss',
  '.less': 'less',
  '.json': 'json',
  '.xml': 'xml',
  '.md': 'markdown',
  '.py': 'python',
  '.java': 'java',
  '.go': 'go',
  '.rs': 'rust',
  '.c': 'c',
  '.cpp': 'cpp',
  '.h': 'c',
  '.hpp': 'cpp',
  '.cs': 'csharp',
  '.rb': 'ruby',
  '.php': 'php',
  '.swift': 'swift',
  '.kt': 'kotlin',
  '.scala': 'scala',
  '.sh': 'bash',
  '.bash': 'bash',
  '.zsh': 'bash',
  '.sql': 'sql',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.toml': 'toml',
  '.ini': 'ini',
  '.dockerfile': 'dockerfile',
  '.makefile': 'makefile'
};

// 根据文件名获取语言
function getLanguageFromFileName(fileName) {
  if (!fileName) return null;
  const lowerName = fileName.toLowerCase();

  // 检查完整文件名
  if (lowerName === 'dockerfile') return 'dockerfile';
  if (lowerName === 'makefile') return 'makefile';

  // 检查扩展名
  for (const [ext, lang] of Object.entries(EXT_TO_LANG)) {
    if (lowerName.endsWith(ext)) {
      return lang;
    }
  }
  return null;
}

export default {
  name: 'ChatMessage',
  props: {
    message: { type: Object, required: true }
  },
  data() {
    return {
      isFileCollapsed: true
    };
  },
  computed: {
    contentLines() {
      return (this.message.resultContent || '').split('\n').length;
    },
    isFileTool() {
      return this.message.toolName === 'file_read' || this.message.toolName === 'file_write';
    },
    fileName() {
      let toolInput = this.message.toolInput;
      // 如果是字符串，尝试解析
      if (typeof toolInput === 'string') {
        try {
          toolInput = JSON.parse(toolInput);
        } catch (e) {
          return this.message.toolName || 'Tool';
        }
      }
      if (!toolInput || !toolInput.path) {
        return this.message.toolName || 'Tool';
      }
      const path = toolInput.path;
      // 提取文件名
      const parts = path.replace(/\\/g, '/').split('/');
      return parts[parts.length - 1] || path;
    },
    shouldShowFade() {
      return this.contentLines > FILE_PREVIEW_LINES;
    },
    codeLines() {
      const content = this.displayContent || '';
      return content.split('\n');
    },
    // 显示的内容：Read 显示 resultContent，Write 显示 toolInput.content
    displayContent() {
      if (this.message.toolName === 'file_write') {
        // Write 工具显示写入的内容
        let toolInput = this.message.toolInput;
        if (typeof toolInput === 'string') {
          try {
            toolInput = JSON.parse(toolInput);
          } catch (e) {
            return this.message.resultContent || '';
          }
        }
        return toolInput?.content || this.message.resultContent || '';
      }
      // Read 工具显示读取的内容
      return this.message.resultContent || '';
    },
    formattedContent() {
      const content = this.message.content || '';
      if (this.message.role === 'user') {
        return this.escapeHtml(content).replace(/\n/g, '<br>');
      }
      try {
        return marked.parse(content);
      } catch (e) {
        return this.escapeHtml(content).replace(/\n/g, '<br>');
      }
    },
    formattedThinking() {
      const content = this.message.content || '';
      try {
        return marked.parse(content);
      } catch (e) {
        return this.escapeHtml(content).replace(/\n/g, '<br>');
      }
    }
  },
  created() {
    // 文件工具默认折叠
    if (this.message.role === 'tool_use' && this.isFileTool) {
      this.isFileCollapsed = true;
    }
  },
  methods: {
    escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    },
    highlightLine(line) {
      if (this.message.isError) {
        return this.escapeHtml(line);
      }
      const lang = getLanguageFromFileName(this.fileName);
      try {
        if (lang && hljs.getLanguage(lang)) {
          return hljs.highlight(line, { language: lang }).value;
        }
        return hljs.highlightAuto(line).value;
      } catch (e) {
        return this.escapeHtml(line);
      }
    },
    // 判断是否有可显示的内容
    hasFileContent() {
      if (this.message.toolName === 'file_write') {
        let toolInput = this.message.toolInput;
        if (typeof toolInput === 'string') {
          try {
            toolInput = JSON.parse(toolInput);
          } catch (e) {
            return false;
          }
        }
        return !!toolInput?.content;
      }
      return !!this.message.resultContent;
    },
    toggleFileCollapse() {
      this.isFileCollapsed = !this.isFileCollapsed;
    },
    handleRetry() {
      this.$emit('retry', this.message.id);
    },
    formatToolInput(input) {
      if (!input) return '';
      if (typeof input === 'string') return input;
      try {
        return JSON.stringify(input, null, 2);
      } catch (e) {
        return String(input);
      }
    }
  }
};
</script>

<style scoped>
.chat-message {
  /* margin-bottom 已移至父容器的 gap */
}

/* User 消息 - 右对齐气泡 */
.message-bubble.user-bubble {
  display: inline-block;
  max-width: 80%;
  float: right;
  clear: both;
  background: linear-gradient(135deg, #007acc 0%, #005a9e 100%);
  color: white;
  padding: 10px 14px;
  border-radius: 16px 16px 4px 16px;
  font-size: 13px;
  line-height: 1.5;
  word-wrap: break-word;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.bubble-content {
  white-space: pre-wrap;
}

/* Assistant 消息 */
.assistant-message {
  display: flex;
  align-items: flex-start;
}

.assistant-content {
  flex: 1;
  min-width: 0;
  background: #2d2d2d;
  border-radius: 12px;
  padding: 12px 16px;
  font-size: 13px;
  line-height: 1.6;
}

/* 错误框 */
.error-box {
  background: linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%);
  border-radius: 8px;
  padding: 12px;
}

.error-header {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fca5a5;
  font-weight: 500;
  margin-bottom: 8px;
}

.retry-badge {
  background: rgba(255, 255, 255, 0.1);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 11px;
  color: #fca5a5;
}

.error-message {
  color: #fecaca;
  font-size: 12px;
  margin-bottom: 12px;
  word-break: break-word;
}

.retry-button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  padding: 6px 12px;
  color: white;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s;
}

.retry-button:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* Tool 卡片 */
.tool-card {
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 10px;
  overflow: hidden;
}

.tool-card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: #252525;
  border-bottom: 1px solid #333;
}

.tool-icon {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: linear-gradient(135deg, #059669 0%, #047857 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.tool-card-title {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 13px;
  font-weight: 600;
  color: #10b981;
}

.tool-status {
  margin-left: auto;
  font-size: 11px;
  padding: 3px 8px;
  border-radius: 4px;
  background: #374151;
  color: #9ca3af;
}

.tool-status.success {
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
}

.tool-status.error {
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
}

.tool-card-body,
.tool-card-result {
  padding: 12px 14px;
}

.tool-section-label {
  font-size: 11px;
  color: #6b7280;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.tool-code {
  margin: 0;
  padding: 10px;
  background: #0d0d0d;
  border-radius: 6px;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 11px;
  color: #9ca3af;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 200px;
  overflow-y: auto;
}

.tool-code.error {
  color: #f87171;
  background: rgba(239, 68, 68, 0.1);
}

.tool-card-result {
  border-top: 1px solid #333;
}

/* 文件工具卡片 - 工具信息布局 */
.tool-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.tool-name {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 13px;
  font-weight: 600;
  color: #10b981;
}

.tool-file-name {
  font-size: 12px;
  color: #9ca3af;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.file-content-wrapper {
  padding: 0;
}

.file-preview {
  position: relative;
  max-height: 300px;
  overflow: hidden;
}

.file-preview.collapsed {
  max-height: 120px;
}

.file-code {
  margin: 0;
  padding: 4px 8px;
  background: #0d0d0d;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  color: #d4d4d4;
  overflow-x: auto;
  overflow-y: auto;
  max-height: inherit;
}

.file-code.error {
  color: #f87171;
  background: rgba(239, 68, 68, 0.1);
}

.code-lines {
  display: table;
  width: 100%;
  border-collapse: collapse;
}

.code-line {
  display: table-row;
  line-height: 16px;
}

.line-num {
  display: table-cell;
  width: 32px;
  padding-right: 8px;
  color: #6b7280;
  text-align: right;
  user-select: none;
  opacity: 0.5;
  font-size: 11px;
  vertical-align: top;
  white-space: nowrap;
}

.line-content {
  display: table-cell;
  white-space: pre;
  vertical-align: top;
}

/* highlight.js 代码高亮颜色 */
.line-content :deep(.hljs-comment),
.line-content :deep(.hljs-quote) {
  color: #6a9955;
  font-style: italic;
}

.line-content :deep(.hljs-keyword),
.line-content :deep(.hljs-selector-tag),
.line-content :deep(.hljs-addition) {
  color: #c586c0;
}

.line-content :deep(.hljs-number),
.line-content :deep(.hljs-string),
.line-content :deep(.hljs-meta .hljs-meta-string),
.line-content :deep(.hljs-literal),
.line-content :deep(.hljs-doctag),
.line-content :deep(.hljs-regexp) {
  color: #ce9178;
}

.line-content :deep(.hljs-title),
.line-content :deep(.hljs-section),
.line-content :deep(.hljs-name),
.line-content :deep(.hljs-selector-id),
.line-content :deep(.hljs-selector-class) {
  color: #dcdcaa;
}

.line-content :deep(.hljs-attribute),
.line-content :deep(.hljs-attr),
.line-content :deep(.hljs-variable),
.line-content :deep(.hljs-template-variable),
.line-content :deep(.hljs-class .hljs-title),
.line-content :deep(.hljs-type) {
  color: #9cdcfe;
}

.line-content :deep(.hljs-symbol),
.line-content :deep(.hljs-bullet),
.line-content :deep(.hljs-subst),
.line-content :deep(.hljs-meta),
.line-content :deep(.hljs-meta .hljs-keyword),
.line-content :deep(.hljs-selector-attr),
.line-content :deep(.hljs-selector-pseudo),
.line-content :deep(.hljs-link) {
  color: #6a9955;
}

.line-content :deep(.hljs-built_in),
.line-content :deep(.hljs-deletion) {
  color: #ce9178;
}

.line-content :deep(.hljs-emphasis) {
  font-style: italic;
}

.line-content :deep(.hljs-strong) {
  font-weight: bold;
}

.line-content :deep(.hljs-formula),
.line-content :deep(.hljs-function) {
  color: #dcdcaa;
}

.line-content :deep(.hljs-params) {
  color: #9cdcfe;
}

.line-content :deep(.hljs-tag) {
  color: #569cd6;
}

.line-content :deep(.hljs-tag .hljs-attr) {
  color: #9cdcfe;
}

.line-content :deep(.hljs-tag .hljs-string) {
  color: #ce9178;
}

/* 滚动条样式 */
.file-code::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.file-code::-webkit-scrollbar-track {
  background: #1a1a1a;
}

.file-code::-webkit-scrollbar-thumb {
  background: #404040;
  border-radius: 4px;
}

.file-code::-webkit-scrollbar-thumb:hover {
  background: #505050;
}

.fade-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  background: linear-gradient(to bottom, transparent 0%, #0d0d0d 100%);
  pointer-events: none;
}

.file-toggle-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 14px;
  background: #1a1a1a;
  border: none;
  border-top: 1px solid #333;
  color: #9ca3af;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.15s;
}

.file-toggle-btn:hover {
  background: #252525;
}

.file-toggle-btn .line-count {
  margin-left: auto;
  color: #6b7280;
}

/* Markdown 样式 */
.message-body :deep(p) {
  margin: 0 0 12px 0;
}

.message-body :deep(p:last-child) {
  margin-bottom: 0;
}

.message-body :deep(h1),
.message-body :deep(h2),
.message-body :deep(h3) {
  margin: 16px 0 8px 0;
  font-weight: 600;
}

.message-body :deep(h1) { font-size: 1.4em; }
.message-body :deep(h2) { font-size: 1.2em; }
.message-body :deep(h3) { font-size: 1.1em; }

.message-body :deep(ul),
.message-body :deep(ol) {
  margin: 8px 0;
  padding-left: 20px;
}

.message-body :deep(li) {
  margin: 4px 0;
}

.message-body :deep(code) {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
}

.message-body :deep(pre) {
  background: #1a1a1a;
  border-radius: 8px;
  padding: 12px;
  margin: 12px 0;
  overflow-x: auto;
}

.message-body :deep(pre code) {
  background: transparent;
  padding: 0;
}

.message-body :deep(p code) {
  background: #3c3c3c;
  padding: 2px 6px;
  border-radius: 4px;
  color: #f472b6;
}

.message-body :deep(a) {
  color: #60a5fa;
  text-decoration: none;
}

.message-body :deep(a:hover) {
  text-decoration: underline;
}

.message-body :deep(blockquote) {
  margin: 12px 0;
  padding: 8px 12px;
  background: #333;
  border-left: 3px solid #60a5fa;
  color: #9ca3af;
}

.message-body :deep(blockquote p) {
  margin: 0;
}

/* 代码高亮 */
.message-body :deep(.hljs-keyword) { color: #c586c0; }
.message-body :deep(.hljs-string) { color: #ce9178; }
.message-body :deep(.hljs-number) { color: #b5cea8; }
.message-body :deep(.hljs-comment) { color: #6a9955; }
.message-body :deep(.hljs-function) { color: #dcdcaa; }
.message-body :deep(.hljs-variable) { color: #9cdcfe; }

/* Thinking 卡片 */
.thinking-card {
  background: linear-gradient(135deg, #1a1a2e 0%, #16162a 100%);
  border: 1px solid #2d2d44;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.1);
}

.thinking-card-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.15) 0%, rgba(99, 102, 241, 0.1) 100%);
  border-bottom: 1px solid #2d2d44;
}

.thinking-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  animation: brain-pulse 2s ease-in-out infinite;
}

.thinking-title {
  font-size: 14px;
  font-weight: 600;
  color: #a78bfa;
  letter-spacing: 0.5px;
}

.thinking-status {
  margin-left: auto;
  font-size: 12px;
  padding: 5px 12px;
  border-radius: 8px;
  background: rgba(139, 92, 246, 0.25);
  color: #c4b5fd;
  animation: status-pulse 1.5s ease-in-out infinite;
}

.thinking-status.done {
  background: rgba(16, 185, 129, 0.2);
  color: #34d399;
  animation: none;
}

.thinking-card-body {
  padding: 16px 20px;
  max-height: 400px;
  overflow-y: auto;
}

.thinking-content {
  font-size: 13px;
  line-height: 1.8;
  color: #b4b4c4;
}

/* Thinking 内容 Markdown 样式 */
.thinking-content :deep(p) {
  margin: 0 0 12px 0;
}

.thinking-content :deep(p:last-child) {
  margin-bottom: 0;
}

.thinking-content :deep(code) {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  background: rgba(139, 92, 246, 0.1);
  padding: 2px 6px;
  border-radius: 4px;
  color: #c4b5fd;
}

.thinking-content :deep(pre) {
  background: #0d0d1a;
  border-radius: 8px;
  padding: 12px;
  margin: 12px 0;
  overflow-x: auto;
}

.thinking-content :deep(pre code) {
  background: transparent;
  padding: 0;
}

.thinking-content :deep(ul),
.thinking-content :deep(ol) {
  margin: 8px 0;
  padding-left: 20px;
}

.thinking-content :deep(li) {
  margin: 4px 0;
}

.thinking-content :deep(strong) {
  color: #e0e0f0;
}

.thinking-content :deep(em) {
  color: #a0a0b0;
}

@keyframes brain-pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.08); opacity: 0.85; }
}

@keyframes status-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* Thinking 卡片滚动条 */
.thinking-card-body::-webkit-scrollbar {
  width: 6px;
}

.thinking-card-body::-webkit-scrollbar-track {
  background: #1a1a2e;
}

.thinking-card-body::-webkit-scrollbar-thumb {
  background: #3d3d5c;
  border-radius: 3px;
}

.thinking-card-body::-webkit-scrollbar-thumb:hover {
  background: #4d4d6c;
}
</style>
