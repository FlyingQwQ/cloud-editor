<template>
  <div class="side-panel-container" v-show="shouldShowContainer" :style="containerStyle">
    <!-- Right Sidebar Activity Bar (常驻面板图标入口) -->
    <div class="right-sidebar-activity-bar" v-if="pinnedPanels.length > 0 && hasVisiblePanels">
      <div
        v-for="panel in pinnedPanels"
        :key="panel.id"
        class="activity-icon"
        :class="{ active: activePanelId === panel.id && panel.visible }"
        :title="panel.title"
        @click="activatePinnedPanel(panel.id)"
      >
        <span v-if="panel.icon" v-html="panel.icon" class="icon-wrapper"></span>
        <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
        </svg>
      </div>
    </div>

    <!-- 面板内容区域：只在有可见面板时显示 -->
    <template v-if="hasVisiblePanels">
    <!-- Tabs: 只显示临时面板 (非 pinned) -->
    <div class="side-panel-tabs" v-if="temporaryVisiblePanels.length >= 1">
      <div class="tabs-left">
        <button
          v-for="panel in temporaryVisiblePanels"
          :key="panel.id"
          class="side-panel-tab"
          :class="{ active: activePanelId === panel.id }"
          @click="setActivePanel(panel.id)"
          @mouseup="handleTabMouseUp($event, panel.id)"
        >
          <span v-if="panel.icon" v-html="panel.icon" class="tab-icon"></span>
          <span class="tab-title">{{ panel.title }}</span>
          <!-- 关闭按钮在页签内 -->
          <span class="tab-close" @click.stop="closePanel(panel.id)" title="关闭">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </span>
        </button>
      </div>
      <!-- 隐藏按钮在 tabs 最右边 -->
      <button class="tabs-hide-btn" @click="hideAllPanels" title="隐藏面板">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
      </button>
    </div>
    <div class="side-panel-header">
      <span class="side-panel-title">{{ activePanel?.title || '' }}</span>
      <div class="side-panel-actions">
        <button class="side-panel-btn" @click="refresh" title="刷新" v-if="activePanel">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M23 4v6h-6M1 20v-6h6"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
        </button>
        <!-- 只在 tabs 不显示时才在 header 显示关闭和隐藏按钮 -->
        <template v-if="temporaryVisiblePanels.length < 1">
          <button v-if="showCloseButton" class="side-panel-btn" @click="closeCurrentPanel" title="关闭面板">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
          <button class="side-panel-btn" @click="hideAllPanels" title="隐藏面板">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
        </template>
      </div>
    </div>
    <div class="side-panel-content">
      <template v-for="panel in visiblePanels">
        <component
          v-if="getComponent(panel)"
          :is="getComponent(panel)"
          :key="panel.id"
          :ref="panel.id"
          :panel-id="panel.id"
          v-show="activePanelId === panel.id"
          @close="closeCurrentPanel"
        />
      </template>
      <div v-if="activePanel && !getComponent(activePanel)" class="side-panel-empty">
        无内容
      </div>
    </div>
    </template>
    <!-- Resize Handle -->
    <div
      v-if="hasVisiblePanels"
      class="resize-handle"
      @mousedown="startResize"
    ></div>
  </div>
</template>

<script>
import { PanelRegistry, PanelLocation } from '../extensions/registries/PanelRegistry';
import { ComponentRegistry } from '../extensions/registries/ComponentRegistry';

