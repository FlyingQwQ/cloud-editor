<template>
  <div class="diff-viewer-panel">
    <!-- 头部 -->
    <div class="diff-header">
      <div class="file-info">
        <span class="file-status" :class="fileStatus" v-if="fileStatus">{{ statusLabel }}</span>
        <span class="file-path">{{ displayPath }}</span>
      </div>
      <div class="diff-actions">
        <button @click="toggleLayout" class="action-btn" :title="isSideBySide ? '切换为内联视图' : '切换为并排视图'">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <line x1="12" y1="3" x2="12" y2="21"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- 加载中 -->
    <div v-if="isLoading" class="loading-state">
      <div class="spinner"></div>
      <p>加载差异中...</p>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="error-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <p class="title">加载失败</p>
      <p class="hint">{{ error }}</p>
    </div>

    <!-- 二进制文件 -->
    <div v-else-if="isBinaryFile" class="binary-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
      </svg>
      <p class="title">二进制文件</p>
      <p class="hint">无法显示二进制文件的差异</p>
    </div>

    <!-- 无文件 -->
    <div v-else-if="!filePath" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="18" cy="18" r="3"/>
        <circle cx="6" cy="6" r="3"/>
        <path d="M13 6h3a2 2 0 0 1 2 2v7"/>
        <line x1="6" y1="9" x2="6" y2="21"/>
      </svg>
      <p class="title">未选择文件</p>
      <p class="hint">从提交中选择文件以查看差异</p>
    </div>

    <!-- 差异编辑器 -->
    <div v-else class="diff-container" ref="diffContainer"></div>
  </div>
</template>

<script>
import gitService from '../services/gitService.js';

// Monaco is loaded by the host app and available on window.monaco
const monaco = window.monaco;

// Host modules accessed via sandbox
function getHostModules() {
  const sandbox = window.__pluginSandbox || {};
  return {
    store: sandbox.store,
    api: sandbox.api,
    eventBus: sandbox.eventBus
  };
}

// Theme functions - use sandbox api.themes for Monaco theme access
function getMonacoThemeName() {
  // Try to get theme name from sandbox api.themes
  const sandbox = window.__pluginSandbox || {};
  if (sandbox.api && sandbox.api.themes) {
    const activeTheme = sandbox.api.themes.getActiveTheme();
    if (activeTheme && activeTheme.monacoTheme) {
      return activeTheme.monacoTheme;
    }
  }
  // Default to vs-dark for dark theme editors
  return 'vs-dark';
}

function registerMonacoThemes() {
  // Themes are managed by the host app's theme system
}

