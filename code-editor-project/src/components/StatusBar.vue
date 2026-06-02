<template>
  <footer class="status-bar">
    <div class="status-left">
      <!-- Built-in status items -->
      <div class="status-item" :class="{ 'status-error': !backendConnected }">
        <span class="status-dot" :class="{ 'status-dot-error': !backendConnected }"></span>
        <span>{{ statusMessage || backendStatusText }}</span>
      </div>
      <div class="status-item clickable" @click="goToLine" :title="$t('statusBar.goToLine')">
        <span>{{ $t('editor.line') }} {{ line }}, {{ $t('editor.column') }} {{ column }}</span>
      </div>
      <div class="status-item">
        <span>{{ lines }} {{ $t('editor.lines') }}</span>
      </div>
      <!-- Dynamic extension status items (left) -->
      <div
        v-for="item in leftExtensionItems"
        :key="item.id"
        class="status-item extension-item"
        :class="{ clickable: item.command, disabled: !item.enabled }"
        :style="getItemStyle(item)"
        :title="item.tooltip"
        @click="handleItemClick(item)"
      >
        <span v-html="renderItemText(item.text)"></span>
      </div>
    </div>
    <div class="status-right">
      <!-- Dynamic extension status items (right) -->
      <div
        v-for="item in rightExtensionItems"
        :key="item.id"
        class="status-item extension-item"
        :class="{ clickable: item.command, disabled: !item.enabled }"
        :style="getItemStyle(item)"
        :title="item.tooltip"
        @click="handleItemClick(item)"
      >
        <span v-html="renderItemText(item.text)"></span>
      </div>
      <!-- Language selector -->
      <div class="status-item clickable" @click="showLanguageSelector" :title="$t('statusBar.selectLanguage')">
        <span>{{ languageDisplay }}</span>
      </div>
      <!-- Encoding selector -->
      <div class="status-item clickable" @click="showEncodingSelector" :title="$t('statusBar.selectEncoding')">
        <span>{{ encoding }}</span>
      </div>
      <!-- Line ending selector -->
      <div class="status-item clickable" @click="toggleLineEnding" :title="$t('statusBar.selectLineEnding')">
        <span>{{ lineEnding }}</span>
      </div>
      <!-- Theme selector -->
      <div class="status-item clickable" @click="openThemePicker" :title="$t('statusBar.selectTheme')">
        <span>{{ themeDisplay }}</span>
      </div>
      <!-- Indent mode -->
      <div class="status-item clickable" @click="toggleIndentMode" :title="$t('statusBar.selectIndentMode')">
        <span>{{ indentModeDisplay }}</span>
      </div>
    </div>

    <!-- Language Selector Dropdown -->
    <div v-if="languageSelectorVisible" class="status-dropdown language-dropdown" ref="languageDropdown">
      <div class="dropdown-header">{{ $t('statusBar.selectLanguage') }}</div>
      <div class="dropdown-search">
        <input
          type="text"
          v-model="languageSearch"
          :placeholder="$t('statusBar.searchLanguage')"
          ref="languageSearchInput"
        />
      </div>
      <div class="dropdown-list">
        <div
          v-for="lang in filteredLanguages"
          :key="lang.id"
          class="dropdown-item"
          :class="{ active: lang.id === language }"
          @click="selectLanguage(lang.id)"
        >
          {{ lang.name }}
        </div>
      </div>
    </div>

    <!-- Encoding Selector Dropdown -->
    <div v-if="encodingSelectorVisible" class="status-dropdown encoding-dropdown" ref="encodingDropdown">
      <div class="dropdown-header">{{ $t('statusBar.selectEncoding') }}</div>
      <div class="dropdown-list">
        <div
          v-for="enc in encodings"
          :key="enc"
          class="dropdown-item"
          :class="{ active: enc === encoding }"
          @click="selectEncoding(enc)"
        >
          {{ enc }}
        </div>
      </div>
    </div>
  </footer>
</template>

