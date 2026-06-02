<template>
  <div class="menu-bar">
    <div
      v-for="menu in menus"
      :key="menu.id"
      class="menu-item"
      :class="{ active: activeMenu === menu.id }"
      @click="toggleMenu(menu.id)"
      @mouseenter="activeMenu && openMenu(menu.id)"
    >
      <span class="menu-label">{{ menu.label }}</span>

      <!-- Dropdown Menu -->
      <div
        v-if="activeMenu === menu.id"
        class="menu-dropdown"
      >
        <!-- Separator -->
        <div v-for="(item, index) in menu.items" :key="index">
          <div v-if="item.separator" class="menu-separator"></div>

          <!-- Submenu -->
          <div
            v-else-if="item.submenu"
            class="menu-entry has-submenu"
            @mouseenter="activeSubmenu = item.id"
            @mouseleave="activeSubmenu = null"
          >
            <span class="entry-label">{{ item.label }}</span>
            <span class="entry-shortcut">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </span>

            <!-- Submenu Dropdown -->
            <div v-if="activeSubmenu === item.id" class="submenu-dropdown">
              <div
                v-for="(subItem, subIndex) in item.submenu"
                :key="subIndex"
                class="menu-entry"
                :class="{ disabled: subItem.disabled }"
                @click.stop="handleMenuClick(subItem)"
              >
                <span class="entry-label">{{ subItem.label }}</span>
                <span v-if="subItem.shortcut" class="entry-shortcut">{{ subItem.shortcut }}</span>
              </div>
            </div>
          </div>

          <!-- Regular Menu Item -->
          <div
            v-else
            class="menu-entry"
            :class="{ disabled: item.disabled }"
            @click.stop="handleMenuClick(item)"
          >
            <span class="entry-label">{{ item.label }}</span>
            <span v-if="item.shortcut" class="entry-shortcut">{{ item.shortcut }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Click outside to close -->
    <div v-if="activeMenu" class="menu-backdrop" @click="closeMenu"></div>
  </div>
</template>

<script>
export default {
  name: 'MenuBar',

  data() {
    return {
      activeMenu: null,
      activeSubmenu: null
    };
  },

  computed: {
    menus() {
      return [
        {
          id: 'file',
          label: this.$t('menu.file') || '文件',
          items: [
            { id: 'open-folder', label: this.$t('menu.openFolder') || '打开文件夹', shortcut: 'Ctrl+K Ctrl+O', action: 'open-folder-dialog' },
            { id: 'save', label: this.$t('menu.save') || '保存', shortcut: 'Ctrl+S', action: 'save-current-file' },
            { id: 'save-all', label: this.$t('menu.saveAll') || '全部保存', shortcut: 'Ctrl+K S', action: 'save-all-files' },
            { separator: true },
            { id: 'new-file', label: this.$t('menu.newFile') || '新建文件', shortcut: 'Ctrl+N', action: 'create-new-file' }
          ]
        },
        {
          id: 'edit',
          label: this.$t('menu.edit') || '编辑',
          items: [
            { id: 'undo', label: this.$t('menu.undo') || '撤销', shortcut: 'Ctrl+Z', action: 'editor-undo', disabled: true },
            { id: 'redo', label: this.$t('menu.redo') || '重做', shortcut: 'Ctrl+Y', action: 'editor-redo', disabled: true },
            { separator: true },
            { id: 'cut', label: this.$t('menu.cut') || '剪切', shortcut: 'Ctrl+X', action: 'editor-cut', disabled: true },
            { id: 'copy', label: this.$t('menu.copy') || '复制', shortcut: 'Ctrl+C', action: 'editor-copy', disabled: true },
            { id: 'paste', label: this.$t('menu.paste') || '粘贴', shortcut: 'Ctrl+V', action: 'editor-paste', disabled: true },
            { separator: true },
            { id: 'find', label: this.$t('menu.find') || '查找', shortcut: 'Ctrl+F', action: 'editor-find', disabled: true },
            { id: 'replace', label: this.$t('menu.replace') || '替换', shortcut: 'Ctrl+H', action: 'editor-replace', disabled: true }
          ]
        },
        {
          id: 'view',
          label: this.$t('menu.view') || '视图',
          items: [
            { id: 'command-palette', label: this.$t('menu.commandPalette') || '命令面板', shortcut: 'F1', action: 'show-command-palette' },
            { id: 'quick-open', label: this.$t('menu.quickOpen') || '快速打开', shortcut: 'Ctrl+P', action: 'show-quick-open' },
            { id: 'goto-line', label: this.$t('menu.gotoLine') || '转到行', shortcut: 'Ctrl+G', action: 'goto-line' },
            { separator: true },
            { id: 'toggle-sidebar', label: this.$t('menu.toggleSidebar') || '切换侧边栏', shortcut: 'Ctrl+B', action: 'toggle-sidebar' },
            { id: 'toggle-terminal', label: this.$t('menu.toggleTerminal') || '切换终端', shortcut: 'Ctrl+`', action: 'toggle-terminal' },
            { separator: true },
            {
              id: 'appearance',
              label: this.$t('menu.appearance') || '外观',
              submenu: [
                { id: 'theme', label: this.$t('menu.colorTheme') || '颜色主题', shortcut: 'Ctrl+K Ctrl+T', action: 'open-themes-picker' },
                { separator: true },
                { id: 'zoom-in', label: this.$t('menu.zoomIn') || '放大', shortcut: 'Ctrl++', action: 'zoom-in' },
                { id: 'zoom-out', label: this.$t('menu.zoomOut') || '缩小', shortcut: 'Ctrl+-', action: 'zoom-out' }
              ]
            }
          ]
        },
        {
          id: 'terminal',
          label: this.$t('menu.terminal') || '终端',
          items: [
            { id: 'new-terminal', label: this.$t('menu.newTerminal') || '新建终端', shortcut: 'Ctrl+Shift+`', action: 'new-terminal' },
            { separator: true },
            {
              id: 'terminal-profile',
              label: this.$t('menu.terminalProfile') || '终端配置文件',
              submenu: [
                { id: 'bash', label: 'bash', action: 'new-terminal-bash' },
                { id: 'powershell', label: 'PowerShell', action: 'new-terminal-powershell' },
                { id: 'cmd', label: 'Command Prompt', action: 'new-terminal-cmd' }
              ]
            }
          ]
        },
        {
          id: 'help',
          label: this.$t('menu.help') || '帮助',
          items: [
            { id: 'keyboard-shortcuts', label: this.$t('menu.keyboardShortcuts') || '键盘快捷方式', shortcut: 'Ctrl+K Ctrl+S', action: 'open-shortcuts-tab' },
            { id: 'about', label: this.$t('menu.about') || '关于', action: 'open-about-tab' }
          ]
        }
      ];
    }
  },

  methods: {
    toggleMenu(menuId) {
      if (this.activeMenu === menuId) {
        this.closeMenu();
      } else {
        this.activeMenu = menuId;
        this.activeSubmenu = null;
      }
    },

    openMenu(menuId) {
      if (this.activeMenu && this.activeMenu !== menuId) {
        this.activeMenu = menuId;
        this.activeSubmenu = null;
      }
    },

    closeMenu() {
      this.activeMenu = null;
      this.activeSubmenu = null;
    },

    handleMenuClick(item) {
      if (item.disabled || !item.action) return;

      this.$eventBus.$emit(item.action);
      this.closeMenu();
    }
  }
};
</script>

<style scoped>
.menu-bar {
  display: flex;
  align-items: center;
  height: 28px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
  padding: 0 8px;
  position: relative;
}

.menu-item {
  position: relative;
  padding: 0 10px;
  height: 100%;
  display: flex;
  align-items: center;
  cursor: pointer;
  border-radius: 4px;
}

.menu-item:hover,
.menu-item.active {
  background: var(--bg-hover);
}

.menu-label {
  font-size: 12px;
  color: var(--text-primary);
}

.menu-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 200px;
  background: var(--bg-primary);
  border: 1px solid var(--border-primary);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  padding: 4px 0;
  z-index: 1000;
}

.menu-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  cursor: pointer;
  position: relative;
}

.menu-entry:hover:not(.disabled) {
  background: var(--bg-hover);
}

.menu-entry.disabled {
  opacity: 0.5;
  cursor: default;
}

.menu-entry.has-submenu {
  position: relative;
}

.entry-label {
  font-size: 12px;
  color: var(--text-primary);
}

.entry-shortcut {
  font-size: 11px;
  color: var(--text-secondary);
  margin-left: 24px;
  display: flex;
  align-items: center;
}

.menu-separator {
  height: 1px;
  background: var(--border-primary);
  margin: 4px 8px;
}

.submenu-dropdown {
  position: absolute;
  left: 100%;
  top: -4px;
  min-width: 180px;
  background: var(--bg-primary);
  border: 1px solid var(--border-primary);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  padding: 4px 0;
}

.menu-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
}
</style>