export default {
  name: 'DiffViewerPanel',

  props: {
    commitHash: {
      type: String,
      default: null
    },
    filePath: {
      type: String,
      default: null
    }
  },

  data() {
    return {
      diffEditor: null,
      originalModel: null,
      modifiedModel: null,
      isSideBySide: true,
      isInitializing: false,
      themesRegistered: false,
      themeChangeDisposable: null,
      // 本地状态，每个面板实例独立
      diffData: null,
      isLoading: false,
      error: null
    };
  },

  computed: {
    displayPath() {
      if (this.filePath) {
        return this.filePath;
      }
      return 'Git 差异';
    },

    fileStatus() {
      return this.diffData?.status || null;
    },

    statusLabel() {
      const labels = {
        added: '新增',
        modified: '修改',
        deleted: '删除',
        renamed: '重命名'
      };
      return labels[this.fileStatus] || this.fileStatus;
    },

    isBinaryFile() {
      return this.diffData?.binary ?? this.diffData?.isBinary ?? false;
    }
  },

  watch: {
    // 监听 props 变化重新加载差异
    filePath: {
      handler(newPath, oldPath) {
        if (newPath && newPath !== oldPath) {
          this.loadDiff();
        }
      },
      immediate: false
    },
    commitHash: {
      handler(newHash, oldHash) {
        if (newHash && newHash !== oldHash && this.filePath) {
          this.loadDiff();
        }
      },
      immediate: false
    }
  },

  mounted() {
    // 挂载时加载差异数据
    if (this.commitHash && this.filePath) {
      this.loadDiff();
    }

    // 延迟初始化确保容器可见
    this.$nextTick(() => {
      setTimeout(() => this.initDiffEditor(), 50);
    });

    // 设置可见性观察器
    this.setupVisibilityObserver();

    // 监听主题变化
    this.setupThemeChangeListener();

    // 设置交叉观察器
    this.setupIntersectionObserver();
  },

  beforeDestroy() {
    this.disposeEditor();
    if (this._visibilityObserver) {
      this._visibilityObserver.disconnect();
    }
    if (this._intersectionObserver) {
      this._intersectionObserver.disconnect();
    }
    if (this.themeChangeDisposable) {
      this.themeChangeDisposable.dispose();
      this.themeChangeDisposable = null;
    }
  },

  methods: {
    setupIntersectionObserver() {
      if (!window.IntersectionObserver) return;

      this._intersectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && this.diffEditor) {
            this.$nextTick(() => {
              this.diffEditor.layout();
            });
          }
        });
      }, { threshold: 0.1 });

      if (this.$el) {
        this._intersectionObserver.observe(this.$el);
      }
    },

    async loadDiff() {
      if (!this.commitHash || !this.filePath) return;

      this.isLoading = true;
      this.error = null;

      try {
        // Get store from plugin sandbox
        const hostModules = getHostModules();
        const store = hostModules.store;

        if (!store) {
          throw new Error('Store 不可用');
        }

        const rootPath = store.getters.rootPath;
        if (!rootPath) {
          throw new Error('未打开工作区');
        }

        // 直接调用 gitService API
        const response = await gitService.getDiff(rootPath, this.commitHash, this.filePath);

        if (response && response.success) {
          this.diffData = response.data;

          // 更新编辑器
          if (this.diffData && !this.isBinaryFile) {
            this.$nextTick(() => {
              this.updateDiffContent(this.diffData);
            });
          }
        } else {
          throw new Error(response?.error || '加载差异失败');
        }
      } catch (err) {
        console.error('加载差异失败:', err);
        this.error = err.message || '加载差异失败';
      } finally {
        this.isLoading = false;
      }
    },

    setupVisibilityObserver() {
      const container = this.$refs.diffContainer;
      if (!container) return;

      if (window.ResizeObserver) {
        this._visibilityObserver = new ResizeObserver(() => {
          if (container.offsetWidth > 0 && container.offsetHeight > 0 && !this.diffEditor && !this.isInitializing) {
            this.initDiffEditor();
          }
        });
        this._visibilityObserver.observe(container);
      }
    },

    initDiffEditor() {
      if (this.isInitializing || this.diffEditor) return;

      const container = this.$refs.diffContainer;
      if (!container) return;

      if (container.offsetWidth === 0 || container.offsetHeight === 0) {
        setTimeout(() => this.initDiffEditor(), 100);
        return;
      }

      this.isInitializing = true;

      this.registerThemes();

      const themeName = this.getThemeName();

      this.diffEditor = monaco.editor.createDiffEditor(container, {
        theme: themeName,
        readOnly: true,
        renderSideBySide: this.isSideBySide,
        enableSplitViewResizing: true,
        automaticLayout: true,
        scrollBeyondLastLine: false,
        minimap: { enabled: true },
        renderOverviewRuler: true,
        diffWordWrap: 'on',
        originalEditable: false,
        renderIndicators: true,
        renderMarginRevertIcon: false,
        ignoreTrimWhitespace: false,
        renderLineHighlight: 'all',
        folding: true,
        glyphMargin: true,
        fontSize: 13,
        fontFamily: "'JetBrains Mono', Consolas, monospace"
      });

      this.isInitializing = false;

      if (this.$eventBus) {
        this.$eventBus.$emit('git-diff-editor-ready', this.diffEditor);
      }

      if (this.diffData && !this.isBinaryFile) {
        this.updateDiffContent(this.diffData);
      }
    },

    updateDiffContent(diff) {
      if (this.isInitializing) {
        setTimeout(() => this.updateDiffContent(diff), 50);
        return;
      }

      if (!this.diffEditor) {
        this.initDiffEditor();
        return;
      }

      if (!this.diffEditor) return;

      if (this.originalModel) {
        this.originalModel.dispose();
        this.originalModel = null;
      }
      if (this.modifiedModel) {
        this.modifiedModel.dispose();
        this.modifiedModel = null;
      }

      const language = this.getLanguage(diff.filePath, diff.language);

      const isBinary = diff?.binary ?? diff?.isBinary ?? false;

      this.originalModel = monaco.editor.createModel(
        isBinary ? '' : (diff.oldContent || ''),
        language
      );

      this.modifiedModel = monaco.editor.createModel(
        isBinary ? '' : (diff.newContent || ''),
        language
      );

      this.diffEditor.setModel({
        original: this.originalModel,
        modified: this.modifiedModel
      });
    },

    getLanguage(filePath, detectedLanguage) {
      if (detectedLanguage) return detectedLanguage;

      const ext = filePath.split('.').pop()?.toLowerCase();
      const langMap = {
        js: 'javascript',
        jsx: 'javascript',
        ts: 'typescript',
        tsx: 'typescript',
        vue: 'vue',
        html: 'html',
        htm: 'html',
        css: 'css',
        scss: 'scss',
        sass: 'scss',
        less: 'less',
        json: 'json',
        md: 'markdown',
        py: 'python',
        java: 'java',
        go: 'go',
        rs: 'rust',
        c: 'c',
        cpp: 'cpp',
        h: 'c',
        hpp: 'cpp',
        sh: 'shell',
        bash: 'shell',
        yml: 'yaml',
        yaml: 'yaml',
        xml: 'xml',
        sql: 'sql',
        rb: 'ruby',
        php: 'php',
        swift: 'swift',
        kt: 'kotlin',
        scala: 'scala',
        lua: 'lua',
        r: 'r'
      };
      return langMap[ext] || 'plaintext';
    },

    getThemeName() {
      const sandbox = window.__pluginSandbox || {};
      if (sandbox.api && sandbox.api.themes) {
        const activeTheme = sandbox.api.themes.getActiveTheme();
        if (activeTheme && activeTheme.monacoTheme) {
          return activeTheme.monacoTheme;
        }
        if (activeTheme && activeTheme.id) {
          return activeTheme.id;
        }
      }
      return 'vs-dark';
    },

    setupThemeChangeListener() {
      const sandbox = window.__pluginSandbox || {};
      if (sandbox.api && sandbox.api.themes) {
        this.themeChangeDisposable = sandbox.api.themes.onDidChangeActiveTheme((event) => {
          if (this.diffEditor && event.newTheme) {
            try {
              const monacoThemeName = event.newTheme.monacoTheme || event.newTheme.id || 'vs-dark';
              monaco.editor.setTheme(monacoThemeName);
            } catch (e) {
              console.warn('应用主题到差异编辑器失败:', e);
            }
          }
        });
      }
    },

    registerThemes() {
      if (this.themesRegistered) return;
      registerMonacoThemes(monaco);
      this.themesRegistered = true;
    },

    toggleLayout() {
      this.isSideBySide = !this.isSideBySide;
      if (this.diffEditor) {
        this.diffEditor.updateOptions({
          renderSideBySide: this.isSideBySide
        });
      }
    },

    disposeEditor() {
      if (this.originalModel) {
        this.originalModel.dispose();
        this.originalModel = null;
      }
      if (this.modifiedModel) {
        this.modifiedModel.dispose();
        this.modifiedModel = null;
      }
      if (this.diffEditor) {
        this.diffEditor.dispose();
        this.diffEditor = null;
      }
    },

    refresh() {
      if (!this.diffEditor) {
        this.initDiffEditor();
        return;
      }
      this.diffEditor.layout();
    }
  }
};
</script>

