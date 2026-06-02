<template>
  <div
    class="file-tree"
    :class="{ 'external-dragging': externalDragState.isExternal }"
    @dragover.prevent="handleExternalDragOver"
    @dragleave.prevent="handleExternalDragLeave"
    @drop.prevent="handleExternalDrop"
  >
    <div
      v-for="(item, index) in items"
      :key="item.path || item.name + index"
      class="tree-item"
    >
      <div
        class="tree-item-content"
        :class="{
          active: getItemPath(item) === activeFile,
          folder: item.type === 'FOLDER' || item.type === 'folder',
          dragging: draggedItem && draggedItem.path === getItemPath(item),
          'drag-over-inside': dragOverItem === getItemPath(item) && dropPosition === 'inside',
          'drag-over-before': dragOverItem === getItemPath(item) && dropPosition === 'before',
          'drag-over-after': dragOverItem === getItemPath(item) && dropPosition === 'after',
          'drag-over-external': externalDragState.targetPath === getItemPath(item) && externalDragState.position === 'inside',
          'drag-over-external-before': externalDragState.targetPath === getItemPath(item) && externalDragState.position === 'before',
          'drag-over-external-after': externalDragState.targetPath === getItemPath(item) && externalDragState.position === 'after'
        }"
        :style="{ paddingLeft: (level * 16 + 12) + 'px' }"
        @click="handleClick(item)"
        @contextmenu.prevent="handleContextMenu($event, item)"
        draggable="true"
        @dragstart="handleDragStart($event, item)"
        @dragover="handleDragOver($event, item)"
        @dragleave="handleDragLeave($event, item)"
        @drop="handleDrop($event, item)"
        @dragend="handleDragEnd"
      >
        <!-- Folder Arrow -->
        <span v-if="item.type === 'FOLDER' || item.type === 'folder'" class="folder-arrow">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            class="arrow-icon"
            :class="{ expanded: isExpanded(item) }"
          >
            <path d="M9 18l6-6-6-6"/>
          </svg>
        </span>
        <span v-else class="folder-arrow-placeholder"></span>

        <!-- Folder Icon -->
        <span v-if="item.type === 'FOLDER' || item.type === 'folder'" class="item-icon folder-icon" v-html="getFolderIcon(isExpanded(item))"></span>

        <!-- File Icon -->
        <span v-else class="item-icon" v-html="getFileIcon(item.name)"></span>

        <!-- Name -->
        <span class="item-name">{{ item.name }}</span>
      </div>

      <!-- Children -->
      <div v-if="(item.type === 'FOLDER' || item.type === 'folder') && isExpanded(item)" class="tree-children">
        <file-tree
          :items="item.children || []"
          :level="level + 1"
          :expanded-folders="expandedFolders"
          :active-file="activeFile"
          :parent-path="getItemPath(item)"
          @file-click="$emit('file-click', $event)"
          @folder-toggle="$emit('folder-toggle', $event)"
          @context-menu="$emit('context-menu', $event)"
          @file-move="$emit('file-move', $event)"
          @file-upload="$emit('file-upload', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapMutations } from 'vuex';
import { getFileIcon, getFolderIcon } from '../utils/fileIcons.js';

