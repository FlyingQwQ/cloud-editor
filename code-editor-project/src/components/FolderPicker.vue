<template>
  <div class="folder-picker-overlay" @click.self="$emit('close')">
    <div class="folder-picker-dialog">
      <div class="dialog-header">
        <h2>{{ $t('explorer.openFolder') }}</h2>
        <button class="close-btn" @click="$emit('close')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <div class="dialog-body">
        <!-- 快捷路径 -->
        <div class="quick-access">
          <div class="section-label">{{ $t('welcome.recentFolders') }}</div>
          <div class="quick-items">
            <button
              v-for="item in quickAccess"
              :key="item.path"
              class="quick-item"
              @click="goToPath(item.path)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="folder-icon">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
              </svg>
              <span class="quick-name">{{ item.name }}</span>
            </button>
            <button class="quick-item" @click="showDrives = !showDrives">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="drive-icon">
                <rect x="2" y="6" width="20" height="12" rx="2"/>
              </svg>
              <span class="quick-name">This PC</span>
            </button>
          </div>
        </div>

        <!-- 驱动器列表 -->
        <div class="drives-section" v-if="showDrives">
          <div class="section-label">Drives</div>
          <div class="drive-list">
            <button
              v-for="drive in drives"
              :key="drive.path"
              class="drive-item"
              @click="goToPath(drive.path)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" class="drive-icon">
                <rect x="2" y="6" width="20" height="12" rx="2"/>
              </svg>
              <span>{{ drive.name }}</span>
            </button>
          </div>
        </div>

        <!-- 路径输入 -->
        <div class="path-input-section">
          <input
            type="text"
            v-model="manualPath"
            :placeholder="$t('explorer.clickToOpen')"
            class="path-input"
            @keyup.enter="goToPath(manualPath)"
          />
          <button class="go-btn" @click="goToPath(manualPath)" :disabled="!manualPath">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>

        <!-- 当前路径面包屑 -->
        <div class="breadcrumb" v-if="currentPath">
          <button class="breadcrumb-btn" @click="goUp()" :disabled="!currentPath">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
          </button>
          <div class="breadcrumb-path">
            <span
              v-for="(part, index) in pathParts"
              :key="index"
              class="breadcrumb-part"
            >
              <span class="breadcrumb-item" @click="navigateToBreadcrumb(index)">{{ part }}</span>
              <span v-if="index < pathParts.length - 1" class="breadcrumb-sep">›</span>
            </span>
          </div>
        </div>

        <!-- 文件列表 -->
        <div class="file-list-container">
          <div v-if="loading" class="loading-state">
            <div class="spinner"></div>
            <span>{{ $t('common.loading') }}</span>
          </div>
          <div v-else-if="items.length === 0 && currentPath" class="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
            <span>{{ $t('common.noData') }}</span>
          </div>
          <div v-else-if="!currentPath && !showDrives" class="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
            <span>{{ $t('explorer.clickToOpen') }}</span>
          </div>
          <div v-else class="file-list">
            <div
              v-for="item in items"
              :key="item.path"
              class="file-item"
              :class="{ selected: selectedPath === item.path }"
              @click="handleItemClick(item)"
              @dblclick="handleItemDblClick(item)"
            >
              <span class="file-icon">
                <svg v-if="item.type === 'FOLDER'" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" class="folder-icon">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                </svg>
                <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="currentColor" class="file-icon-default">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <path d="M14 2v6h6" fill="none" stroke="currentColor" stroke-width="2"/>
                </svg>
              </span>
              <span class="file-name">{{ item.name }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="dialog-footer">
        <div class="selected-info" v-if="selectedPath || currentPath">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" class="folder-icon">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
          <span class="selected-path">{{ selectedPath || currentPath }}</span>
        </div>
        <div v-else class="selected-info placeholder">
          <span>{{ $t('explorer.clickToOpen') }}</span>
        </div>
        <div class="actions">
          <button class="btn btn-secondary" @click="$emit('close')">{{ $t('common.cancel') }}</button>
          <button
            class="btn btn-primary"
            @click="confirmSelection"
            :disabled="!currentPath"
          >
            {{ $t('common.confirm') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import fsService from '../services/fsService';

export default {
  name: 'FolderPicker',
  data() {
    return {
      currentPath: '',
      items: [],
      drives: [],
      quickAccess: [],
      selectedPath: null,
      selectedType: null,
      loading: false,
      showDrives: false,
      manualPath: '',
      lastPath: localStorage.getItem('lastOpenedPath') || ''
    };
  },
  computed: {
    pathParts() {
      if (!this.currentPath) return [];
      return this.currentPath.split(/[\\\/]/).filter(p => p);
    }
  },
  async created() {
    await this.loadHome();

    // 如果有上次打开的路径，直接跳转
    if (this.lastPath) {
      await this.goToPath(this.lastPath);
    }
  },
  methods: {
    async loadHome() {
      try {
        const response = await fsService.getHome();
        if (response.success) {
          const home = response.data;
          this.quickAccess = home.children || [];
          this.currentPath = home.path;
        }

        // 同时加载驱动器列表
        const drivesResponse = await fsService.getRoots();
        if (drivesResponse.success) {
          this.drives = drivesResponse.data;
        }
      } catch (err) {
        console.error('Error loading home:', err);
      }
    },

    async goToPath(path) {
      if (!path) return;

      this.loading = true;
      this.showDrives = false;
      this.selectedPath = null;
      this.selectedType = null;

      try {
        const response = await fsService.listDirectory(path);
        if (response.success) {
          this.items = response.data;
          this.currentPath = path;
          this.manualPath = path;
        } else {
          this.showDrives = true;
          this.currentPath = '';
        }
      } catch (err) {
        console.error('Error loading path:', err);
        this.showDrives = true;
        this.currentPath = '';
      }

      this.loading = false;
    },

    goUp() {
      if (!this.currentPath) return;

      const parts = this.currentPath.split(/[\\\/]/).filter(p => p);
      if (parts.length <= 1) {
        this.showDrives = true;
        this.currentPath = '';
        this.items = [];
      } else {
        parts.pop();
        const parentPath = parts.join('\\');
        this.goToPath(parentPath);
      }
    },

    navigateToBreadcrumb(index) {
      const parts = this.pathParts.slice(0, index + 1);
      const path = parts.join('\\');
      this.goToPath(path);
    },

    handleItemClick(item) {
      this.selectedPath = item.path;
      this.selectedType = item.type;
    },

    handleItemDblClick(item) {
      if (item.type === 'FOLDER') {
        this.goToPath(item.path);
      }
    },

    confirmSelection() {
      // 优先使用选中的路径，否则使用当前路径
      const path = this.selectedPath || this.currentPath;
      if (path) {
        localStorage.setItem('lastOpenedPath', path);
        const name = path.split(/[\\\/]/).pop();
        this.$emit('select', { path, name });
      }
    }
  }
};
</script>

<style scoped>
.folder-picker-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  backdrop-filter: blur(2px);
}

.folder-picker-dialog {
  background: var(--bg-secondary);
  border-radius: 12px;
  width: 720px;
  max-width: 90vw;
  height: 600px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-primary);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.4);
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-primary);
  flex-shrink: 0;
}

