<template>
  <div class="editor-panel-container" v-if="hasVisiblePanelsValue">
    <!-- Panel Content -->
    <template v-for="panel in visiblePanelsList">
      <component
        :is="getComponent(panel)"
        :key="panel.id"
        :ref="panel.id"
        :panel-id="panel.id"
        v-show="activePanelId === panel.id"
        v-bind="panel.props || {}"
        @close="closeCurrentPanel"
      />
    </template>
    <div v-if="activePanel && !getComponent(activePanel)" class="editor-panel-empty">
      无内容
    </div>
  </div>
</template>

<script>
import { PanelRegistry, PanelLocation } from '../extensions/registries/PanelRegistry';
import { ComponentRegistry } from '../extensions/registries/ComponentRegistry';

export default {
  name: 'EditorPanelContainer',

  data() {
    return {
      panels: [],
      activePanelId: null,
      hasVisiblePanelsValue: false,
      visiblePanelsList: []
    };
  },

  computed: {
    hasVisiblePanels() {
      return this.hasVisiblePanelsValue;
    },
    activePanel() {
      return this.panels.find(p => p.id === this.activePanelId);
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
      this.panels = PanelRegistry.getPanelsByLocation(PanelLocation.EDITOR);
      this.updateVisiblePanels();

      // 获取 PanelRegistry 中的活动面板
      const registryActiveId = PanelRegistry.activePanelId;

      // 如果 PanelRegistry 中有活动面板且可见，使用它
      if (registryActiveId && this.visiblePanelsList.some(p => p.id === registryActiveId)) {
        this.activePanelId = registryActiveId;
        return;
      }

      // 如果当前活动面板仍然可见，保持不变
      if (this.activePanelId && this.visiblePanelsList.some(p => p.id === this.activePanelId)) {
        return;
      }

      // 否则选择第一个可见面板
      const firstVisible = this.visiblePanelsList[0];
      if (firstVisible) {
        this.activePanelId = firstVisible.id;
        PanelRegistry.setActivePanel(firstVisible.id);
      } else {
        this.activePanelId = null;
      }
    },

    updateVisiblePanels() {
      this.visiblePanelsList = this.panels.filter(p => p.visible);
      this.hasVisiblePanelsValue = this.visiblePanelsList.length > 0;
    },

    setActivePanel(id) {
      const panel = this.panels.find(p => p.id === id);
      if (panel && !panel.visible) {
        PanelRegistry.showPanel(id);
      }
      this.activePanelId = id;
      PanelRegistry.setActivePanel(id);

      // Emit event to notify extensions to update panel content
      if (this.$eventBus) {
        this.$eventBus.$emit('editor-panel-show', { id });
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

    handlePanelChange() {
      this.loadPanels();
    },

    refresh() {
      const panelRef = this.$refs[this.activePanelId];
      if (panelRef && typeof panelRef.refresh === 'function') {
        panelRef.refresh();
      }
    }
  },

  mounted() {
    this.loadPanels();
    PanelRegistry.onDidChangePanels(this.handlePanelChange);
    PanelRegistry.onDidChangeActivePanel((panelId) => {
      // Update activePanelId when active panel changes in registry
      const registryActiveId = PanelRegistry.activePanelId;
      if (registryActiveId && this.visiblePanelsList.some(p => p.id === registryActiveId)) {
        this.activePanelId = registryActiveId;
      }

      // Notify the newly active panel to refresh (for Monaco editor layout)
      this.$nextTick(() => {
        const panelRef = this.$refs[panelId];
        if (panelRef && Array.isArray(panelRef) && panelRef[0]) {
          if (typeof panelRef[0].refresh === 'function') {
            panelRef[0].refresh();
          }
        } else if (panelRef && typeof panelRef.refresh === 'function') {
          panelRef.refresh();
        }
      });
    });
  },

  beforeDestroy() {
    // Cleanup is handled by PanelRegistry
  }
};
</script>

<style scoped>
.editor-panel-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

.editor-panel-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text-secondary);
  font-size: 13px;
}
</style>