export default {
  name: 'FileTree',
  props: {
    items: {
      type: Array,
      default: () => []
    },
    level: {
      type: Number,
      default: 0
    },
    expandedFolders: {
      type: Array,
      default: () => []
    },
    activeFile: {
      type: String,
      default: null
    },
    parentPath: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      autoExpandTimer: null,
      autoExpandPath: null
    };
  },
  computed: {
    ...mapGetters(['draggedItem', 'dragOverItem', 'dropPosition', 'rootPath', 'externalDragState'])
  },
  methods: {
    ...mapMutations(['SET_DRAGGED_ITEM', 'SET_DRAG_OVER', 'CLEAR_DRAG_STATE', 'SET_EXTERNAL_DRAG_STATE', 'CLEAR_EXTERNAL_DRAG_STATE']),
    getItemPath(item) {
      if (item.path) return item.path;
      return this.parentPath ? `${this.parentPath}/${item.name}` : item.name;
    },

    isExpanded(item) {
      return this.expandedFolders.includes(this.getItemPath(item));
    },

    handleClick(item) {
      if (item.type === 'FOLDER' || item.type === 'folder') {
        const path = this.getItemPath(item);
        this.$emit('folder-toggle', path);
      } else {
        this.$emit('file-click', item);
      }
    },

    handleContextMenu(event, item) {
      this.$emit('context-menu', {
        event,
        item,
        path: this.getItemPath(item)
      });
    },

    getFileIcon(name) {
      return getFileIcon(name, 16);
    },

    getFolderIcon(isExpanded) {
      return getFolderIcon(isExpanded, 16);
    },

    // ==================== 拖拽相关方法 ====================

    handleDragStart(event, item) {
      const path = this.getItemPath(item);

      this.SET_DRAGGED_ITEM({
        path,
        type: item.type,
        name: item.name
      });

      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', path);
      event.dataTransfer.setData('application/json', JSON.stringify({
        path,
        type: item.type,
        name: item.name
      }));

      const ghost = event.target.closest('.tree-item-content').cloneNode(true);
      ghost.style.opacity = '0.8';
      ghost.style.background = 'var(--bg-active)';
      event.dataTransfer.setDragImage(ghost, 0, 0);
    },

    handleDragOver(event, item) {
      event.preventDefault();

      if (!this.draggedItem) return;

      const targetPath = this.getItemPath(item);
      const sourcePath = this.draggedItem.path;
      const sourceType = this.draggedItem.type;

      if (targetPath === sourcePath) {
        this.SET_DRAG_OVER({ path: null, position: null });
        event.dataTransfer.dropEffect = 'none';
        return;
      }

      // 循环检测：文件夹不能拖到自己的子目录中
      if (sourceType === 'FOLDER' || sourceType === 'folder') {
        if (this.isDescendant(sourcePath, targetPath)) {
          this.SET_DRAG_OVER({ path: null, position: null });
          event.dataTransfer.dropEffect = 'none';
          return;
        }
      }

      const isFolder = item.type === 'FOLDER' || item.type === 'folder';
      const rect = event.target.closest('.tree-item-content').getBoundingClientRect();
      const y = event.clientY - rect.top;
      const height = rect.height;

      let dropPosition;
      if (isFolder) {
        if (y < height * 0.25) {
          dropPosition = 'before';
        } else if (y > height * 0.75) {
          dropPosition = 'after';
        } else {
          dropPosition = 'inside';
        }
      } else {
        dropPosition = y < height / 2 ? 'before' : 'after';
      }

      this.SET_DRAG_OVER({ path: targetPath, position: dropPosition });

      event.dataTransfer.dropEffect = 'move';

      if (isFolder && dropPosition === 'inside') {
        this.setupAutoExpand(targetPath);
      } else {
        this.clearAutoExpand();
      }
    },

    handleDragLeave(event, item) {
      const targetPath = this.getItemPath(item);
      const element = event.target.closest('.tree-item-content');

      if (!element) return;

      const rect = element.getBoundingClientRect();
      if (event.clientX >= rect.left && event.clientX <= rect.right &&
          event.clientY >= rect.top && event.clientY <= rect.bottom) {
        return;
      }

      if (this.dragOverItem === targetPath) {
        this.SET_DRAG_OVER({ path: null, position: null });
      }
      this.clearAutoExpand();
    },

    handleDrop(event, item) {
      event.preventDefault();

      if (!this.draggedItem || !this.dragOverItem) return;

      const sourcePath = this.draggedItem.path;
      const sourceName = this.draggedItem.name;
      const targetPath = this.getItemPath(item);
      const dropPosition = this.dropPosition;

      let destinationPath;

      if (dropPosition === 'inside') {
        destinationPath = `${targetPath}\\${sourceName}`;
      } else {
        const parentPath = this.getParentPath(targetPath);
        destinationPath = `${parentPath}\\${sourceName}`;
      }

      if (sourcePath === destinationPath) {
        this.resetDragState();
        return;
      }

      this.$emit('file-move', {
        sourcePath,
        destinationPath,
        sourceType: this.draggedItem.type,
        sourceName
      });

      this.resetDragState();
    },

    handleDragEnd() {
      this.resetDragState();
    },

    clearDragOver() {
      this.SET_DRAG_OVER({ path: null, position: null });
    },

    resetDragState() {
      this.CLEAR_DRAG_STATE();
      this.clearAutoExpand();
    },

    isDescendant(parentPath, childPath) {
      const normalizedParent = parentPath.replace(/\//g, '\\');
      const normalizedChild = childPath.replace(/\//g, '\\');
      return normalizedChild.startsWith(normalizedParent + '\\');
    },

    getParentPath(path) {
      const lastSep = Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/'));
      return lastSep > 0 ? path.substring(0, lastSep) : '';
    },

    setupAutoExpand(path) {
      if (this.autoExpandPath === path) return;

      this.clearAutoExpand();
      this.autoExpandPath = path;

      this.autoExpandTimer = setTimeout(() => {
        const isExpanded = this.expandedFolders.includes(path);
        if (!isExpanded) {
          this.$emit('folder-toggle', path);
        }
      }, 500);
    },

    clearAutoExpand() {
      if (this.autoExpandTimer) {
        clearTimeout(this.autoExpandTimer);
        this.autoExpandTimer = null;
      }
      this.autoExpandPath = null;
    },

    // ==================== 外部拖拽处理 ====================

    isExternalDrag(event) {
      if (this.draggedItem) return false;
      const types = event.dataTransfer?.types || [];
      // 兼容 DOMStringList 和 Array
      if (Array.isArray(types)) {
        return types.includes('Files');
      }
      // DOMStringList 使用 contains 方法
      return types.contains ? types.contains('Files') : false;
    },

    handleExternalDragOver(event) {
      if (!this.isExternalDrag(event)) {
        this.CLEAR_EXTERNAL_DRAG_STATE();
        return;
      }

      event.dataTransfer.dropEffect = 'copy';

      const { item, rect } = this.getItemAtPosition(event.clientX, event.clientY);

      if (!item) {
        // 当前组件没有找到 item，不处理，让子组件处理
        // 只有当 level === 0 时才处理空白区域
        if (this.level === 0) {
          this.SET_EXTERNAL_DRAG_STATE({
            isExternal: true,
            targetPath: this.getRootPath(),
            position: 'inside'
          });
        }
        return;
      }

      // 找到了 item，阻止事件冒泡，避免父组件覆盖状态
      event.stopPropagation();

      const targetPath = this.getItemPath(item);
      const isFolder = item.type === 'FOLDER' || item.type === 'folder';

      const y = event.clientY - rect.top;
      const height = rect.height;

      let position;
      if (isFolder) {
        if (y < height * 0.25) {
          position = 'before';
        } else if (y > height * 0.75) {
          position = 'after';
        } else {
          position = 'inside';
        }
      } else {
        position = y < height / 2 ? 'before' : 'after';
      }

      this.SET_EXTERNAL_DRAG_STATE({
        isExternal: true,
        targetPath,
        position
      });

      if (isFolder && position === 'inside') {
        this.setupAutoExpand(targetPath);
      } else {
        this.clearAutoExpand();
      }
    },

    handleExternalDragLeave(event) {
      const rect = this.$el.getBoundingClientRect();
      if (
        event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom
      ) {
        return;
      }
      this.CLEAR_EXTERNAL_DRAG_STATE();
    },

    handleExternalDrop(event) {
      if (!this.externalDragState.isExternal) return;

      const files = this.getFilesFromDataTransfer(event.dataTransfer);
      if (files.length === 0) {
        this.CLEAR_EXTERNAL_DRAG_STATE();
        return;
      }

      // 阻止事件冒泡
      event.stopPropagation();

      let targetPath = this.externalDragState.targetPath;
      const position = this.externalDragState.position;

      if (position !== 'inside') {
        targetPath = this.getParentPath(targetPath) || this.getRootPath();
      }

      this.$emit('file-upload', {
        files,
        targetPath
      });

      this.CLEAR_EXTERNAL_DRAG_STATE();
    },

    getItemAtPosition(x, y) {
      // 只在当前组件的直接子元素中查找
      const treeItems = this.$el.querySelectorAll(':scope > .tree-item > .tree-item-content');

      for (const el of treeItems) {
        const rect = el.getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          // 获取对应的 tree-item 元素
          const treeItemEl = el.parentElement;
          const index = Array.from(
            this.$el.querySelectorAll(':scope > .tree-item')
          ).indexOf(treeItemEl);

          if (index >= 0 && index < this.items.length) {
            return { item: this.items[index], rect, element: el };
          }
        }
      }

      return { item: null, rect: null, element: null };
    },

    findItemByElement(element) {
      return null;
    },

    getFilesFromDataTransfer(dataTransfer) {
      const files = [];

      if (dataTransfer.items) {
        for (const item of dataTransfer.items) {
          if (item.kind === 'file') {
            const file = item.getAsFile();
            if (file) files.push(file);
          }
        }
      } else if (dataTransfer.files) {
        files.push(...Array.from(dataTransfer.files));
      }

      return files;
    },

    getRootPath() {
      return this.rootPath || '';
    }
  }
};
</script>