<style scoped>
.diff-viewer-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-primary, #1e1e1e);
}

/* 头部 */
.diff-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--bg-secondary, #252526);
  border-bottom: 1px solid var(--border-primary, #3c3c3c);
}

.file-info {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
}

.file-status {
  font-size: 10px;
  font-weight: bold;
  padding: 2px 6px;
  border-radius: 3px;
  text-transform: uppercase;
}

.file-status.added {
  background: var(--accent-success, #28a745);
  color: white;
}

.file-status.modified {
  background: var(--accent-primary, #007acc);
  color: white;
}

.file-status.deleted {
  background: var(--accent-error, #f44336);
  color: white;
}

.file-status.renamed {
  background: var(--accent-purple, #6f42c1);
  color: white;
}

.file-path {
  font-size: 13px;
  color: var(--text-primary, #cccccc);
  overflow: hidden;
  text-overflow: ellipsis;
}

.diff-actions {
  display: flex;
  gap: 4px;
}

.action-btn {
  padding: 4px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--text-secondary, #888);
  border-radius: 3px;
}

.action-btn:hover {
  background: var(--bg-hover, #3c3c3c);
  color: var(--text-primary, #cccccc);
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.spinner {
  width: 24px;
  height: 24px;
  border: 2px solid var(--border-secondary, #555);
  border-top-color: var(--accent-primary, #007acc);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-state p {
  margin-top: 12px;
  color: var(--text-secondary, #888);
  font-size: 13px;
}

/* 错误状态 */
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px;
}

.error-state svg {
  color: var(--accent-error, #f44336);
  margin-bottom: 16px;
}

.error-state .title {
  font-size: 14px;
  color: var(--text-secondary, #888);
  margin: 0;
}

.error-state .hint {
  font-size: 12px;
  color: var(--text-tertiary, #666);
  margin-top: 8px;
  text-align: center;
}

/* 二进制状态 */
.binary-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px;
}

.binary-state svg {
  color: var(--text-tertiary, #555);
  margin-bottom: 16px;
}

.binary-state .title {
  font-size: 14px;
  color: var(--text-secondary, #888);
  margin: 0;
}

.binary-state .hint {
  font-size: 12px;
  color: var(--text-tertiary, #666);
  margin-top: 8px;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px;
}

.empty-state svg {
  color: var(--text-tertiary, #555);
  margin-bottom: 16px;
}

.empty-state .title {
  font-size: 14px;
  color: var(--text-secondary, #888);
  margin: 0;
}

.empty-state .hint {
  font-size: 12px;
  color: var(--text-tertiary, #666);
  margin-top: 8px;
}

/* 差异容器 */
.diff-container {
  flex: 1;
  overflow: hidden;
}
</style>