<template>
  <div class="explorer-panel">
    <div class="panel-header">
      <span>{{ $t('sidebar.explorer').toUpperCase() }}</span>
      <div class="header-actions">
        <button class="icon-btn" @click="showNewFileDialog" :title="$t('explorer.newFile')" :disabled="!hasOpenFolder">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <path d="M14 2v6h6" fill="none" stroke="#282c34" stroke-width="2"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
        </button>
        <button class="icon-btn" @click="showNewFolderDialog" :title="$t('explorer.newFolder')" :disabled="!hasOpenFolder">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            <line x1="12" y1="11" x2="12" y2="17"/>
            <line x1="9" y1="14" x2="15" y2="14"/>
          </svg>
        </button>
        <button class="icon-btn" @click="showFolderPicker = true" :title="$t('explorer.openFolder')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- No folder open -->
    <div v-if="!hasOpenFolder" class="panel-empty">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
      </svg>
      <p>{{ $t('explorer.noFolderOpen') }}</p>
      <button class="open-btn" @click="showFolderPicker = true">{{ $t('explorer.openFolder') }}</button>
    </div>

    <!-- File tree -->
    <div v-else class="panel-content" @contextmenu.prevent="handlePanelContextMenu">
      <div class="project-name">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="#e5c07b" stroke="none">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
        </svg>
        <span>{{ rootName }}</span>
        <button class="close-folder-btn" @click="closeFolder" :title="$t('explorer.closeFolder')">×</button>
      </div>
      <file-tree
        :items="fileTree"
        :expanded-folders="expandedFolders"
        :active-file="activeFile"
        @file-click="handleFileClick"
        @folder-toggle="toggleFolder"
        @context-menu="handleContextMenu"
        @file-move="handleFileMove"
        @file-upload="handleFileUpload"
      />
    </div>

    <!-- 隐藏的文件上传输入框 -->
    <input
      ref="fileInputRef"
      type="file"
      multiple
      style="display: none"
      @change="handleFileSelect"
    />

    <!-- Folder Picker -->
    <folder-picker
      v-if="showFolderPicker"
      @close="showFolderPicker = false"
      @select="handleFolderSelect"
    />

    <!-- Context Menu -->
    <context-menu
      :visible="contextMenuVisible"
      :position="contextMenuPosition"
      :items="contextMenuItems"
      :target="contextMenuTarget"
      @action="handleContextAction"
      @close="closeContextMenu"
    />

    <!-- New File/Folder Dialog -->
    <div v-if="showDialog" class="dialog-overlay" @click="closeDialog">
      <div class="dialog" @click.stop>
        <div class="dialog-header">
          <span>{{ dialogTitle }}</span>
        </div>
        <div class="dialog-content">
          <input
            v-model="dialogInput"
            type="text"
            :placeholder="dialogPlaceholder"
            class="dialog-input"
            @keyup.enter="confirmDialog"
            @keyup.escape="closeDialog"
            ref="dialogInputRef"
          />
        </div>
        <div class="dialog-actions">
          <button class="dialog-btn cancel" @click="closeDialog">{{ $t('common.cancel') }}</button>
          <button class="dialog-btn confirm" @click="confirmDialog" :disabled="!dialogInput">{{ $t('common.create') }}</button>
        </div>
      </div>
    </div>

    <!-- Rename Dialog -->
    <div v-if="showRenameDialog" class="dialog-overlay" @click="closeRenameDialog">
      <div class="dialog" @click.stop>
        <div class="dialog-header">
          <span>{{ $t('common.rename') }} {{ renameTarget?.type === 'FOLDER' ? $t('explorer.newFolder') : $t('explorer.newFile') }}</span>
        </div>
        <div class="dialog-content">
          <input
            v-model="renameInput"
            type="text"
            :placeholder="dialogPlaceholder"
            class="dialog-input"
            @keyup.enter="confirmRename"
            @keyup.escape="closeRenameDialog"
            ref="renameInputRef"
          />
        </div>
        <div class="dialog-actions">
          <button class="dialog-btn cancel" @click="closeRenameDialog">{{ $t('common.cancel') }}</button>
          <button class="dialog-btn confirm" @click="confirmRename" :disabled="!renameInput">{{ $t('common.rename') }}</button>
        </div>
      </div>
    </div>

    <!-- Upload Progress -->
    <upload-progress />
  </div>
