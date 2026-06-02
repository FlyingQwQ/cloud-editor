<template>
  <div class="my-permissions-page">
    <div class="page-header">
      <h2>{{ $t('auth.myPermissions') || '我的权限' }}</h2>
    </div>

    <div class="permissions-content">
      <!-- User Info Section -->
      <div class="user-info-card">
        <div class="user-avatar-large">
          <img v-if="user?.avatar" :src="user.avatar" alt="avatar" />
          <svg v-else width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <div class="user-details">
          <div class="user-name">{{ userDisplayName }}</div>
          <div class="user-role">{{ roleDisplay }}</div>
        </div>
      </div>

      <!-- Roles Section -->
      <div class="section">
        <h3>{{ $t('auth.myRoles') || '我的角色' }}</h3>
        <div class="role-list">
          <span class="role-tag" v-for="role in roles" :key="role" :class="getRoleClass(role)">
            {{ getRoleName(role) }}
          </span>
          <div class="empty-state" v-if="roles.length === 0">
            {{ $t('auth.noRoles') || '暂无角色' }}
          </div>
        </div>
      </div>

      <!-- Permissions Section -->
      <div class="section">
        <h3>{{ $t('auth.myPermissions') || '我的权限' }}</h3>
        <div class="permission-list">
          <div class="permission-group" v-for="group in permissionGroups" :key="group.name">
            <div class="group-header">{{ group.name }}</div>
            <div class="group-items">
              <span class="perm-tag" v-for="perm in group.items" :key="perm.code">
                {{ perm.name }}
              </span>
            </div>
          </div>
          <div class="empty-state" v-if="permissions.length === 0">
            {{ $t('auth.noPermissions') || '暂无权限' }}
          </div>
        </div>
      </div>

      <!-- Directory Permissions Section -->
      <div class="section">
        <h3>{{ $t('auth.myDirectoryPermissions') || '我的目录权限' }}</h3>
        <div class="directory-list">
          <div class="directory-item" v-for="dir in allowedDirectories" :key="dir.path">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#e5c07b" stroke="none">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
            <span class="dir-path">{{ dir.path }}</span>
            <span class="dir-perm" :class="dir.permissionType">{{ getPermTypeName(dir.permissionType) }}</span>
          </div>
          <div class="empty-state" v-if="allowedDirectories.length === 0">
            {{ $t('auth.noDirectoryPermissions') || '暂无目录权限' }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters } from 'vuex';

export default {
  name: 'MyPermissionsPage',
  computed: {
    ...mapGetters('auth', ['user', 'userDisplayName', 'roles', 'permissions', 'allowedDirectories']),

    roleDisplay() {
      if (this.roles.includes('ROLE_ADMIN')) return this.$t('auth.roleAdmin') || '管理员';
      if (this.roles.includes('ROLE_USER')) return this.$t('auth.roleUser') || '用户';
      return this.$t('auth.roleGuest') || '访客';
    },

    permissionGroups() {
      const groups = {};
      const permMap = {
        'file:read': { name: this.$t('auth.permFileRead') || '文件读取', group: '文件' },
        'file:write': { name: this.$t('auth.permFileWrite') || '文件写入', group: '文件' },
        'file:delete': { name: this.$t('auth.permFileDelete') || '文件删除', group: '文件' },
        'terminal:access': { name: this.$t('auth.permTerminalAccess') || '终端访问', group: '终端' },
        'terminal:write': { name: this.$t('auth.permTerminalWrite') || '终端写入', group: '终端' },
        'settings:manage': { name: this.$t('auth.permSettingsManage') || '设置管理', group: '系统' },
        'user:manage': { name: this.$t('auth.permUserManage') || '用户管理', group: '系统' },
        'role:manage': { name: this.$t('auth.permRoleManage') || '角色管理', group: '系统' },
        'permission:manage': { name: this.$t('auth.permPermissionManage') || '权限管理', group: '系统' }
      };

      for (const perm of this.permissions) {
        const info = permMap[perm] || { name: perm, group: '其他' };
        if (!groups[info.group]) {
          groups[info.group] = { name: info.group, items: [] };
        }
        groups[info.group].items.push({ code: perm, name: info.name });
      }

      return Object.values(groups);
    }
  },
  methods: {
    getRoleClass(role) {
      if (role === 'ROLE_ADMIN') return 'admin';
      if (role === 'ROLE_USER') return 'user';
      return 'guest';
    },

    getRoleName(role) {
      if (role === 'ROLE_ADMIN') return this.$t('auth.roleAdmin') || '管理员';
      if (role === 'ROLE_USER') return this.$t('auth.roleUser') || '用户';
      if (role === 'ROLE_GUEST') return this.$t('auth.roleGuest') || '访客';
      return role;
    },

    getPermTypeName(type) {
      if (type === 'read') return this.$t('auth.permRead') || '只读';
      if (type === 'write') return this.$t('auth.permWrite') || '读写';
      if (type === 'full') return this.$t('auth.permFull') || '完全控制';
      return type;
    }
  }
};
</script>

<style scoped>
.my-permissions-page {
  padding: 24px;
  height: 100%;
  overflow: auto;
  background: var(--bg-primary);
}

.page-header {
  margin-bottom: 24px;
}

.page-header h2 {
  margin: 0;
  font-size: 20px;
  color: var(--text-primary);
}

.permissions-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.user-info-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--bg-secondary);
  border-radius: 8px;
  border: 1px solid var(--border-primary);
}

.user-avatar-large {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--accent-primary);
  color: white;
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
  font-size: 16px;
  font-weight: 500;
  color: var(--text-primary);
}

.user-role {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.section {
  background: var(--bg-secondary);
  border-radius: 8px;
  border: 1px solid var(--border-primary);
  padding: 16px;
}

.section h3 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.role-list {
  display: flex;
  gap: 8px;
}

.role-tag {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 500;
}

.role-tag.admin {
  background: rgba(244, 67, 54, 0.2);
  color: #f44336;
}

.role-tag.user {
  background: rgba(33, 150, 243, 0.2);
  color: #2196f3;
}

.role-tag.guest {
  background: rgba(158, 158, 158, 0.2);
  color: #9e9e9e;
}

.permission-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.permission-group {
  padding: 12px;
  background: var(--bg-tertiary);
  border-radius: 6px;
}

.group-header {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.group-items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.perm-tag {
  display: inline-block;
  padding: 3px 8px;
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
  border-radius: 4px;
  font-size: 12px;
}

.directory-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.directory-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: var(--bg-tertiary);
  border-radius: 6px;
}

.dir-path {
  flex: 1;
  font-size: 13px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dir-perm {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.dir-perm.read {
  background: rgba(33, 150, 243, 0.2);
  color: #2196f3;
}

.dir-perm.write {
  background: rgba(255, 152, 0, 0.2);
  color: #ff9800;
}

.dir-perm.full {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
}

.empty-state {
  padding: 16px;
  text-align: center;
  color: var(--text-secondary);
  font-size: 13px;
}
</style>