<script>
import { StatusBarRegistry, StatusBarAlignment } from '../extensions/registries/StatusBarRegistry';
import { CommandRegistry } from '../extensions/registries/CommandRegistry';
import healthService from '../services/healthService';

export default {
  name: 'StatusBar',

  props: {
    line: {
      type: Number,
      default: 1
    },
    column: {
      type: Number,
      default: 1
    },
    language: {
      type: String,
      default: 'plaintext'
    },
    lines: {
      type: Number,
      default: 1
    },
    theme: {
      type: String,
      default: 'oneDark'
    },
    tabSize: {
      type: Number,
      default: 2
    }
  },

  data() {
    return {
      extensionItems: [],
      statusMessage: '',
      backendConnected: false,
      backendChecking: false,
      healthCheckInterval: null,
      encoding: 'UTF-8',
      lineEnding: 'LF',
      indentMode: 'spaces', // 'spaces' or 'tabs'
      languageSelectorVisible: false,
      encodingSelectorVisible: false,
      languageSearch: '',
      encodings: ['UTF-8', 'UTF-16', 'GBK', 'GB2312', 'ISO-8859-1', 'Windows-1252'],
      languages: [
        { id: 'plaintext', name: 'Plain Text' },
        { id: 'javascript', name: 'JavaScript' },
        { id: 'typescript', name: 'TypeScript' },
        { id: 'vue', name: 'Vue' },
        { id: 'html', name: 'HTML' },
        { id: 'css', name: 'CSS' },
        { id: 'scss', name: 'SCSS' },
        { id: 'less', name: 'Less' },
        { id: 'json', name: 'JSON' },
        { id: 'markdown', name: 'Markdown' },
        { id: 'python', name: 'Python' },
        { id: 'java', name: 'Java' },
        { id: 'go', name: 'Go' },
        { id: 'rust', name: 'Rust' },
        { id: 'c', name: 'C' },
        { id: 'cpp', name: 'C++' },
        { id: 'csharp', name: 'C#' },
        { id: 'php', name: 'PHP' },
        { id: 'ruby', name: 'Ruby' },
        { id: 'swift', name: 'Swift' },
        { id: 'kotlin', name: 'Kotlin' },
        { id: 'shell', name: 'Shell Script' },
        { id: 'yaml', name: 'YAML' },
        { id: 'xml', name: 'XML' },
        { id: 'sql', name: 'SQL' },
        { id: 'dockerfile', name: 'Dockerfile' }
      ]
    };
  },

  computed: {
    languageDisplay() {
      const lang = this.languages.find(l => l.id === this.language);
      return lang ? lang.name : this.language;
    },

    themeDisplay() {
      const themeMap = {
        oneDark: 'One Dark',
        dracula: 'Dracula',
        light: 'Light',
        monokai: 'Monokai',
        github: 'GitHub Dark',
        highContrast: 'High Contrast'
      };
      return themeMap[this.theme] || this.theme;
    },

    indentModeDisplay() {
      if (this.indentMode === 'tabs') {
        return `Tab: ${this.tabSize}`;
      }
      return `${this.$t('editor.spaces')}: ${this.tabSize}`;
    },

    backendStatusText() {
      if (this.backendChecking) {
        return this.$t('statusBar.connecting');
      }
      return this.backendConnected ? this.$t('statusBar.ready') : this.$t('statusBar.disconnected');
    },

    leftExtensionItems() {
      return this.extensionItems.filter(
        item => item.alignment === StatusBarAlignment.Left && item.visible
      );
    },

    rightExtensionItems() {
      return this.extensionItems.filter(
        item => item.alignment === StatusBarAlignment.Right && item.visible
      );
    },

    filteredLanguages() {
      if (!this.languageSearch) {
        return this.languages;
      }
      const search = this.languageSearch.toLowerCase();
      return this.languages.filter(lang =>
        lang.name.toLowerCase().includes(search) ||
        lang.id.toLowerCase().includes(search)
      );
    }
  },

  created() {
    // Load initial items
    this.loadExtensionItems();

    // Check backend status
    this.checkBackendStatus();
    // Periodic health check every 30 seconds
    this.healthCheckInterval = setInterval(() => {
      this.checkBackendStatus();
    }, 30000);

    // Listen for status bar changes
    StatusBarRegistry.onDidChange(() => {
      this.loadExtensionItems();
    });

    StatusBarRegistry.onDidAddItem(() => {
      this.loadExtensionItems();
    });

    StatusBarRegistry.onDidRemoveItem(() => {
      this.loadExtensionItems();
    });

    // Listen for status messages from event bus
    if (this.$eventBus) {
      this.$eventBus.$on('status-message', this.handleStatusMessage);
    }

    // Close dropdowns when clicking outside
    document.addEventListener('click', this.handleDocumentClick);
  },

  beforeDestroy() {
    // Clear health check interval
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    if (this.$eventBus) {
      this.$eventBus.$off('status-message', this.handleStatusMessage);
    }
    document.removeEventListener('click', this.handleDocumentClick);
  },

  methods: {
    loadExtensionItems() {
      this.extensionItems = StatusBarRegistry.getItems().map(item => item.toJSON());
    },

    async checkBackendStatus() {
      this.backendChecking = true;
      try {
        // 使用 ping 接口检测后端状态
        this.backendConnected = await healthService.ping();
      } catch (error) {
        this.backendConnected = false;
      } finally {
        this.backendChecking = false;
      }
    },

    getItemStyle(item) {
      const style = {};
      if (item.color) {
        style.color = item.color;
      }
      if (item.backgroundColor) {
        style.backgroundColor = item.backgroundColor;
      }
      return style;
    },

    renderItemText(text) {
      if (!text) return '';

      // Support $(icon) syntax for codicons
      return text.replace(/\$\(([^)]+)\)/g, (match, icon) => {
        return `<span class="codicon codicon-${icon}"></span>`;
      });
    },

    handleItemClick(item) {
      if (!item.enabled || !item.command) return;

      const args = item.arguments || [];
      CommandRegistry.executeCommand(item.command, ...args);
    },

    handleStatusMessage({ message, timeout }) {
      this.statusMessage = message;

      if (timeout) {
        setTimeout(() => {
          this.statusMessage = '';
        }, timeout);
      }
    },

    goToLine() {
      if (this.$eventBus) {
        this.$eventBus.$emit('goto-line');
      }
    },

    showLanguageSelector(event) {
      event.stopPropagation();
      this.languageSelectorVisible = !this.languageSelectorVisible;
      this.encodingSelectorVisible = false;
      this.languageSearch = '';

      if (this.languageSelectorVisible) {
        this.$nextTick(() => {
          if (this.$refs.languageSearchInput) {
            this.$refs.languageSearchInput.focus();
          }
        });
      }
    },

    showEncodingSelector(event) {
      event.stopPropagation();
      this.encodingSelectorVisible = !this.encodingSelectorVisible;
      this.languageSelectorVisible = false;
    },

    selectLanguage(langId) {
      this.languageSelectorVisible = false;

      // Emit event to change language
      if (this.$eventBus) {
        this.$eventBus.$emit('change-language', langId);
      }

      // Also update Monaco model if available
      if (window.monaco) {
        const models = window.monaco.editor.getModels();
        const activeModel = models[0]; // Simplified - should get actual active model
        if (activeModel) {
          window.monaco.editor.setModelLanguage(activeModel, langId);
        }
      }
    },

    selectEncoding(enc) {
      this.encoding = enc;
      this.encodingSelectorVisible = false;

      // Store in settings
      if (this.$eventBus) {
        this.$eventBus.$emit('status-message', {
          message: `${this.$t('statusBar.encodingChanged')}: ${enc}`,
          timeout: 2000
        });
      }
    },

    toggleLineEnding() {
      this.lineEnding = this.lineEnding === 'LF' ? 'CRLF' : 'LF';

      if (this.$eventBus) {
        this.$eventBus.$emit('status-message', {
          message: `${this.$t('statusBar.lineEndingChanged')}: ${this.lineEnding}`,
          timeout: 2000
        });
      }
    },

    toggleIndentMode() {
      this.indentMode = this.indentMode === 'spaces' ? 'tabs' : 'spaces';

      if (this.$eventBus) {
        this.$eventBus.$emit('status-message', {
          message: `${this.$t('statusBar.indentModeChanged')}: ${this.indentModeDisplay}`,
          timeout: 2000
        });
      }
    },

    openThemePicker() {
      if (this.$eventBus) {
        this.$eventBus.$emit('open-themes-picker');
      }
    },

    openSettings() {
      if (this.$eventBus) {
        this.$eventBus.$emit('open-settings-tab');
      }
    },

    handleDocumentClick(event) {
      // Close dropdowns when clicking outside
      if (this.languageSelectorVisible && this.$refs.languageDropdown) {
        if (!this.$refs.languageDropdown.contains(event.target)) {
          this.languageSelectorVisible = false;
        }
      }
      if (this.encodingSelectorVisible && this.$refs.encodingDropdown) {
        if (!this.$refs.encodingDropdown.contains(event.target)) {
          this.encodingSelectorVisible = false;
        }
      }
    }
  }
};
</script>

