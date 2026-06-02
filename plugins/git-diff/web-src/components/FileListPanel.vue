<template>
  <div class="file-list-panel">
    <!-- 头部 -->
    <div class="panel-header">
      <span class="header-title">变更文件</span>
      <button @click="$emit('close')" class="close-btn" title="关闭">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>

    <!-- 加载中 -->
    <div v-if="isLoading" class="loading-state">
      <div class="spinner"></div>
    </div>

    <!-- 文件列表 -->
    <div v-else class="file-list">
      <div
        v-for="file in files"
        :key="file.path"
        class="file-item"
        :class="{ selected: file.path === selectedFilePath }"
        @click="$emit('select-file', file.path)"
      >
        <span class="file-status" :class="file.status">{{ statusLabel(file.status) }}</span>
        <span class="file-path">{{ file.path }}</span>
        <span class="file-stats">
          <span v-if="file.additions > 0" class="additions">+{{ file.additions }}</span>
          <span v-if="file.deletions > 0" class="deletions">-{{ file.deletions }}</span>
        </span>
      </div>

      <!-- 空状态 -->
      <div v-if="files.length === 0" class="empty-state">
        <p>此提交没有变更文件</p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'FileListPanel',

  props: {
    files: {
      type: Array,
      default: () => []
    },
    isLoading: {
      type: Boolean,
      default: false
    },
    selectedFilePath: {
      type: String,
      default: null
    }
  },

  methods: {
    statusLabel(status) {
      const labels = {
        added: '新',
        modified: '改',
        deleted: '删',
        renamed: '重',
        copied: '复',
        untracked: '未'
      };
      return labels[status] || status;
    }
  }
};
</script>

<style scoped>
.file-list-panel {
  border-top: 1px solid var(--border-secondary, #3c3c3c);
  background: var(--bg-secondary, #252526);
  max-height: 200px;
  display: flex;
  flex-direction: column;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  background: var(--bg-tertiary, #333333);
}

.header-title {
  font-size: 12px;
  color: var(--text-secondary, #888);
}

.close-btn {
  padding: 2px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--text-secondary, #888);
}

.close-btn:hover {
  color: var(--text-primary, #cccccc);
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--border-secondary, #555);
  border-top-color: var(--accent-primary, #007acc);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.file-list {
  overflow-y: auto;
  flex: 1;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  cursor: pointer;
  transition: background-color 0.15s;
}

.file-item:hover {
  background: var(--bg-hover, #2a2d2e);
}

.file-item.selected {
  background: var(--selection-bg, #094771);
}

.file-status {
  font-size: 10px;
  font-weight: bold;
  padding: 1px 4px;
  border-radius: 2px;
  min-width: 14px;
  text-align: center;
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
  font-size: 12px;
  color: var(--text-primary, #cccccc);
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.file-stats {
  font-size: 11px;
  font-family: 'JetBrains Mono', monospace;
}

.additions {
  color: var(--accent-success, #28a745);
}

.deletions {
  color: var(--accent-error, #f44336);
  margin-left: 4px;
}

.empty-state {
  padding: 20px;
  text-align: center;
}

.empty-state p {
  font-size: 12px;
  color: var(--text-secondary, #888);
  margin: 0;
}
</style>