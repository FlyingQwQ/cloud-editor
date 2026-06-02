<template>
  <div class="permission-manage-page">
    <div class="page-header">
      <h2>{{ $t('auth.permissionManage') || '权限管理' }}</h2>
      <button class="add-perm-btn" @click="showAddPermModal = true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        <span>{{ $t('auth.addPermission') || '添加权限' }}</span>
      </button>
    </div>

    <div class="permissions-table-container">
      <table class="permissions-table">
        <thead>
          <tr>
            <th>{{ $t('auth.permissionName') || '权限名称' }}</th>
            <th>{{ $t('auth.permissionCode') || '权限代码' }}</th>
            <th>{{ $t('auth.description') || '描述' }}</th>
            <th>{{ $t('auth.type') || '类型' }}</th>
            <th>{{ $t('auth.actions') || '操作' }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="perm in permissions" :key="perm.id">
            <td>{{ perm.name }}</td>
            <td><code>{{ perm.code }}</code></td>
            <td>{{ perm.description || '-' }}</td>
            <td>
              <span class="type-tag" :class="perm.type">{{ perm.type }}</span>
            </td>
            <td class="actions-cell">
              <button class="action-btn" @click="editPermission(perm)" :title="$t('auth.edit') || '编辑'">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="action-btn danger" @click="confirmDelete(perm)" :title="$t('auth.delete') || '删除'" v-if="!isSystemPermission(perm.code)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="empty-state" v-if="permissions.length === 0">
        {{ $t('auth.noPermissions') || '暂无权限' }}
      </div>
    </div>

    <!-- Add/Edit Permission Modal -->
    <div class="modal-overlay" v-if="showAddPermModal || editingPerm" @click.self="closePermModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ editingPerm ? ($t('auth.editPermission') || '编辑权限') : ($t('auth.addPermission') || '添加权限') }}</h3>
          <button class="close-btn" @click="closePermModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>{{ $t('auth.permissionName') || '权限名称' }}</label>
            <input type="text" v-model="permForm.name" />
          </div>
          <div class="form-group">
            <label>{{ $t('auth.permissionCode') || '权限代码' }}</label>
            <input type="text" v-model="permForm.code" :disabled="!!editingPerm" placeholder="xxx:yyy" />
          </div>
          <div class="form-group">
            <label>{{ $t('auth.type') || '类型' }}</label>
            <select v-model="permForm.type">
              <option value="menu">{{ $t('auth.typeMenu') || '菜单' }}</option>
              <option value="button">{{ $t('auth.typeButton') || '按钮' }}</option>
              <option value="api">{{ $t('auth.typeApi') || 'API' }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>{{ $t('auth.description') || '描述' }}</label>
            <input type="text" v-model="permForm.description" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="cancel-btn" @click="closePermModal">{{ $t('common.cancel') || '取消' }}</button>
          <button class="save-btn" @click="savePermission" :disabled="saving">
            {{ saving ? ($t('common.saving') || '保存中...') : ($t('common.save') || '保存') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div class="modal-overlay" v-if="deletingPerm" @click.self="deletingPerm = null">
      <div class="modal-content confirm-modal">
        <div class="modal-header">
          <h3>{{ $t('auth.confirmDelete') || '确认删除' }}</h3>
          <button class="close-btn" @click="deletingPerm = null">&times;</button>
        </div>
        <div class="modal-body">
          <p>{{ $t('auth.deleteConfirmPermission') || '确定要删除权限' }} "{{ deletingPerm.name }}" ?</p>
        </div>
        <div class="modal-footer">
          <button class="cancel-btn" @click="deletingPerm = null">{{ $t('common.cancel') || '取消' }}</button>
          <button class="delete-btn" @click="deletePermission">{{ $t('auth.delete') || '删除' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import authService from '../../services/authService';

export default {
  name: 'PermissionManagePage',
  data() {
    return {
      permissions: [],
      showAddPermModal: false,
      editingPerm: null,
      deletingPerm: null,
      saving: false,
      permForm: {
        name: '',
        code: '',
        type: 'api',
        description: ''
      }
    };
  },
  async created() {
    await this.loadPermissions();
  },
  methods: {
    async loadPermissions() {
      try {
        const response = await authService.getAllPermissions();
        if (response.success) {
          this.permissions = response.data;
        }
      } catch (e) {
        console.error('Load permissions error:', e);
      }
    },

    isSystemPermission(code) {
      const systemPerms = [
        'file:read', 'file:write', 'file:delete',
        'terminal:access', 'terminal:write',
        'settings:manage', 'user:manage', 'role:manage', 'permission:manage'
      ];
      return systemPerms.includes(code);
    },

    editPermission(perm) {
      this.editingPerm = perm;
      this.permForm = {
        name: perm.name,
        code: perm.code,
        type: perm.type || 'api',
        description: perm.description || ''
      };
    },

    async savePermission() {
      this.saving = true;
      try {
        const data = {
          name: this.permForm.name,
          code: this.permForm.code,
          type: this.permForm.type,
          description: this.permForm.description
        };

        if (this.editingPerm) {
          await authService.updatePermission(this.editingPerm.id, data);
        } else {
          await authService.createPermission(data);
        }

        await this.loadPermissions();
        this.closePermModal();
      } catch (e) {
        console.error('Save permission error:', e);
      } finally {
        this.saving = false;
      }
    },

    closePermModal() {
      this.showAddPermModal = false;
      this.editingPerm = null;
      this.permForm = {
        name: '',
        code: '',
        type: 'api',
        description: ''
      };
    },

    confirmDelete(perm) {
      this.deletingPerm = perm;
    },

    async deletePermission() {
      try {
        await authService.deletePermission(this.deletingPerm.id);
        await this.loadPermissions();
        this.deletingPerm = null;
      } catch (e) {
        console.error('Delete permission error:', e);
      }
    }
  }
};
</script>

<style scoped>
.permission-manage-page {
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

.add-perm-btn {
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

.add-perm-btn:hover {
  opacity: 0.9;
}

.permissions-table-container {
  background: var(--bg-secondary);
  border-radius: 8px;
  border: 1px solid var(--border-primary);
  overflow: hidden;
}

.permissions-table {
  width: 100%;
  border-collapse: collapse;
}

.permissions-table th,
.permissions-table td {
  padding: 12px 16px;
  text-align: left;
  border-bottom: 1px solid var(--border-primary);
}

.permissions-table th {
  background: var(--bg-tertiary);
  font-weight: 500;
  color: var(--text-secondary);
  font-size: 12px;
  text-transform: uppercase;
}

.permissions-table td {
  color: var(--text-primary);
  font-size: 13px;
}

.permissions-table tr:last-child td {
  border-bottom: none;
}

.permissions-table code {
  background: var(--bg-tertiary);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}

.type-tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.type-tag.menu {
  background: rgba(156, 39, 176, 0.2);
  color: #9c27b0;
}

.type-tag.button {
  background: rgba(255, 152, 0, 0.2);
  color: #ff9800;
}

.type-tag.api {
  background: rgba(33, 150, 243, 0.2);
  color: #2196f3;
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

.modal-body .form-group input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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
</style>