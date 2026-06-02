<template>
  <aside class="sidebar">
    <div class="sidebar-top">
      <div
        v-for="item in allSidebarItems"
        :key="item.id"
        class="sidebar-icon"
        :class="{ active: activePanel === item.id }"
        :title="item.title"
        @click="handleItemClick(item)"
      >
        <!-- Dynamic icon rendering -->
        <div class="icon-wrapper" v-html="getIconSvg(item)"></div>
      </div>
    </div>

    <div class="sidebar-bottom">
      <!-- User Button -->
      <UserButton
        v-if="isLoggedIn"
        ref="userBtn"
        @click="showUserMenu"
      />

      <!-- Login Button (when not logged in) -->
      <div
        v-else
        class="sidebar-icon login-icon"
        :title="$t('auth.login') || '登录'"
        @click="showLoginModal"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
          <polyline points="10 17 15 12 10 7"/>
          <line x1="15" y1="12" x2="3" y2="12"/>
        </svg>
      </div>

      <!-- Settings Button -->
      <div
        ref="settingsBtn"
        class="sidebar-icon"
        :title="$t('sidebar.settings')"
        @click="openSettingsMenu"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      </div>
    </div>

    <!-- Settings Menu -->
    <SettingsMenu
      :visible="showSettingsMenu"
      :position="settingsMenuPos"
      @close="showSettingsMenu = false"
      @switch-panel="handleSwitchPanel"
    />

    <!-- User Menu -->
    <UserMenu
      :visible="showUserMenuModal"
      :position="userMenuPos"
      @close="showUserMenuModal = false"
      @open-user-manage="openUserManage"
      @open-role-manage="openRoleManage"
      @open-permission-manage="openPermissionManage"
      @open-my-permissions="openMyPermissions"
      @logout="handleLogout"
    />
  </aside>
</template>

<script>
import { mapGetters, mapActions } from 'vuex';
import { ViewRegistry } from '../extensions';
import SettingsMenu from './SettingsMenu.vue';
import UserButton from './auth/UserButton.vue';
import UserMenu from './auth/UserMenu.vue';

// Built-in icons (system components only)
const BUILTIN_ICONS = {
  'explorer': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  'search': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>',
  'plugin-manager': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
  'default': '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>'
};

export default {
  name: 'Sidebar',

  components: {
    SettingsMenu,
    UserButton,
    UserMenu
  },

  props: {
    activePanel: {
      type: String,
      default: 'explorer'
    }
  },

  data() {
    return {
      registeredViews: [],
      showSettingsMenu: false,
      showUserMenuModal: false,
      settingsMenuPos: { bottom: 0, left: 56 },
      userMenuPos: { bottom: 0, left: 56 }
    };
  },

  computed: {
    ...mapGetters('extensions', ['views']),
    ...mapGetters('auth', ['isLoggedIn']),

    sidebarItems() {
      return [
        { id: 'explorer', title: this.$t('sidebar.explorer'), order: 1 },
        { id: 'search', title: this.$t('sidebar.search'), order: 2 },
        { id: 'plugin-manager', title: this.$t('sidebar.pluginManager'), order: 3 }
      ];
    },

    allSidebarItems() {
      // Combine static items with registered views
      const allItems = [...this.sidebarItems];

      // Add registered views from local state
      for (const view of this.registeredViews) {
        if (!allItems.find(i => i.id === view.id)) {
          allItems.push({
            id: view.id,
            title: view.title,
            order: view.order || 100,
            icon: view.icon  // Pass through icon from view registration
          });
        }
      }

      // Sort by order
      return allItems.sort((a, b) => a.order - b.order);
    }
  },

  created() {
    // Listen for view registration changes
    ViewRegistry.onDidChangeViews(() => {
      this.registeredViews = ViewRegistry.getSidebarViews();
    });

    // Initial load
    this.registeredViews = ViewRegistry.getSidebarViews();
  },

  methods: {
    ...mapActions('auth', ['logout']),

    handleItemClick(item) {
      this.$emit('panel-change', item.id);
    },

    openSettingsMenu() {
      const el = this.$refs.settingsBtn;
      if (el) {
        const rect = el.getBoundingClientRect();
        // Arrow is at bottom:16px inside menu, so menu bottom = icon_center_y - 16
        this.settingsMenuPos = {
          bottom: window.innerHeight - rect.top - rect.height / 2 - 16,
          left: rect.right + 8
        };
      }
      this.showSettingsMenu = true;
    },

    handleSwitchPanel(panelId) {
      this.$emit('panel-change', panelId);
    },

    showUserMenu() {
      const el = this.$refs.userBtn?.$el;
      if (el) {
        const rect = el.getBoundingClientRect();
        this.userMenuPos = {
          bottom: window.innerHeight - rect.top - rect.height / 2 - 16,
          left: rect.right + 8
        };
      }
      this.showUserMenuModal = true;
    },

    showLoginModal() {
      this.$emit('show-login');
    },

    openUserManage() {
      this.$emit('open-user-manage');
    },

    openRoleManage() {
      this.$emit('open-role-manage');
    },

    openPermissionManage() {
      this.$emit('open-permission-manage');
    },

    openMyPermissions() {
      this.$emit('open-my-permissions');
    },

    async handleLogout() {
      await this.logout();
      this.$emit('logout');
    },

    /**
     * Get icon SVG for a sidebar item
     * Supports: built-in icons, custom SVG strings from view registration
     */
    getIconSvg(item) {
      // If view registered with custom icon, use it
      if (item.icon && typeof item.icon === 'string') {
        return item.icon;
      }

      // Fall back to built-in icons
      return BUILTIN_ICONS[item.id] || BUILTIN_ICONS['default'];
    }
  }
};
</script>

<style scoped>
.sidebar {
  width: 48px;
  background: var(--bg-secondary);
  border-right: 1px solid var(--border-primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0;
  flex-shrink: 0;
}

.sidebar-top {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.sidebar-bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding-top: 8px;
  border-top: 1px solid var(--border-primary);
  margin-top: 8px;
}

.sidebar-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
}

.sidebar-icon:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.sidebar-icon.active {
  color: var(--text-primary);
  position: relative;
}

.sidebar-icon.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 2px;
  height: 24px;
  background: var(--accent-primary);
  border-radius: 0 2px 2px 0;
}

.icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-wrapper :deep(svg) {
  width: 20px;
  height: 20px;
}
</style>
