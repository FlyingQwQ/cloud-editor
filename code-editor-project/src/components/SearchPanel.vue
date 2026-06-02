<template>
  <div class="search-panel">
    <div class="panel-header">
      <span>{{ $t('sidebar.search').toUpperCase() }}</span>
    </div>

    <div class="search-content">
      <!-- Search Input -->
      <div class="input-group">
        <div class="input-row">
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="$t('search.search')"
            class="search-input"
            @keyup.enter="performSearch"
            @input="clearResults"
          />
        </div>
        <div class="input-actions">
          <button
            class="action-btn"
            :class="{ active: matchCase }"
            @click="matchCase = !matchCase"
            :title="$t('search.matchCase')"
          >Aa</button>
          <button
            class="action-btn"
            :class="{ active: matchWholeWord }"
            @click="matchWholeWord = !matchWholeWord"
            :title="$t('search.matchWholeWord')"
          >Ab</button>
          <button
            class="action-btn"
            :class="{ active: useRegex }"
            @click="useRegex = !useRegex"
            :title="$t('search.useRegex')"
          >.*</button>
        </div>
      </div>

      <!-- Replace Input -->
      <div class="input-group">
        <div class="input-row">
          <input
            v-model="replaceQuery"
            type="text"
            :placeholder="$t('search.replace')"
            class="search-input"
            @keyup.enter="performSearch"
          />
          <button
            class="replace-btn"
            @click="replaceAll"
            :disabled="!searchQuery || searchResults.length === 0"
            :title="$t('search.replaceAll')"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 1l4 4-4 4"/>
              <path d="M3 11V9a4 4 0 0 1 4-4h14"/>
              <path d="M7 23l-4-4 4-4"/>
              <path d="M21 13v2a4 4 0 0 1-4 4H3"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Search Status -->
      <div v-if="isSearching" class="search-status">
        <div class="spinner"></div>
        <span>{{ $t('common.loading') }}</span>
      </div>

      <!-- Search Results -->
      <div v-else-if="searchResults.length > 0" class="search-results">
        <div class="results-header">
          <span class="results-count">{{ $t('search.results', { count: totalMatches, files: fileCount }) }}</span>
          <button class="clear-btn" @click="clearAll" :title="$t('common.close')">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div class="results-list">
          <div
            v-for="fileGroup in groupedResults"
            :key="fileGroup.path"
            class="file-group"
          >
            <div class="file-header" @click="toggleFile(fileGroup.path)">
              <svg
                class="chevron"
                :class="{ expanded: expandedFiles.includes(fileGroup.path) }"
                width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              >
                <polyline points="9 18 15 12 9 6"/>
              </svg>
              <span class="file-name">{{ fileGroup.fileName }}</span>
              <span class="match-count">{{ fileGroup.matches.length }}</span>
            </div>

            <div v-show="expandedFiles.includes(fileGroup.path)" class="file-matches">
              <div
                v-for="match in fileGroup.matches"
                :key="match.line"
                class="match-item"
                @click="openResult(match)"
              >
                <span class="line-number">{{ match.line }}</span>
                <span class="match-content" v-html="highlightMatch(match.content, match.matchIndex)"></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- No Results -->
      <div v-else-if="searchQuery && hasSearched" class="no-results">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="11" cy="11" r="8"/>
          <path d="M21 21l-4.35-4.35"/>
        </svg>
        <p>{{ $t('search.noResults') }}</p>
      </div>

      <!-- Empty State -->
      <div v-if="!hasOpenFolder" class="panel-empty">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
        </svg>
        <p>{{ $t('explorer.clickToOpen') }}</p>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapActions, mapState } from 'vuex';

