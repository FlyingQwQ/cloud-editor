<template>
  <div class="settings-menu-overlay" v-if="visible" @click.self="$emit('close')">
    <div class="settings-menu" :style="menuStyle">
      <div class="menu-arrow"></div>
      <div class="menu-items">
        <!-- Settings -->
        <div class="menu-item" @click="openSettings">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
          <span>{{ $t('settings.settings') || 'Settings' }}</span>
        </div>

        <!-- Keyboard Shortcuts -->
        <div class="menu-item" @click="openKeyboardShortcuts">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="4" width="20" height="16" rx="2"/>
            <line x1="6" y1="8" x2="6" y2="8"/>
            <line x1="10" y1="8" x2="10" y2="8"/>
            <line x1="14" y1="8" x2="14" y2="8"/>
            <line x1="18" y1="8" x2="18" y2="8"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
          <span>{{ $t('settings.keyboardShortcuts') || 'Keyboard Shortcuts' }}</span>
        </div>

        <!-- Command Palette -->
        <div class="menu-item" @click="openCommandPalette">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="4 17 10 11 4 5"/>
            <line x1="12" y1="19" x2="20" y2="19"/>
          </svg>
          <span>{{ $t('settings.commandPalette') || 'Command Palette' }}</span>
          <span class="shortcut">F1</span>
        </div>

        <div class="menu-divider"></div>

        <!-- Extensions -->
        <div class="menu-item" @click="openExtensions">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="7"/>
            <rect x="14" y="3" width="7" height="7"/>
            <rect x="14" y="14" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/>
          </svg>
          <span>{{ $t('sidebar.pluginManager') || 'Extensions' }}</span>
        </div>

        <!-- Themes -->
        <div class="menu-item" @click="openThemes">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/>
            <line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/>
            <line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
          </svg>
          <span>{{ $t('settings.themes') || 'Color Theme' }}</span>
        </div>

        <div class="menu-divider"></div>

        <!-- Plugin contributed items -->
        <div class="plugin-menu-items" v-if="pluginMenuItems.length > 0">
          <div
            v-for="item in pluginMenuItems"
            :key="item.id"
            class="menu-item"
            @click="executePluginMenuItem(item)"
          >
            <span v-if="item.icon" v-html="item.icon"></span>
            <span>{{ item.label }}</span>
          </div>
          <div class="menu-divider"></div>
        </div>

        <!-- About -->
        <div class="menu-item" @click="openAbout">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="16" x2="12" y2="12"/>
            <line x1="12" y1="8" x2="12" y2="8"/>
          </svg>
          <span>{{ $t('settings.about') || 'About' }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { CommandRegistry } from '../extensions/registries/CommandRegistry';
import { MenuRegistry, MenuLocations } from '../extensions/registries/MenuRegistry';

export default {
  name: 'SettingsMenu',

  props: {
    visible: {
      type: Boolean,
      default: false
    },
    position: {
      type: Object,
      default: () => ({ bottom: 16, left: 56 })
    }
  },

  data() {
    return {
      pluginMenuItems: []
    };
  },

  computed: {
    menuStyle() {
      return {
        position: 'fixed',
        bottom: `${this.position.bottom}px`,
        left: `${this.position.left}px`
      };
    }
  },

  watch: {
    visible(newVal) {
      if (newVal) {
        this.loadPluginMenuItems();
      }
    }
  },

  methods: {
    close() {
      this.$emit('close');
    },

    loadPluginMenuItems() {
      // Load menu items contributed by plugins
      const items = MenuRegistry.getMenuItems(MenuLocations.SIDEBAR_TITLE);
      this.pluginMenuItems = items.map(item => ({
        id: item.id,
        label: item.label || item.command,
        command: item.command,
        icon: item.icon
      }));
    },

    openSettings() {
      this.close();
      if (this.$eventBus) {
        this.$eventBus.$emit('open-settings-tab');
      }
    },

    openKeyboardShortcuts() {
      this.close();
      if (this.$eventBus) {
        this.$eventBus.$emit('open-shortcuts-tab');
      }
    },

    openCommandPalette() {
      this.close();
      if (this.$eventBus) {
        this.$eventBus.$emit('show-command-palette');
      }
    },

    openExtensions() {
      this.close();
      // Switch to extensions panel
      this.$emit('switch-panel', 'plugin-manager');
    },

    openThemes() {
      this.close();
      if (this.$eventBus) {
        this.$eventBus.$emit('open-themes-picker');
      }
    },

    openAbout() {
      this.close();
      if (this.$eventBus) {
        this.$eventBus.$emit('open-about-tab');
      }
    },

    executePluginMenuItem(item) {
      this.close();
      if (item.command) {
        CommandRegistry.executeCommand(item.command);
      }
    }
  }
};
</script>

<style scoped>
.settings-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1500;
}

.settings-menu {
  background: var(--bg-primary);
  border: 1px solid var(--border-primary);
  border-radius: 8px;
  padding: 8px 0;
  min-width: 220px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

.menu-arrow {
  position: absolute;
  left: -6px;
  bottom: 16px;
  width: 12px;
  height: 12px;
  background: var(--bg-primary);
  border-left: 1px solid var(--border-primary);
  border-bottom: 1px solid var(--border-primary);
  transform: rotate(45deg);
}

.menu-items {
  padding: 4px 0;
  max-height: 60vh;
  overflow-y: auto;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  cursor: pointer;
  color: var(--text-primary);
  transition: background 0.15s ease;
}

.menu-item:hover {
  background: var(--bg-hover);
}

.menu-item svg {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.menu-item span {
  font-size: 13px;
}

.menu-item .shortcut {
  font-size: 11px;
  color: var(--text-tertiary);
  font-family: 'JetBrains Mono', monospace;
  margin-left: auto;
}

.menu-divider {
  height: 1px;
  background: var(--border-primary);
  margin: 4px 0;
}

.plugin-menu-items {
  /* Plugin items section */
}
</style>