.dialog-header h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}

.close-btn {
  width: 28px;
  height: 28px;
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.close-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.dialog-body {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 16px 20px;
  gap: 12px;
}

.section-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.quick-access {
  flex-shrink: 0;
}

.quick-items {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.quick-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.quick-item:hover {
  background: var(--bg-hover);
  border-color: var(--accent-primary);
}

.quick-name {
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drives-section {
  background: var(--bg-tertiary);
  border-radius: 8px;
  padding: 12px;
  flex-shrink: 0;
}

.drive-list {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.drive-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-secondary);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.drive-item:hover {
  background: var(--bg-hover);
  border-color: var(--accent-primary);
}

.folder-icon {
  color: var(--accent-warning);
}

.drive-icon {
  color: var(--accent-primary);
}

.file-icon-default {
  color: var(--text-secondary);
}

.path-input-section {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.path-input {
  flex: 1;
  padding: 10px 14px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 13px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.path-input:focus {
  outline: none;
  border-color: var(--accent-primary);
  box-shadow: 0 0 0 2px rgba(97, 175, 239, 0.15);
}

.path-input::placeholder {
  color: var(--text-secondary);
}

.go-btn {
  width: 40px;
  background: var(--accent-primary);
  border: none;
  border-radius: 8px;
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.go-btn:hover:not(:disabled) {
  filter: brightness(1.1);
}

.go-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--bg-tertiary);
  border-radius: 6px;
  flex-shrink: 0;
}

.breadcrumb-btn {
  width: 28px;
  height: 28px;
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

.breadcrumb-btn:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.breadcrumb-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.breadcrumb-path {
  display: flex;
  align-items: center;
  gap: 2px;
  overflow-x: auto;
  flex: 1;
}

.breadcrumb-part {
  display: flex;
  align-items: center;
  gap: 2px;
}

.breadcrumb-item {
  font-size: 12px;
  color: var(--accent-primary);
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;
  white-space: nowrap;
  transition: background 0.15s ease;
}

.breadcrumb-item:hover {
  background: var(--bg-hover);
}

.breadcrumb-sep {
  color: var(--text-secondary);
  font-size: 12px;
}

.file-list-container {
  flex: 1;
  min-height: 0;
  background: var(--bg-tertiary);
  border-radius: 8px;
  overflow: hidden;
}

.loading-state,
.empty-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-secondary);
  font-size: 13px;
}

.spinner {
  width: 24px;
  height: 24px;
  border: 2px solid var(--border-secondary);
  border-top-color: var(--accent-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.file-list {
  height: 100%;
  overflow-y: auto;
  padding: 8px;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s ease;
}

.file-item:hover {
  background: var(--bg-hover);
}

.file-item.selected {
  background: rgba(97, 175, 239, 0.15);
}

.file-item.selected:hover {
  background: rgba(97, 175, 239, 0.25);
}

.file-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.file-name {
  font-size: 13px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dialog-footer {
  padding: 16px 20px;
  border-top: 1px solid var(--border-primary);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
}

.selected-info {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.selected-info.placeholder {
  color: var(--text-secondary);
  font-size: 12px;
}

.selected-path {
  font-size: 12px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.actions {
  display: flex;
  gap: 10px;
  flex-shrink: 0;
}

.btn {
  padding: 8px 18px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.btn-primary {
  background: var(--accent-primary);
  color: #fff;
  border: none;
}

.btn-primary:hover:not(:disabled) {
  filter: brightness(1.1);
}

.btn-primary:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.btn-secondary {
  background: transparent;
  color: var(--text-primary);
  border: 1px solid var(--border-secondary);
}

.btn-secondary:hover {
  background: var(--bg-hover);
  border-color: var(--border-primary);
}
</style>
