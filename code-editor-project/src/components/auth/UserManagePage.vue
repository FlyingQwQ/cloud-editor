<template>
  <div class="user-manage-page">
    <div class="page-header">
      <h2>{{ $t('auth.userManage') || '用户管理' }}</h2>
      <button class="add-user-btn" @click="showAddUserModal = true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        <span>{{ $t('auth.addUser') || '添加用户' }}</span>
      </button>
    </div>

    <div class="users-table-container">
      <table class="users-table">
        <thead>
          <tr>
            <th>{{ $t('auth.username') || '用户名' }}</th>
            <th>{{ $t('auth.displayName') || '显示名' }}</th>
            <th>{{ $t('auth.email') || '邮箱' }}</th>
            <th>{{ $t('auth.role') || '角色' }}</th>
            <th>{{ $t('auth.status') || '状态' }}</th>
            <th>{{ $t('auth.actions') || '操作' }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.username }}</td>
            <td>{{ user.displayName || '-' }}</td>
            <td>{{ user.email || '-' }}</td>
            <td>
              <span class="role-tag" :class="getRoleClass(user.id)">
                {{ getRoleDisplay(user.id) }}
              </span>
            </td>
            <td>
              <span class="status-tag" :class="{ active: user.status === 1, disabled: user.status === 0 }">
                {{ user.status === 1 ? ($t('auth.active') || '正常') : ($t('auth.disabled') || '禁用') }}
              </span>
            </td>
            <td class="actions-cell">
              <button class="action-btn" @click="editUser(user)" :title="$t('auth.edit') || '编辑'">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="action-btn" @click="editDirectories(user)" :title="$t('auth.directoryPerm') || '目录权限'">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                </svg>
              </button>
              <button class="action-btn danger" @click="confirmDelete(user)" :title="$t('auth.delete') || '删除'">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="empty-state" v-if="users.length === 0">
        {{ $t('auth.noUsers') || '暂无用户' }}
      </div>
    </div>

    <!-- Add/Edit User Modal -->
    <div class="modal-overlay" v-if="showAddUserModal || editingUser" @click.self="closeUserModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ editingUser ? ($t('auth.editUser') || '编辑用户') : ($t('auth.addUser') || '添加用户') }}</h3>
          <button class="close-btn" @click="closeUserModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>{{ $t('auth.username') || '用户名' }}</label>
            <input type="text" v-model="userForm.username" :disabled="!!editingUser" />
          </div>
          <div class="form-group" v-if="!editingUser">
            <label>{{ $t('auth.password') || '密码' }}</label>
            <input type="password" v-model="userForm.password" />
          </div>
          <div class="form-group">
            <label>{{ $t('auth.displayName') || '显示名' }}</label>
            <input type="text" v-model="userForm.displayName" />
          </div>
          <div class="form-group">
            <label>{{ $t('auth.email') || '邮箱' }}</label>
            <input type="email" v-model="userForm.email" />
          </div>
          <div class="form-group">
            <label>{{ $t('auth.role') || '角色' }}</label>
            <select v-model="userForm.roleId">
              <option value="1">{{ $t('auth.roleAdmin') || '管理员' }}</option>
              <option value="2">{{ $t('auth.roleUser') || '用户' }}</option>
              <option value="3">{{ $t('auth.roleGuest') || '访客' }}</option>
            </select>
          </div>
          <div class="form-group" v-if="editingUser">
            <label>{{ $t('auth.status') || '状态' }}</label>
            <select v-model="userForm.status">
              <option :value="1">{{ $t('auth.active') || '正常' }}</option>
              <option :value="0">{{ $t('auth.disabled') || '禁用' }}</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="cancel-btn" @click="closeUserModal">{{ $t('common.cancel') || '取消' }}</button>
          <button class="save-btn" @click="saveUser" :disabled="saving">
            {{ saving ? ($t('common.saving') || '保存中...') : ($t('common.save') || '保存') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Directory Permissions Modal -->
    <div class="modal-overlay" v-if="editingDirectories" @click.self="editingDirectories = null">
      <div class="modal-content directory-modal">
        <div class="modal-header">
          <h3>{{ $t('auth.directoryPerm') || '目录权限' }} - {{ editingDirectories.username }}</h3>
          <button class="close-btn" @click="editingDirectories = null">&times;</button>
        </div>
        <div class="modal-body">
          <div class="directory-list">
            <div class="directory-item" v-for="(dir, index) in userDirectories" :key="index">
              <span class="dir-path">{{ dir.path }}</span>
              <span class="dir-perm" :class="dir.permissionType">{{ dir.permissionType }}</span>
              <button class="remove-dir-btn" @click="removeDirectory(dir)">&times;</button>
            </div>
            <div class="empty-state" v-if="userDirectories.length === 0">
              {{ $t('auth.noDirectories') || '暂无目录权限' }}
            </div>
          </div>
          <div class="add-directory-form">
            <input type="text" v-model="newDirectory.path" :placeholder="$t('auth.directoryPath') || '目录路径'" />
            <select v-model="newDirectory.permissionType">
              <option value="read">{{ $t('auth.permRead') || '只读' }}</option>
              <option value="write">{{ $t('auth.permWrite') || '读写' }}</option>
              <option value="full">{{ $t('auth.permFull') || '完全控制' }}</option>
            </select>
            <button class="add-dir-btn" @click="addDirectory">{{ $t('common.add') || '添加' }}</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div class="modal-overlay" v-if="deletingUser" @click.self="deletingUser = null">
      <div class="modal-content confirm-modal">
        <div class="modal-header">
          <h3>{{ $t('auth.confirmDelete') || '确认删除' }}</h3>
          <button class="close-btn" @click="deletingUser = null">&times;</button>
        </div>
        <div class="modal-body">
          <p>{{ $t('auth.deleteConfirm') || '确定要删除用户' }} "{{ deletingUser.username }}" ?</p>
        </div>
        <div class="modal-footer">
          <button class="cancel-btn" @click="deletingUser = null">{{ $t('common.cancel') || '取消' }}</button>
          <button class="delete-btn" @click="deleteUser">{{ $t('auth.delete') || '删除' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import authService from '../../services/authService';

export default {
  name: 'UserManagePage',
  data() {
    return {
      users: [],
      userRoles: {},
      showAddUserModal: false,
      editingUser: null,
      editingDirectories: null,
      deletingUser: null,
      saving: false,
      userForm: {
        username: '',
        password: '',
        displayName: '',
        email: '',
        roleId: '2',
        status: 1
      },
      userDirectories: [],
      newDirectory: {
        path: '',
        permissionType: 'read'
      }
    };
  },
  async created() {
    await this.loadUsers();
  },
  methods: {
    async loadUsers() {
      try {
        const response = await authService.getUsers();
        if (response.success) {
          this.users = response.data;
          // Load roles for each user
          for (const user of this.users) {
            const infoResponse = await authService.getUserInfo(user.id);
            if (infoResponse.success) {
              this.$set(this.userRoles, user.id, infoResponse.data.roles || []);
            }
          }
        }
      } catch (e) {
        console.error('Load users error:', e);
      }
    },

    getRoleClass(userId) {
      const roles = this.userRoles[userId] || [];
      if (roles.includes('ROLE_ADMIN')) return 'admin';
      if (roles.includes('ROLE_USER')) return 'user';
      return 'guest';
    },

    getRoleDisplay(userId) {
      const roles = this.userRoles[userId] || [];
      if (roles.includes('ROLE_ADMIN')) return this.$t('auth.roleAdmin') || '管理员';
      if (roles.includes('ROLE_USER')) return this.$t('auth.roleUser') || '用户';
      return this.$t('auth.roleGuest') || '访客';
    },

    editUser(user) {
      this.editingUser = user;
      this.userForm = {
        username: user.username,
        displayName: user.displayName || '',
        email: user.email || '',
        roleId: '2',
        status: user.status
      };
      // Get current role
      const roles = this.userRoles[user.id] || [];
      if (roles.includes('ROLE_ADMIN')) this.userForm.roleId = '1';
      else if (roles.includes('ROLE_GUEST')) this.userForm.roleId = '3';
    },

    async saveUser() {
      this.saving = true;
      try {
        const data = {
          username: this.userForm.username,
          displayName: this.userForm.displayName,
          email: this.userForm.email,
          roleIds: [parseInt(this.userForm.roleId)]
        };

        if (this.editingUser) {
          data.status = this.userForm.status;
          await authService.updateUser(this.editingUser.id, data);
        } else {
          data.password = this.userForm.password;
          await authService.createUser(data);
        }

        await this.loadUsers();
        this.closeUserModal();
      } catch (e) {
        console.error('Save user error:', e);
      } finally {
        this.saving = false;
      }
    },

    closeUserModal() {
      this.showAddUserModal = false;
      this.editingUser = null;
      this.userForm = {
        username: '',
        password: '',
        displayName: '',
        email: '',
        roleId: '2',
        status: 1
      };
    },

    async editDirectories(user) {
      this.editingDirectories = user;
      try {
        const response = await authService.getUserDirectories(user.id);
        if (response.success) {
          this.userDirectories = response.data || [];
        }
      } catch (e) {
        console.error('Load directories error:', e);
      }
    },

    async addDirectory() {
      if (!this.newDirectory.path) return;

      try {
        await authService.addUserDirectory(this.editingDirectories.id, {
          path: this.newDirectory.path,
          permissionType: this.newDirectory.permissionType
        });

        const response = await authService.getUserDirectories(this.editingDirectories.id);
        if (response.success) {
          this.userDirectories = response.data || [];
        }

        this.newDirectory = { path: '', permissionType: 'read' };
      } catch (e) {
        console.error('Add directory error:', e);
      }
    },

    async removeDirectory(dir) {
      try {
        await authService.removeUserDirectory(this.editingDirectories.id, dir.id);
        this.userDirectories = this.userDirectories.filter(d => d.path !== dir.path);
      } catch (e) {
        console.error('Remove directory error:', e);
      }
    },

    confirmDelete(user) {
      this.deletingUser = user;
    },

    async deleteUser() {
      try {
        await authService.deleteUser(this.deletingUser.id);
        await this.loadUsers();
        this.deletingUser = null;
      } catch (e) {
        console.error('Delete user error:', e);
      }
    }
  }
};
</script>

<style scoped>
.user-manage-page {
  padding: 24px;
  height: 100%;
  overflow: auto;
  background: var(--bg-primary);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-header h2 {
  margin: 0;
  font-size: 20px;
  color: var(--text-primary);
}

.add-user-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: var(--accent-primary);
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}

.add-user-btn:hover {
  opacity: 0.9;
}

.users-table-container {
  background: var(--bg-secondary);
  border-radius: 8px;
  border: 1px solid var(--border-primary);
  overflow: hidden;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
}

.users-table th,
.users-table td {
  padding: 12px 16px;
  text-align: left;
  border-bottom: 1px solid var(--border-primary);
}

.users-table th {
  background: var(--bg-tertiary);
  font-weight: 500;
  color: var(--text-secondary);
  font-size: 12px;
  text-transform: uppercase;
}

.users-table td {
  color: var(--text-primary);
  font-size: 13px;
}

.users-table tr:last-child td {
  border-bottom: none;
}

.role-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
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

.status-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.status-tag.active {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
}

.status-tag.disabled {
  background: rgba(158, 158, 158, 0.2);
  color: #9e9e9e;
}

.actions-cell {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 6px;
  background: transparent;
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  cursor: pointer;
  color: var(--text-secondary);
}

.action-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.action-btn.danger:hover {
  color: #f44336;
  border-color: #f44336;
}

.empty-state {
  padding: 48px;
  text-align: center;
  color: var(--text-secondary);
}

/* Modal styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.modal-content {
  background: var(--bg-primary);
  border-radius: 8px;
  width: 400px;
  max-width: 90%;
  max-height: 80vh;
  overflow: auto;
}

.modal-content.directory-modal {
  width: 500px;
}

.modal-content.confirm-modal {
  width: 320px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-primary);
}

.modal-header h3 {
  margin: 0;
  font-size: 16px;
  color: var(--text-primary);
}

.close-btn {
  background: transparent;
  border: none;
  font-size: 20px;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 0;
  line-height: 1;
}

.close-btn:hover {
  color: var(--text-primary);
}

.modal-body {
  padding: 20px;
}

.modal-body .form-group {
  margin-bottom: 16px;
}

.modal-body .form-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  color: var(--text-secondary);
}

.modal-body .form-group input,
.modal-body .form-group select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 13px;
}

.modal-body .form-group input:focus,
.modal-body .form-group select:focus {
  outline: none;
  border-color: var(--accent-primary);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid var(--border-primary);
}

.cancel-btn {
  padding: 8px 16px;
  background: transparent;
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  color: var(--text-primary);
  cursor: pointer;
  font-size: 13px;
}

.cancel-btn:hover {
  background: var(--bg-hover);
}

.save-btn {
  padding: 8px 16px;
  background: var(--accent-primary);
  border: none;
  border-radius: 4px;
  color: white;
  cursor: pointer;
  font-size: 13px;
}

.save-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.save-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.delete-btn {
  padding: 8px 16px;
  background: #f44336;
  border: none;
  border-radius: 4px;
  color: white;
  cursor: pointer;
  font-size: 13px;
}

.delete-btn:hover {
  opacity: 0.9;
}

/* Directory permissions */
.directory-list {
  margin-bottom: 16px;
}

.directory-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: var(--bg-secondary);
  border-radius: 4px;
  margin-bottom: 8px;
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
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 3px;
  text-transform: uppercase;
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

.remove-dir-btn {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 16px;
  padding: 0 4px;
}

.remove-dir-btn:hover {
  color: #f44336;
}

.add-directory-form {
  display: flex;
  gap: 8px;
}

.add-directory-form input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 13px;
}

.add-directory-form select {
  padding: 8px 12px;
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 13px;
}

.add-dir-btn {
  padding: 8px 16px;
  background: var(--accent-primary);
  border: none;
  border-radius: 4px;
  color: white;
  cursor: pointer;
  font-size: 13px;
}

.add-dir-btn:hover {
  opacity: 0.9;
}
</style>
