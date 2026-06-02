<template>
  <div class="tabs-bar" ref="tabsBar" @wheel="handleWheel">
    <div class="tabs">
      <!-- File/Special Tabs -->
      <div
        v-for="(tab, index) in tabs"
        :key="tab.path"
        class="tab"
        :class="{
          active: activeTab === tab.path && !hasActiveEditorPanel,
          dragging: draggedIndex === index,
          'drag-over-left': dragOverIndex === index && dragDirection === 'left',
          'drag-over-right': dragOverIndex === index && dragDirection === 'right',
          modified: tab.modified
        }"
        @click="$emit('tab-click', tab.path)"
        @mousedown="handleMouseDown($event, tab.path)"
        draggable="true"
        @dragstart="handleDragStart($event, index)"
        @dragover.prevent="handleDragOver($event, index)"
        @dragleave="handleDragLeave"
        @drop.prevent="handleDrop($event, index)"
        @dragend="handleDragEnd"
      >
        <span class="tab-modified" v-if="tab.modified">●</span>
        <span class="tab-icon" v-html="getTabIcon(tab)"></span>
        <span class="tab-name" :title="tab.name">{{ tab.name }}</span>
        <span class="tab-close" @click.stop="$emit('tab-close', tab.path)">×</span>
      </div>

      <!-- Editor Panel Tabs -->
      <div
        v-for="(panel, panelIndex) in visibleEditorPanels"
        :key="'panel-' + panel.id"
        class="tab panel-tab"
        :class="{
          active: activeEditorPanelId === panel.id
        }"
        @click="handleEditorPanelClick(panel.id)"
        @mousedown="handlePanelMouseDown($event, panel.id)"
      >
        <span class="tab-icon" v-if="panel.icon" v-html="panel.icon"></span>
        <span class="tab-name" :title="panel.title">{{ panel.title }}</span>
        <span class="tab-close" @click.stop="handleEditorPanelClose(panel.id)">×</span>
      </div>
    </div>
    <!-- Editor Title Actions (extension buttons) -->
    <div class="editor-title-actions">
      <div
        v-for="item in editorTitleItems"
        :key="item.id"
        class="title-action"
        :class="{ disabled: !item.enabled }"
        :title="item.tooltip || item.label"
        @click="handleTitleAction(item)"
      >
        <span v-html="renderIcon(item.icon)"></span>
      </div>
    </div>
  </div>
</template>

<script>
import { getFileIcon } from '../utils/fileIcons.js';
import { MenuRegistry, MenuLocations } from '../extensions/registries/MenuRegistry';
import { CommandRegistry } from '../extensions/registries/CommandRegistry';
import { PanelRegistry, PanelLocation } from '../extensions/registries/PanelRegistry';

export default {
  name: 'TabsBar',
  props: {
    tabs: {
      type: Array,
      default: () => []
    },
    activeTab: {
      type: String,
      default: null
    }
  },
  data() {
    return {
      draggedIndex: null,
      dragOverIndex: null,
      dragDirection: null,
      editorTitleItems: [],
      editorPanels: [],
      activeEditorPanelId: null
    };
  },
  computed: {
    visibleEditorPanels() {
      return this.editorPanels.filter(p => p.visible);
    },
    hasActiveEditorPanel() {
      return this.activeEditorPanelId && this.visibleEditorPanels.some(p => p.id === this.activeEditorPanelId);
    }
  },
  created() {
    // Load editor title menu items
    this.loadEditorTitleItems();

    // Load editor panels
    this.loadEditorPanels();

    // Listen for menu changes
    MenuRegistry.onDidChangeMenu((location) => {
      if (location === MenuLocations.EDITOR_TITLE) {
        this.loadEditorTitleItems();
      }
    });

    // Listen for panel changes
    PanelRegistry.onDidChangePanels(() => {
      this.loadEditorPanels();
    });
    PanelRegistry.onDidChangeActivePanel(() => {
      this.loadEditorPanels();
    });
  },
  methods: {
    loadEditorTitleItems() {
      const items = MenuRegistry.getMenuItems(MenuLocations.EDITOR_TITLE);
      this.editorTitleItems = items.map(item => ({
        id: item.id,
        command: item.command,
        label: item.label,
        icon: item.icon,
        tooltip: item.label,
        enabled: item.enabled !== false
      }));
    },

    loadEditorPanels() {
      this.editorPanels = PanelRegistry.getPanelsByLocation(PanelLocation.EDITOR);
      // Update active panel id from registry
      const registryActiveId = PanelRegistry.activePanelId;
      const visiblePanels = this.editorPanels.filter(p => p.visible);
      if (registryActiveId && visiblePanels.some(p => p.id === registryActiveId)) {
        this.activeEditorPanelId = registryActiveId;
      } else {
        // Don't auto-select, just reflect the registry state
        this.activeEditorPanelId = null;
      }
    },

    handleEditorPanelClick(panelId) {
      this.activeEditorPanelId = panelId;
      PanelRegistry.setActivePanel(panelId);
      this.$emit('editor-panel-click', panelId);
    },

    handleEditorPanelClose(panelId) {
      PanelRegistry.hidePanel(panelId);
      this.$emit('editor-panel-close', panelId);
    },

    handlePanelMouseDown(event, panelId) {
      // Middle mouse button (button === 1) closes the panel tab
      if (event.button === 1) {
        event.preventDefault();
        this.handleEditorPanelClose(panelId);
      }
    },

    handleTitleAction(item) {
      if (!item.enabled || !item.command) return;
      CommandRegistry.executeCommand(item.command);
    },

    renderIcon(icon) {
      if (!icon) return '';
      if (typeof icon === 'string' && icon.startsWith('<svg')) {
        return icon;
      }
      // Support $(icon) syntax
      return icon.replace(/\$\(([^)]+)\)/g, `<span class="codicon codicon-$1"></span>`);
    },
    handleMouseDown(event, path) {
      // Middle mouse button (button === 1) closes the tab
      if (event.button === 1) {
        event.preventDefault();
        this.$emit('tab-close', path);
      }
    },

    handleDragStart(event, index) {
      this.draggedIndex = index;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
      // Use a ghost image
      const ghost = event.target.cloneNode(true);
      ghost.style.opacity = '0.8';
      event.dataTransfer.setDragImage(ghost, 0, 0);
    },

    handleDragOver(event, index) {
      if (this.draggedIndex === null || this.draggedIndex === index) {
        return;
      }

      const rect = event.target.closest('.tab').getBoundingClientRect();
      const midX = rect.left + rect.width / 2;

      this.dragOverIndex = index;
      this.dragDirection = event.clientX < midX ? 'left' : 'right';
    },

    handleDragLeave() {
      this.dragOverIndex = null;
      this.dragDirection = null;
    },

    handleDrop(event, targetIndex) {
      if (this.draggedIndex === null) return;

      const sourceIndex = this.draggedIndex;

      // Calculate final target index based on direction
      let finalTargetIndex = targetIndex;
      if (this.dragDirection === 'right' && sourceIndex < targetIndex) {
        finalTargetIndex = targetIndex;
      } else if (this.dragDirection === 'left' && sourceIndex > targetIndex) {
        finalTargetIndex = targetIndex;
      }

      if (sourceIndex !== finalTargetIndex) {
        this.$emit('tab-reorder', { from: sourceIndex, to: finalTargetIndex });
      }

      this.resetDragState();
    },

    handleDragEnd() {
      this.resetDragState();
    },

    resetDragState() {
      this.draggedIndex = null;
      this.dragOverIndex = null;
      this.dragDirection = null;
    },

    getTabIcon(tab) {
      const filename = tab.name || tab.path?.split('/').pop() || 'file';
      return getFileIcon(filename, 14);
    },

    handleWheel(event) {
      if (!this.$refs.tabsBar) return;

      const tabsBar = this.$refs.tabsBar;
      const scrollAmount = event.deltaY || event.deltaX;

      // Only handle if there's actual scroll needed
      if (tabsBar.scrollWidth > tabsBar.clientWidth) {
        event.preventDefault();
        tabsBar.scrollLeft += scrollAmount;
      }
    }
  }
};
</script>