</template>

<script>
import { mapGetters, mapActions, mapState, mapMutations } from 'vuex';
import FileTree from './FileTree.vue';
import ContextMenu from './ContextMenu.vue';
import FolderPicker from './FolderPicker.vue';
import UploadProgress from './UploadProgress.vue';
import fsService from '../services/fsService';

export default {
  name: 'ExplorerPanel',
  components: { FileTree, ContextMenu, FolderPicker, UploadProgress },
  props: {
    activeFile: {
      type: String,
      default: null
    }
  },
  data() {
    return {
      showFolderPicker: false,
      contextMenuVisible: false,
      contextMenuPosition: { x: 0, y: 0 },
      contextMenuTarget: null,
      showDialog: false,
      dialogType: 'file',
      dialogInput: '',
      dialogParentPath: '',
      showRenameDialog: false,
      renameInput: '',
      renameTarget: null,
      uploadTargetPath: ''
    };
  },
  computed: {
    ...mapGetters(['hasOpenFolder', 'rootName', 'fileTree', 'rootPath']),
    ...mapState(['expandedFolders']),

    contextMenuItems() {
      if (!this.contextMenuTarget) return [];

      const isFile = this.contextMenuTarget.type === 'FILE' || this.contextMenuTarget.type === 'file';
      const isFolder = this.contextMenuTarget.type === 'FOLDER' || this.contextMenuTarget.type === 'folder';
      const isRoot = this.contextMenuTarget.isRoot; // 右键空白区域时为 true

      // 文件右键菜单：下载、重命名、删除、刷新
      if (isFile) {
        return [
          { action: 'download', label: this.$t('explorer.download'), icon: 'download' },
          { separator: true },
          { action: 'rename', label: this.$t('common.rename'), icon: 'edit' },
          { separator: true },
          { action: 'delete', label: this.$t('common.delete'), icon: 'delete' },
          { separator: true },
          { action: 'refresh', label: this.$t('explorer.refresh') || '刷新', icon: 'refresh' }
        ];
      }

      // 文件夹右键菜单：新建、上传、下载、重命名、删除
      if (isFolder) {
        return [
          // 第一组：新建操作
          { action: 'newFile', label: this.$t('explorer.newFile'), icon: 'file' },
          { action: 'newFolder', label: this.$t('explorer.newFolder'), icon: 'folder' },
          { separator: true },
          // 第二组：传输操作
          { action: 'upload', label: this.$t('explorer.uploadFile'), icon: 'upload' },
          { action: 'download', label: this.$t('explorer.download'), icon: 'download' },
          { separator: true },
          // 第三组：刷新操作
          { action: 'refresh', label: this.$t('explorer.refresh') || '刷新', icon: 'refresh' },
          { separator: true },
          // 第四组：编辑操作
          { action: 'rename', label: this.$t('common.rename'), icon: 'edit' },
          { action: 'delete', label: this.$t('common.delete'), icon: 'delete' }
        ];
      }

      // 根目录/空白区域右键菜单：新建、上传、刷新
      if (isRoot) {
        return [
          { action: 'newFile', label: this.$t('explorer.newFile'), icon: 'file' },
          { action: 'newFolder', label: this.$t('explorer.newFolder'), icon: 'folder' },
          { action: 'upload', label: this.$t('explorer.uploadFile'), icon: 'upload' },
          { separator: true },
          { action: 'refresh', label: this.$t('explorer.refresh') || '刷新', icon: 'refresh' }
        ];
      }

      return [];
    },

    dialogTitle() {
      return this.dialogType === 'file' ? this.$t('explorer.newFile') : this.$t('explorer.newFolder');
    },

    dialogPlaceholder() {
      return this.dialogType === 'file' ? this.$t('explorer.newFile') : this.$t('explorer.newFolder');
    }
  },
  methods: {
    ...mapActions([
      'openFolder',
      'closeFolder',
      'loadSubDirectory',
      'openFile',
      'createFile',
      'createFolder',
      'deleteFile',
      'deleteFolder',
      'renameFile',
      'moveFile'
    ]),
    ...mapMutations(['TOGGLE_FOLDER']),

    async handleFolderSelect({ path, name }) {
      this.showFolderPicker = false;
      await this.openFolder({ path, name });
    },

    async handleFileClick(item) {
      if (item.type === 'FILE') {
        await this.openFile(item.path);
      }
    },

    async toggleFolder(path) {
      const isExpanded = this.expandedFolders.includes(path);
      this.TOGGLE_FOLDER(path);

      // 如果是展开操作，且该文件夹还没有加载子内容，则加载
      if (!isExpanded) {
        // 检查是否需要加载子内容
        const folder = this.findFolderByPath(this.fileTree, path);
        if (folder && (!folder.children || folder.children.length === 0)) {
          await this.loadSubDirectory(path);
        }
      }
    },

    findFolderByPath(nodes, path) {
      for (const node of nodes) {
        if (node.path === path) return node;
        if (node.children && node.children.length > 0) {
          const found = this.findFolderByPath(node.children, path);
          if (found) return found;
        }
      }
      return null;
    },

    handleContextMenu(data) {
      this.contextMenuVisible = true;
      this.contextMenuPosition = { x: data.event.clientX, y: data.event.clientY };
      this.contextMenuTarget = { ...data.item, path: data.path };
    },

    /**
     * Handle right-click on panel empty area (root directory context)
     */
    handlePanelContextMenu(event) {
      // Only show context menu if clicking on empty area (not on file tree items)
      if (event.target.closest('.tree-item-content')) {
        return; // Let the file tree handle it
      }

      this.contextMenuVisible = true;
      this.contextMenuPosition = { x: event.clientX, y: event.clientY };
      // Mark as root context - will create files/folders in root directory
      this.contextMenuTarget = {
        type: 'ROOT',
        isRoot: true,
        path: this.rootPath,
        name: this.rootName
      };
    },

    closeContextMenu() {
      this.contextMenuVisible = false;
      this.contextMenuTarget = null;
    },

    async handleContextAction({ action, target }) {
      switch (action) {
        case 'newFile':
          this.showNewFileDialog(target.path);
          break;
        case 'newFolder':
          this.showNewFolderDialog(target.path);
          break;
        case 'upload':
          this.handleUploadAction(target.path);
          break;
        case 'rename':
          this.showRenameDialogAction(target);
          break;
        case 'delete':
          await this.handleDelete(target);
          break;
        case 'download':
          await this.handleDownload(target);
          break;
        case 'refresh':
          await this.$store.dispatch('refreshFileTree');
          break;
      }
    },

    async handleDownload(target) {
      const isDirectory = target.type === 'FOLDER' || target.type === 'folder';
      await this.$store.dispatch('downloads/startDownload', {
        path: target.path,
        name: target.name,
        isDirectory
      });
    },

    showNewFileDialog(parentPath) {
      this.dialogType = 'file';
      this.dialogParentPath = parentPath || this.rootPath || '';
      this.dialogInput = '';
      this.showDialog = true;
      this.$nextTick(() => {
        this.$refs.dialogInputRef?.focus();
      });
    },

    showNewFolderDialog(parentPath) {
      this.dialogType = 'folder';
      this.dialogParentPath = parentPath || this.rootPath || '';
      this.dialogInput = '';
      this.showDialog = true;
      this.$nextTick(() => {
        this.$refs.dialogInputRef?.focus();
      });
    },

    closeDialog() {
      this.showDialog = false;
      this.dialogInput = '';
    },

    async confirmDialog() {
      if (!this.dialogInput) return;

      try {
        if (this.dialogType === 'file') {
          const file = await this.createFile({
            parentPath: this.dialogParentPath,
            name: this.dialogInput
          });
          if (file) {
            await this.openFile(file.path);
          }
        } else {
          await this.createFolder({
            parentPath: this.dialogParentPath,
            name: this.dialogInput
          });
        }
        this.closeDialog();
      } catch (err) {
        console.error(err);
      }
    },

    showRenameDialogAction(target) {
      this.renameTarget = target;
      this.renameInput = target.name;
      this.showRenameDialog = true;
      this.$nextTick(() => {
        this.$refs.renameInputRef?.focus();
      });
    },

    closeRenameDialog() {
      this.showRenameDialog = false;
      this.renameInput = '';
      this.renameTarget = null;
    },

    async confirmRename() {
      if (!this.renameInput || !this.renameTarget) return;

      try {
        await this.renameFile({
          oldPath: this.renameTarget.path,
          newName: this.renameInput
        });
        this.closeRenameDialog();
      } catch (err) {
        console.error(err);
      }
    },

    async handleDelete(target) {
      const confirmed = confirm(`Are you sure you want to delete "${target.name}"?`);
      if (!confirmed) return;

      try {
        if (target.type === 'FOLDER') {
          await this.deleteFolder(target.path);
        } else {
          await this.deleteFile(target.path);
        }
      } catch (err) {
        console.error(err);
      }
    },

    async handleFileMove({ sourcePath, destinationPath, sourceType, sourceName }) {
      try {
        await this.moveFile({ sourcePath, destinationPath });
      } catch (err) {
        console.error('Move failed:', err);
        alert(`Failed to move "${sourceName}": ${err.message || 'Unknown error'}`);
      }
    },

    // ==================== 上传相关方法 ====================

    handleUploadAction(targetPath) {
      this.uploadTargetPath = targetPath || this.rootPath || '';
      this.$refs.fileInputRef?.click();
    },

    async handleFileSelect(event) {
      const files = Array.from(event.target.files || []);
      if (files.length === 0) return;

      event.target.value = '';

      await this.$store.dispatch('uploads/startUpload', {
        files,
        targetPath: this.uploadTargetPath
      });

      await this.$store.dispatch('refreshFileTree');
    },

    async handleFileUpload({ files, targetPath }) {
      await this.$store.dispatch('uploads/startUpload', {
        files,
        targetPath
      });

      await this.$store.dispatch('refreshFileTree');
    }
  }
};
</script>

