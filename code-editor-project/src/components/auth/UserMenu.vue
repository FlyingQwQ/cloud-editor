<template>
  <div class="user-menu-overlay" v-if="visible" @click.self="$emit('close')">
    <div class="user-menu" :style="menuStyle">
      <div class="menu-arrow"></div>
      <div class="user-info">
        <div class="user-avatar-large">
          <img v-if="user?.avatar" :src="user.avatar" alt="avatar" />
          <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <div class="user-details">
          <div class="user-name">{{ userDisplayName }}</div>
          <div class="user-role">{{ roleDisplay }}</div>
        </div>
      </div>

      <div class="menu-divider"></div>

      <div class="menu-items">
        <!-- 用户管理 - 管理员可见 -->
        <div class="menu-item" @click="openUserManage" v-if="isAdmin">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          <span>{{ $t('auth.userManage') || '用户管理' }}</span>
        </div>

        <!-- 角色管理 - 管理员可见 -->
        <div class="menu-item" @click="openRoleManage" v-if="isAdmin">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5"/>
            <path d="M2 12l10 5 10-5"/>
          </svg>
          <span>{{ $t('auth.roleManage') || '角色管理' }}</span>
        </div>

        <!-- 权限管理 - 管理员可见 -->
        <div class="menu-item" @click="openPermissionManage" v-if="isAdmin">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
          <span>{{ $t('auth.permissionManage') || '权限管理' }}</span>
        </div>

        <!-- 我的权限 - 所有用户可见 -->
        <div class="menu-item" @click="openMyPermissions">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
          <span>{{ $t('auth.myPermissions') || '我的权限' }}</span>
        </div>

        <div class="menu-divider"></div>

        <div class="menu-item logout" @click="handleLogout">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span>{{ $t('auth.logout') || '退出登录' }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapActions } from 'vuex';

export default {
  name: 'UserMenu',
  props: {
    visible: Boolean,
    position: {
      type: Object,
      default: () => ({ bottom: 60, left: 56 })
    }
  },
  computed: {
    ...mapGetters('auth', ['user', 'userDisplayName', 'isAdmin', 'roles']),

    menuStyle() {
      return {
        position: 'fixed',
        bottom: `${this.position.bottom}px`,
        left: `${this.position.left}px`
      };
    },

    roleDisplay() {
      if (this.roles.includes('ROLE_ADMIN')) return this.$t('auth.roleAdmin') || '管理员';
      if (this.roles.includes('ROLE_USER')) return this.$t('auth.roleUser') || '用户';
      return this.$t('auth.roleGuest') || '访客';
    }
  },
  methods: {
    ...mapActions('auth', ['logout']),

    openUserManage() {
      this.$emit('close');
      this.$emit('open-user-manage');
    },

    openRoleManage() {
      this.$emit('close');
      this.$emit('open-role-manage');
    },

    openPermissionManage() {
      this.$emit('close');
      this.$emit('open-permission-manage');
    },

    openMyPermissions() {
      this.$emit('close');
      this.$emit('open-my-permissions');
    },

    async handleLogout() {
      await this.logout();
      this.$emit('close');
      this.$emit('logout');
    }
  }
};
</script>

<style scoped>
.user-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1500;
}

.user-menu {
  background: var(--bg-primary);
  border: 1px solid var(--border-primary);
  border-radius: 8px;
  padding: 8px 0;
  min-width: 200px;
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

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
}

.user-avatar-large {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-hover);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.user-avatar-large img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-details {
  flex: 1;
}

.user-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.user-role {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.menu-divider {
  height: 1px;
  background: var(--border-primary);
  margin: 4px 0;
}

.menu-items {
  padding: 4px 0;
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
}

.menu-item span {
  font-size: 13px;
}

.menu-item.logout {
  color: #f44336;
}

.menu-item.logout svg {
  color: #f44336;
}
</style>