export default {
  name: 'SearchPanel',
  data() {
    return {
      searchQuery: '',
      replaceQuery: '',
      matchCase: false,
      matchWholeWord: false,
      useRegex: false,
      isSearching: false,
      hasSearched: false,
      searchResults: [],
      expandedFiles: []
    };
  },
  computed: {
    ...mapGetters(['hasOpenFolder']),

    fileCount() {
      return this.groupedResults.length;
    },

    totalMatches() {
      return this.searchResults.length;
    },

    groupedResults() {
      const groups = {};
      this.searchResults.forEach(result => {
        if (!groups[result.path]) {
          groups[result.path] = {
            path: result.path,
            fileName: result.fileName || this.getFileName(result.path),
            matches: []
          };
        }
        groups[result.path].matches.push(result);
      });
      return Object.values(groups);
    }
  },
  methods: {
    ...mapActions(['searchInFiles', 'openFile', 'replaceInFiles']),

    getFileName(path) {
      return path.split('/').pop();
    },

    clearResults() {
      if (!this.searchQuery) {
        this.searchResults = [];
        this.hasSearched = false;
      }
    },

    clearAll() {
      this.searchQuery = '';
      this.replaceQuery = '';
      this.searchResults = [];
      this.hasSearched = false;
      this.expandedFiles = [];
    },

    toggleFile(path) {
      const index = this.expandedFiles.indexOf(path);
      if (index > -1) {
        this.expandedFiles.splice(index, 1);
      } else {
        this.expandedFiles.push(path);
      }
    },

    highlightMatch(content, matchIndex) {
      if (matchIndex === undefined || matchIndex === -1) {
        return this.escapeHtml(content);
      }
      const queryLen = this.searchQuery.length;
      const before = this.escapeHtml(content.substring(0, matchIndex));
      const match = this.escapeHtml(content.substring(matchIndex, matchIndex + queryLen));
      const after = this.escapeHtml(content.substring(matchIndex + queryLen));
      return `${before}<span class="highlight">${match}</span>${after}`;
    },

    escapeHtml(text) {
      return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    },

    async performSearch() {
      if (!this.searchQuery || !this.hasOpenFolder) return;

      this.isSearching = true;
      this.hasSearched = true;
      this.expandedFiles = [];

      try {
        const results = await this.searchInFiles({
          query: this.searchQuery,
          options: {
            matchCase: this.matchCase,
            matchWholeWord: this.matchWholeWord,
            useRegex: this.useRegex
          }
        });
        this.searchResults = results || [];
        // Auto-expand first file
        if (this.groupedResults.length > 0) {
          this.expandedFiles.push(this.groupedResults[0].path);
        }
      } catch (err) {
        console.error('Search failed:', err);
        this.searchResults = [];
      } finally {
        this.isSearching = false;
      }
    },

    async openResult(result) {
      await this.openFile(result.path);
      // Jump to the specific line after file is opened
      if (result.line && this.$eventBus) {
        this.$eventBus.$emit('goto-line-number', result.line);
      }
    },

    async replaceAll() {
      if (!this.searchQuery || this.searchResults.length === 0) return;

      const confirmed = confirm(
        `Replace all "${this.searchQuery}" with "${this.replaceQuery || '(empty)'}" in ${this.fileCount} files?`
      );
      if (!confirmed) return;

      this.isSearching = true;

      try {
        const count = await this.replaceInFiles({
          searchQuery: this.searchQuery,
          replaceQuery: this.replaceQuery || '',
          options: {
            matchCase: this.matchCase,
            matchWholeWord: this.matchWholeWord,
            useRegex: this.useRegex
          }
        });

        // Clear results after replace
        this.searchResults = [];
        this.hasSearched = false;
        this.expandedFiles = [];

        // Show success message
        alert(`Successfully replaced in ${count} file(s)`);
      } catch (err) {
        console.error('Replace failed:', err);
        alert('Replace operation failed');
      } finally {
        this.isSearching = false;
      }
    }
  }
};
</script>

<style scoped>
.search-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.panel-header {
  padding: 10px 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  border-bottom: 1px solid var(--border-primary);
  flex-shrink: 0;
}

.search-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.input-group {
  margin-bottom: 8px;
}

.input-row {
  display: flex;
  gap: 6px;
  align-items: center;
}

.search-input {
  flex: 1;
  min-width: 0;
  padding: 6px 10px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s ease;
}

.search-input:focus {
  border-color: var(--accent-primary);
}

.search-input::placeholder {
  color: var(--text-secondary);
}

.input-actions {
  display: flex;
  gap: 4px;
  margin-top: 6px;
}

.action-btn {
  padding: 4px 8px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.action-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.action-btn.active {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--bg-primary);
}

.replace-btn {
  padding: 6px 8px;
  background: transparent;
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.replace-btn:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.replace-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.search-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  color: var(--text-secondary);
  font-size: 13px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--border-secondary);
  border-top-color: var(--accent-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.search-results {
  margin-top: 12px;
}

.results-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0;
  margin-bottom: 8px;
}

.results-count {
  font-size: 11px;
  color: var(--text-secondary);
}

.clear-btn {
  padding: 4px;
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.clear-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.file-group {
  border-radius: 4px;
  overflow: hidden;
}

.file-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  background: var(--bg-tertiary);
  cursor: pointer;
  transition: background 0.15s ease;
}

.file-header:hover {
  background: var(--bg-hover);
}

.chevron {
  color: var(--text-secondary);
  transition: transform 0.15s ease;
  flex-shrink: 0;
}

.chevron.expanded {
  transform: rotate(90deg);
}

.file-name {
  flex: 1;
  font-size: 12px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.match-count {
  font-size: 10px;
  color: var(--text-secondary);
  background: var(--bg-primary);
  padding: 2px 6px;
  border-radius: 10px;
}

.file-matches {
  padding-left: 8px;
}

.match-item {
  display: flex;
  gap: 12px;
  padding: 4px 8px 4px 20px;
  cursor: pointer;
  transition: background 0.15s ease;
  border-radius: 4px;
}

.match-item:hover {
  background: var(--bg-hover);
}

.line-number {
  font-size: 11px;
  color: var(--text-secondary);
  font-family: 'JetBrains Mono', monospace;
  min-width: 24px;
  text-align: right;
  flex-shrink: 0;
}

.match-content {
  font-size: 12px;
  font-family: 'JetBrains Mono', monospace;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.match-content >>> .highlight {
  background: rgba(97, 175, 239, 0.3);
  color: var(--accent-primary);
  border-radius: 2px;
}

.no-results {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: var(--text-secondary);
  text-align: center;
}

.no-results svg {
  margin-bottom: 12px;
  opacity: 0.5;
}

.no-results p {
  font-size: 13px;
}

.panel-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: var(--text-secondary);
  text-align: center;
}

.panel-empty svg {
  margin-bottom: 12px;
  opacity: 0.5;
}

.panel-empty p {
  font-size: 13px;
}
</style>