<style scoped>
.tabs-bar {
  height: 36px;
  background: var(--bg-tertiary);
  border-bottom: 1px solid var(--border-primary);
  display: flex;
  align-items: center;
  padding: 0 8px;
  overflow-x: auto;
  overflow-y: hidden;
  flex-shrink: 0;
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}

.tabs-bar:hover {
  scrollbar-color: var(--border-secondary) transparent;
}

/* Webkit browsers */
.tabs-bar::-webkit-scrollbar {
  height: 6px;
}

.tabs-bar::-webkit-scrollbar-thumb {
  background-color: transparent;
  border-radius: 3px;
}

.tabs-bar::-webkit-scrollbar-track {
  background-color: transparent;
}

.tabs-bar:hover::-webkit-scrollbar-thumb {
  background-color: var(--border-secondary);
}

.tabs-bar:hover::-webkit-scrollbar-thumb:hover {
  background-color: var(--text-secondary);
}

.tabs {
  display: flex;
  gap: 2px;
  height: 100%;
  align-items: center;
}

.tab {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: var(--bg-secondary);
  border-radius: 6px;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
  max-width: 200px;
  flex-shrink: 0;
  position: relative;
}

.tab:hover {
  background: var(--bg-primary);
  color: var(--text-primary);
}

.tab.active {
  background: var(--bg-primary);
  color: var(--text-primary);
  border-bottom: 2px solid var(--accent-primary);
  border-radius: 6px 6px 0 0;
}

.tab.dragging {
  opacity: 0.4;
}

.tab.drag-over-left::before {
  content: '';
  position: absolute;
  left: -2px;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--accent-primary);
  border-radius: 1px;
}

.tab.drag-over-right::after {
  content: '';
  position: absolute;
  right: -2px;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--accent-primary);
  border-radius: 1px;
}

.tab-icon {
  width: 14px;
  height: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tab-modified {
  font-size: 10px;
  color: var(--accent-primary);
  margin-right: -4px;
  flex-shrink: 0;
}

.tab-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tab-close {
  width: 18px;
  height: 18px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: var(--text-secondary);
  opacity: 0;
  transition: all 0.15s ease;
  flex-shrink: 0;
}

.tab:hover .tab-close {
  opacity: 0.6;
}

.tab-close:hover {
  opacity: 1;
  background: var(--bg-active);
  color: var(--text-primary);
}

/* Panel Tab Styles */
.tab.panel-tab {
  background: var(--bg-tertiary);
}

.tab.panel-tab:hover {
  background: var(--bg-secondary);
}

.tab.panel-tab.active {
  background: var(--bg-primary);
  border-bottom-color: var(--accent-secondary);
}

.tab.panel-tab .tab-icon :deep(svg) {
  width: 14px;
  height: 14px;
}

/* Editor Title Actions */
.editor-title-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-left: auto;
  padding-left: 8px;
}

.title-action {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
}

.title-action:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.title-action.disabled {
  opacity: 0.5;
  cursor: default;
}

.title-action :deep(svg) {
  width: 16px;
  height: 16px;
}

.title-action :deep(.codicon) {
  font-family: 'codicon';
  font-size: 16px;
}
</style>