<style scoped>
.explorer-panel {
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.header-actions {
  display: flex;
  gap: 4px;
}

.icon-btn {
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.icon-btn:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.icon-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.panel-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
  color: var(--text-secondary);
}

.panel-empty svg {
  margin-bottom: 16px;
  color: var(--border-secondary);
}

.panel-empty p {
  margin-bottom: 16px;
  font-size: 13px;
}

.open-btn {
  padding: 8px 16px;
  background: var(--accent-primary);
  color: var(--bg-primary);
  border: none;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
}

.open-btn:hover {
  filter: brightness(1.1);
}

.panel-content {
  flex: 1;
  overflow-y: auto;
}

.project-name {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-primary);
}

.project-name span {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.close-folder-btn {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 18px;
  padding: 0 4px;
  line-height: 1;
}

.close-folder-btn:hover {
  color: var(--text-primary);
}

/* Dialog styles */
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.dialog {
  background: var(--bg-secondary);
  border: 1px solid var(--border-secondary);
  border-radius: 8px;
  min-width: 300px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
}

.dialog-header {
  padding: 12px 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-secondary);
}

.dialog-content {
  padding: 16px;
}

.dialog-input {
  width: 100%;
  padding: 8px 12px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
}

.dialog-input:focus {
  border-color: var(--accent-primary);
}

.dialog-actions {
  padding: 12px 16px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.dialog-btn {
  padding: 6px 16px;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.dialog-btn.cancel {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.dialog-btn.cancel:hover {
  background: var(--bg-active);
}

.dialog-btn.confirm {
  background: var(--accent-primary);
  color: var(--bg-primary);
}

.dialog-btn.confirm:hover:not(:disabled) {
  filter: brightness(1.1);
}

.dialog-btn.confirm:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
