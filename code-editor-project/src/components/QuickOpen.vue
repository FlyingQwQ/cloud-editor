<template>
  <div class="quick-open-overlay" v-if="visible" @click.self="close">
    <div class="quick-open">
      <div class="quick-open-input-wrapper">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/>
          <path d="M21 21l-4.35-4.35"/>
        </svg>
        <input
          ref="input"
          type="text"
          v-model="query"
          :placeholder="$t('quickOpen.placeholder')"
          class="quick-open-input"
          @keydown="handleKeydown"
        />
        <div v-if="loading" class="loading-spinner"></div>
      </div>

      <div class="quick-open-content" v-if="filteredFiles.length > 0">
        <div
          v-for="(file, index) in filteredFiles"
          :key="file.path"
          class="quick-open-item"
          :class="{ selected: selectedIndex === index }"
          @click="selectFile(file)"
          @mouseenter="selectedIndex = index"
        >
          <div class="file-icon" :class="getFileClass(file.path)">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
          </div>
          <div class="file-info">
            <span class="file-name" v-html="highlightMatches(file.name)"></span>
            <span class="file-path">{{ getRelativePath(file.path) }}</span>
          </div>
        </div>
      </div>

      <div class="quick-open-empty" v-else-if="query && !loading">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="11" cy="11" r="8"/>
          <path d="M21 21l-4.35-4.35"/>
        </svg>
        <p>{{ $t('quickOpen.noResults') }}</p>
      </div>

      <div class="quick-open-footer">
        <div class="footer-hint">
          <kbd class="key small">↑↓</kbd> Navigate
        </div>
        <div class="footer-hint">
          <kbd class="key small">Enter</kbd> Open
        </div>
        <div class="footer-hint">
          <kbd class="key small">Esc</kbd> Close
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters } from 'vuex';
import fsService from '../services/fsService';

let debounceTimer = null;