<style scoped>
.status-bar {
  height: 24px;
  background: var(--bg-secondary);
  border-top: 1px solid var(--border-primary);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  font-size: 12px;
  color: var(--text-secondary);
  flex-shrink: 0;
  position: relative;
}

.status-left,
.status-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.status-item.clickable {
  cursor: pointer;
  transition: background 0.15s ease;
  padding: 0 4px;
  border-radius: 2px;
}

.status-item.clickable:hover {
  background: var(--bg-hover);
}

.status-item.disabled {
  opacity: 0.5;
  cursor: default;
}

.status-item.extension-item {
  padding: 0 6px;
  border-radius: 2px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent-success);
  box-shadow: 0 0 8px rgba(152, 195, 121, 0.5);
  transition: background 0.3s ease, box-shadow 0.3s ease;
}

.status-dot-error {
  background: var(--accent-error, #e06c75);
  box-shadow: 0 0 8px rgba(224, 108, 117, 0.5);
}

.status-error {
  color: var(--accent-error, #e06c75);
}

/* Codicon support */
:deep(.codicon) {
  font-family: 'codicon';
  font-size: 14px;
  width: 14px;
  height: 14px;
  display: inline-block;
}

/* Dropdown styles */
.status-dropdown {
  position: absolute;
  bottom: 28px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  min-width: 200px;
  max-height: 300px;
  overflow: hidden;
  z-index: 1000;
}

.language-dropdown {
  left: 50%;
  transform: translateX(-50%);
  min-width: 240px;
}

.encoding-dropdown {
  right: 120px;
}

.dropdown-header {
  padding: 8px 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid var(--border-primary);
  background: var(--bg-tertiary);
}

.dropdown-search {
  padding: 8px;
  border-bottom: 1px solid var(--border-primary);
}

.dropdown-search input {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 12px;
  outline: none;
}

.dropdown-search input:focus {
  border-color: var(--accent-primary);
}

.dropdown-list {
  max-height: 220px;
  overflow-y: auto;
}

.dropdown-item {
  padding: 6px 12px;
  cursor: pointer;
  font-size: 12px;
  color: var(--text-primary);
  transition: background 0.1s ease;
}

.dropdown-item:hover {
  background: var(--bg-hover);
}

.dropdown-item.active {
  background: var(--accent-primary);
  color: var(--bg-secondary);
}

.dropdown-list::-webkit-scrollbar {
  width: 8px;
}

.dropdown-list::-webkit-scrollbar-track {
  background: var(--bg-tertiary);
}

.dropdown-list::-webkit-scrollbar-thumb {
  background: var(--border-secondary);
  border-radius: 4px;
}

.dropdown-list::-webkit-scrollbar-thumb:hover {
  background: var(--text-secondary);
}
</style>