<style scoped>
.file-tree {
  user-select: none;
}

.tree-item-content {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding-right: 12px;
  cursor: pointer;
  transition: background 0.1s ease;
  position: relative;
}

.tree-item-content:hover {
  background: var(--bg-hover);
}

.tree-item-content.active {
  background: var(--bg-active);
}

.tree-item-content.dragging {
  opacity: 0.4;
  background: var(--bg-active);
}

.tree-item-content.drag-over-inside {
  background: var(--bg-hover);
  outline: 2px dashed var(--accent-primary);
  outline-offset: -2px;
  border-radius: 4px;
}

.tree-item-content.drag-over-before::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: -1px;
  height: 2px;
  background: var(--accent-primary);
  border-radius: 1px;
}

.tree-item-content.drag-over-after::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: var(--accent-primary);
  border-radius: 1px;
}

.folder-arrow {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.folder-arrow-placeholder {
  width: 16px;
  flex-shrink: 0;
}

.arrow-icon {
  transition: transform 0.1s ease;
}

.arrow-icon.expanded {
  transform: rotate(90deg);
}

.item-icon {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.folder-icon {
  color: var(--accent-warning);
}

.item-name {
  font-size: 13px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 外部拖拽时的文件夹高亮 */
.tree-item-content.drag-over-external {
  background: var(--bg-hover);
  outline: 2px dashed #4caf50;
  outline-offset: -2px;
  border-radius: 4px;
}

/* 外部拖拽的顶部指示线 */
.tree-item-content.drag-over-external-before::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 2px;
  background: #4caf50;
  border-radius: 1px;
  z-index: 1;
}

/* 外部拖拽的底部指示线 */
.tree-item-content.drag-over-external-after::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: #4caf50;
  border-radius: 1px;
  z-index: 1;
}
</style>