export default {
  name: 'QuickOpen',

  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },

  data() {
    return {
      query: '',
      selectedIndex: 0,
      loading: false,
      searchResults: [],
      useBackendSearch: true
    };
  },

  computed: {
    ...mapGetters(['fileTree', 'rootPath', 'hasOpenFolder']),

    allFiles() {
      return this.flattenFileTree(this.fileTree);
    },

    filteredFiles() {
      if (this.loading) {
        return [];
      }

      if (this.searchResults.length > 0) {
        return this.searchResults;
      }

      const query = this.query.toLowerCase().trim();
      if (!query) {
        return this.allFiles.slice(0, 50);
      }

      return this.allFiles
        .filter(file => {
          const nameMatch = file.name.toLowerCase().includes(query);
          const relativePath = this.getRelativePath(file.path).toLowerCase();
          const pathMatch = relativePath.includes(query);
          const fuzzyNameMatch = this.fuzzyMatch(query, file.name.toLowerCase());
          const fuzzyPathMatch = this.fuzzyMatch(query, relativePath);
          return nameMatch || pathMatch || fuzzyNameMatch || fuzzyPathMatch;
        })
        .slice(0, 50);
    }
  },

  watch: {
    visible(newVal) {
      if (newVal) {
        this.query = '';
        this.selectedIndex = 0;
        this.searchResults = [];
        this.$nextTick(() => {
          this.$refs.input?.focus();
        });
      }
    },

    query(newVal) {
      this.selectedIndex = 0;
      this.debouncedSearch(newVal);
    }
  },

  methods: {
    close() {
      this.$emit('close');
    },

    debouncedSearch(query) {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }

      debounceTimer = setTimeout(() => {
        this.performSearch(query);
      }, 150);
    },

    async performSearch(query) {
      const trimmedQuery = query.toLowerCase().trim();

      if (!trimmedQuery || !this.hasOpenFolder || !this.rootPath) {
        this.searchResults = [];
        return;
      }

      if (this.useBackendSearch) {
        this.loading = true;
        try {
          const response = await fsService.searchFiles(this.rootPath, trimmedQuery, 50);
          if (response.success && response.data) {
            this.searchResults = response.data.map(file => ({
              name: file.name,
              path: file.path,
              score: file.score || 1
            }));
          } else {
            this.searchResults = [];
          }
        } catch (err) {
          console.warn('Backend search failed, falling back to local search:', err);
          this.useBackendSearch = false;
          this.searchResults = [];
        } finally {
          this.loading = false;
        }
      }
    },

    handleKeydown(event) {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          this.selectedIndex = (this.selectedIndex + 1) % this.filteredFiles.length;
          break;

        case 'ArrowUp':
          event.preventDefault();
          this.selectedIndex = (this.selectedIndex - 1 + this.filteredFiles.length) % this.filteredFiles.length;
          break;

        case 'Enter':
          event.preventDefault();
          if (this.filteredFiles[this.selectedIndex]) {
            this.selectFile(this.filteredFiles[this.selectedIndex]);
          }
          break;

        case 'Escape':
          event.preventDefault();
          this.close();
          break;
      }
    },

    selectFile(file) {
      this.$emit('file-select', file.path);
      this.close();
    },

    flattenFileTree(nodes, result = []) {
      if (!nodes) return result;

      for (const node of nodes) {
        if (node.type === 'file') {
          result.push({
            name: node.name,
            path: node.path
          });
        }
        if (node.children) {
          this.flattenFileTree(node.children, result);
        }
      }

      return result;
    },

    getRelativePath(path) {
      if (!this.rootPath || !path) return path;
      return path.replace(this.rootPath, '').replace(/^[\/\\]/, '');
    },

    getFileClass(path) {
      const ext = path.split('.').pop().toLowerCase();
      const iconMap = {
        js: 'file-js',
        jsx: 'file-react',
        ts: 'file-ts',
        tsx: 'file-react',
        vue: 'file-vue',
        html: 'file-html',
        css: 'file-css',
        scss: 'file-sass',
        json: 'file-json',
        md: 'file-md',
        py: 'file-py',
        java: 'file-java',
        go: 'file-go',
        rs: 'file-rust',
        c: 'file-c',
        cpp: 'file-cpp'
      };
      return iconMap[ext] || 'file-default';
    },

    fuzzyMatch(query, target) {
      let queryIndex = 0;
      for (let i = 0; i < target.length && queryIndex < query.length; i++) {
        if (target[i] === query[queryIndex]) {
          queryIndex++;
        }
      }
      return queryIndex === query.length;
    },

    highlightMatches(text) {
      const query = this.query.toLowerCase().trim();
      if (!query) return text;

      const lowerText = text.toLowerCase();
      const startIndex = lowerText.indexOf(query);

      if (startIndex === -1) {
        return text;
      }

      const endIndex = startIndex + query.length;
      return (
        text.slice(0, startIndex) +
        '<span class="match-highlight">' +
        text.slice(startIndex, endIndex) +
        '</span>' +
        text.slice(endIndex)
      );
    }
  }
};
</script>

<style scoped>
.quick-open-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 15vh;
  z-index: 1000;
}

.quick-open {
  background: var(--bg-secondary);
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  width: 100%;
  max-width: 600px;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.quick-open-input-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-primary);
}

.quick-open-input-wrapper svg {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.quick-open-input {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 14px;
  outline: none;
}

.quick-open-input::placeholder {
  color: var(--text-tertiary);
}

.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--border-secondary);
  border-top-color: var(--accent-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  flex-shrink: 0;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.quick-open-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.quick-open-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px;
  cursor: pointer;
  transition: background 0.1s ease;
}

.quick-open-item:hover,
.quick-open-item.selected {
  background: var(--bg-hover);
}

.quick-open-item.selected {
  background: rgba(97, 175, 239, 0.15);
}

.file-icon {
  flex-shrink: 0;
  color: var(--text-secondary);
}

.file-info {
  flex: 1;
  min-width: 0;
}

.file-name {
  display: block;
  font-size: 13px;
  color: var(--text-primary);
}

.file-name :deep(.match-highlight) {
  color: var(--accent-primary);
  font-weight: 600;
}

.file-path {
  display: block;
  font-size: 11px;
  color: var(--text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-open-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px;
  color: var(--text-secondary);
}

.quick-open-empty svg {
  opacity: 0.5;
  margin-bottom: 12px;
}

.quick-open-empty p {
  font-size: 13px;
  margin: 0;
}

.quick-open-footer {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 16px;
  border-top: 1px solid var(--border-primary);
  background: var(--bg-tertiary);
}

.footer-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-secondary);
}

.key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  font-size: 11px;
  font-family: 'JetBrains Mono', monospace;
  color: var(--text-primary);
}

.key.small {
  font-size: 10px;
  height: 18px;
  min-width: 18px;
  padding: 0 4px;
}
</style>