export default {
  name: 'SidePanelContainer',
  props: {
    location: {
      type: String,
      default: PanelLocation.RIGHT,
      validator: (value) => [PanelLocation.RIGHT, PanelLocation.LEFT].includes(value)
    },
    defaultWidth: {
      type: Number,
      default: 400
    },
    minWidth: {
      type: Number,
      default: 200
    },
    maxWidth: {
      type: Number,
      default: 800
    }
  },
  data() {
    return {
      panels: [],
      activePanelId: null,
      width: this.defaultWidth,
      isResizing: false,
      manuallyHidden: false  // 手动隐藏状态
    };
  },
  computed: {
    visiblePanels() {
      return this.panels.filter(p => p.visible);
    },
    // 只有有可见面板时才显示容器内容
    hasVisiblePanels() {
      return this.visiblePanels.length > 0 && !this.manuallyHidden;
    },
    // 容器可见条件：有可见面板内容时才显示
    // pinned 面板图标仅在面板区域可见时显示，不单独撑开容器
    shouldShowContainer() {
      return this.visiblePanels.length > 0 && !this.manuallyHidden;
    },
    activePanel() {
      return this.panels.find(p => p.id === this.activePanelId);
    },
    containerStyle() {
      return {
        width: `${this.width}px`
      };
    },
    isRightPanel() {
      return this.location === PanelLocation.RIGHT;
    },
    // 常驻面板列表（所有注册的常驻面板，无论是否可见）
    pinnedPanels() {
      return PanelRegistry.getPinnedPanelsByLocation(this.location);
    },
    // 临时可见面板（非 pinned 且可见）
    temporaryVisiblePanels() {
      return this.visiblePanels.filter(p => !p.pinned);
    },
    // 是否显示关闭按钮（临时面板才显示）
    showCloseButton() {
      const active = this.activePanel;
      return active && !active.pinned;
    }
  },
  methods: {
    getComponent(panel) {
      if (!panel) return null;
      const comp = panel.component;
      // If component is a string, resolve from ComponentRegistry
      if (typeof comp === 'string') {
        return ComponentRegistry.get(comp);
      }
      return comp;
    },
    loadPanels() {
      this.panels = PanelRegistry.getPanelsByLocation(this.location);

      // 获取 PanelRegistry 中的活动面板
      const registryActiveId = PanelRegistry.activePanelId;

      // 如果 PanelRegistry 中有活动面板且可见，使用它
      if (registryActiveId && this.visiblePanels.find(p => p.id === registryActiveId)) {
        this.activePanelId = registryActiveId;
        return;
      }

      // 如果当前活动面板仍然可见，保持不变
      if (this.activePanelId && this.visiblePanels.find(p => p.id === this.activePanelId)) {
        return;
      }

      // 否则选择第一个可见面板
      const firstVisible = this.visiblePanels[0];
      if (firstVisible) {
        this.activePanelId = firstVisible.id;
        PanelRegistry.setActivePanel(firstVisible.id);
      } else {
        this.activePanelId = null;
      }
    },
    setActivePanel(id) {
      const panel = this.panels.find(p => p.id === id);
      if (panel && !panel.visible) {
        // Show panel if it's hidden
        PanelRegistry.showPanel(id);
      }
      // 取消手动隐藏状态
      this.manuallyHidden = false;
      this.activePanelId = id;
      PanelRegistry.setActivePanel(id);

      // Emit event to notify extensions to update panel content
      if (this.$eventBus) {
        this.$eventBus.$emit('webview-panel-show', { id });
      }
    },
    refresh() {
      const panelRef = this.$refs[this.activePanelId];
      if (panelRef && typeof panelRef.refresh === 'function') {
        panelRef.refresh();
      }
    },
    handleTabMouseUp(event, panelId) {
      // 鼠标中键点击（button === 1）关闭页签
      if (event.button === 1) {
        event.preventDefault();
        this.closePanel(panelId);
      }
    },
    closePanel(id) {
      PanelRegistry.hidePanel(id);
      this.$emit('close', id);
    },
    closeCurrentPanel() {
      const panel = this.activePanel;
      if (panel) {
        PanelRegistry.hidePanel(panel.id);
        this.$emit('close', panel.id);
      }
    },
    hideAllPanels() {
      // 隐藏所有可见面板并设置手动隐藏状态
      this.visiblePanels.forEach(panel => {
        PanelRegistry.hidePanel(panel.id);
      });
      this.activePanelId = null;
      this.manuallyHidden = true;
    },
    showPanels() {
      // 显示面板区域
      this.manuallyHidden = false;
    },
    toggleVisibility() {
      // 切换面板区域可见性
      this.manuallyHidden = !this.manuallyHidden;
    },
    // 激活常驻面板
    activatePinnedPanel(panelId) {
      const panel = this.panels.find(p => p.id === panelId);
      if (panel) {
        // 如果面板不可见，显示它
        if (!panel.visible) {
          PanelRegistry.showPanel(panelId);
        }
        // 设置为活动面板
        this.setActivePanel(panelId);
      }
    },
    handlePanelChange() {
      this.loadPanels();
      // 当有可见面板时，取消手动隐藏状态
      if (this.visiblePanels.length > 0) {
        this.manuallyHidden = false;
      }
      // 如果有活动面板（通过 showPanel 设置），也取消手动隐藏
      if (PanelRegistry.activePanelId) {
        this.manuallyHidden = false;
      }
    },
    startResize(e) {
      this.isResizing = true;
      document.addEventListener('mousemove', this.handleResize);
      document.addEventListener('mouseup', this.stopResize);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    handleResize(e) {
      if (!this.isResizing) return;

      // For right panel, resize from left edge
      // For left panel, resize from right edge
      let newWidth;
      if (this.isRightPanel) {
        // Calculate width based on distance from right edge of viewport
        const containerRect = this.$el.getBoundingClientRect();
        newWidth = containerRect.right - e.clientX;
      } else {
        // For left panel, calculate width based on distance from left edge
        const containerRect = this.$el.getBoundingClientRect();
        newWidth = e.clientX - containerRect.left;
      }

      // Clamp width to min/max
      newWidth = Math.min(this.maxWidth, Math.max(this.minWidth, newWidth));
      this.width = newWidth;
    },
    stopResize() {
      this.isResizing = false;
      document.removeEventListener('mousemove', this.handleResize);
      document.removeEventListener('mouseup', this.stopResize);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  },
  mounted() {
    this.loadPanels();
    PanelRegistry.onDidChangePanels(this.handlePanelChange);
  },
  beforeDestroy() {
    document.removeEventListener('mousemove', this.handleResize);
    document.removeEventListener('mouseup', this.stopResize);
  }
};
</script>

<style scoped>
.side-panel-container {
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
  border-left: 1px solid var(--border-primary);
  flex-shrink: 0;
  position: relative;
}

/* Right Sidebar Activity Bar */
.right-sidebar-activity-bar {
  display: flex;
  align-items: center;
  padding: 4px 8px;
  background: var(--bg-tertiary);
  border-bottom: 1px solid var(--border-primary);
  gap: 4px;
  flex-shrink: 0;
}

.activity-icon {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
}

.activity-icon:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.activity-icon.active {
  color: var(--text-primary);
  background: var(--bg-active);
  position: relative;
}

.activity-icon.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 16px;
  height: 2px;
  background: var(--accent-primary);
  border-radius: 1px;
}

.activity-icon .icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
}

.activity-icon .icon-wrapper :deep(svg) {
  width: 18px;
  height: 18px;
}

.side-panel-tabs {
  display: flex;
  align-items: center;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
}

.tabs-left {
  display: flex;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
}

.tabs-left::-webkit-scrollbar {
  height: 4px;
}

.tabs-left::-webkit-scrollbar-track {
  background: transparent;
}

.tabs-left::-webkit-scrollbar-thumb {
  background: var(--border-secondary);
  border-radius: 2px;
}

.tabs-left::-webkit-scrollbar-thumb:hover {
  background: var(--text-secondary);
}

.side-panel-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 12px;
  white-space: nowrap;
  border-bottom: 2px solid transparent;
  transition: all 0.15s ease;
}

.side-panel-tab:hover {
  color: var(--text-primary);
  background: var(--bg-hover);
}

.side-panel-tab.active {
  color: var(--text-primary);
  border-bottom-color: var(--accent-primary);
}

.tab-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
}

.tab-icon :deep(svg) {
  width: 16px;
  height: 16px;
}

.tab-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-left: 4px;
  border-radius: 2px;
  opacity: 0;
  transition: opacity 0.15s ease, background 0.15s ease;
}

.tab-close:hover {
  background: var(--bg-tertiary);
}

.side-panel-tab:hover .tab-close,
.side-panel-tab.active .tab-close {
  opacity: 1;
}

.tabs-hide-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 32px;
  border: none;
  background: var(--bg-secondary);
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
  flex-shrink: 0;
  border-left: 1px solid var(--border-primary);
}

.tabs-hide-btn:hover {
  color: var(--text-primary);
  background: var(--bg-hover);
}

.side-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
  height: 36px;
  flex-shrink: 0;
}

.side-panel-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.side-panel-actions {
  display: flex;
  gap: 4px;
}

.side-panel-btn {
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

.side-panel-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.side-panel-content {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.side-panel-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text-secondary);
  font-size: 13px;
}

.resize-handle {
  position: absolute;
  top: 0;
  left: 0;
  width: 4px;
  height: 100%;
  cursor: col-resize;
  background: transparent;
  transition: background 0.15s ease;
  z-index: 10;
}

.resize-handle:hover {
  background: var(--accent-primary);
}
</style>
