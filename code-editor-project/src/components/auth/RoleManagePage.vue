<template>
  <div class="role-manage-page">
    <div class="page-header">
      <h2>{{ $t('auth.roleManage') || '角色管理' }}</h2>
      <button class="add-role-btn" @click="showAddRoleModal = true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/>
          <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        <span>{{ $t('auth.addRole') || '添加角色' }}</span>
      </button>
    </div>

    <div class="roles-table-container">
      <table class="roles-table">
        <thead>
          <tr>
            <th>{{ $t('auth.roleName') || '角色名称' }}</th>
            <th>{{ $t('auth.roleCode') || '角色代码' }}</th>
            <th>{{ $t('auth.description') || '描述' }}</th>
            <th>{{ $t('auth.permissions') || '权限' }}</th>
            <th>{{ $t('auth.actions') || '操作' }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="role in roles" :key="role.id">
            <td>{{ role.name }}</td>
            <td><code>{{ role.code }}</code></td>
            <td>{{ role.description || '-' }}</td>
            <td>
              <div class="perm-tags-container">
                <span class="perm-tag" v-for="perm in getRolePermissions(role.id).slice(0, 3)" :key="perm">
                  {{ perm }}
                </span>
                <span class="perm-tag more" v-if="getRolePermissions(role.id).length > 3" @click="showPermissionDetail(role)">
                  +{{ getRolePermissions(role.id).length - 3 }}
                </span>
              </div>
            </td>
            <td class="actions-cell">
              <button class="action-btn" @click="editRole(role)" :title="$t('auth.edit') || '编辑'">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="action-btn danger" @click="confirmDelete(role)" :title="$t('auth.delete') || '删除'" v-if="!isSystemRole(role.code)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                </svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="empty-state" v-if="roles.length === 0">
        {{ $t('auth.noRoles') || '暂无角色' }}
      </div>
    </div>

    <!-- Add/Edit Role Modal -->
    <div class="modal-overlay" v-if="showAddRoleModal || editingRole" @click.self="closeRoleModal">
      <div class="modal-content role-modal">
        <div class="modal-header">
          <h3>{{ editingRole ? ($t('auth.editRole') || '编辑角色') : ($t('auth.addRole') || '添加角色') }}</h3>
          <button class="close-btn" @click="closeRoleModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-row">
            <div class="form-group">
              <label>{{ $t('auth.roleName') || '角色名称' }}</label>
              <input type="text" v-model="roleForm.name" placeholder="请输入角色名称" />
            </div>
            <div class="form-group">
              <label>{{ $t('auth.roleCode') || '角色代码' }}</label>
              <input type="text" v-model="roleForm.code" :disabled="!!editingRole" placeholder="ROLE_XXX" />
            </div>
          </div>
          <div class="form-group">
            <label>{{ $t('auth.description') || '描述' }}</label>
            <input type="text" v-model="roleForm.description" placeholder="请输入角色描述" />
          </div>

          <!-- 权限选择区域 -->
          <div class="permission-section">
            <div class="permission-header">
              <label>{{ $t('auth.permissions') || '权限配置' }}</label>
              <div class="permission-actions">
                <input type="text" class="perm-search" v-model="permSearch" placeholder="搜索权限..." />
                <button class="select-all-btn" @click="selectAllVisible">全选</button>
                <button class="clear-all-btn" @click="clearAllVisible">清空</button>
              </div>
            </div>

            <div class="permission-groups">
              <div class="perm-group" v-for="group in groupedPermissions" :key="group.type">
                <div class="perm-group-header">
                  <span class="group-icon" :class="group.type" :style="getGroupIconStyle(group.type)">
                    <svg v-if="group.type === 'file'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                      <polyline points="14 2 14 8 20 8"/>
                    </svg>
                    <svg v-else-if="group.type === 'terminal'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="4 17 10 11 4 5"/>
                      <line x1="12" y1="19" x2="20" y2="19"/>
                    </svg>
                    <svg v-else-if="group.type === 'settings'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="3"/>
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                    </svg>
                    <svg v-else-if="group.type === 'admin'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    </svg>
                    <svg v-else-if="group.type === 'menu'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                      <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
                    </svg>
                    <svg v-else-if="group.type === 'button'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="8" width="18" height="8" rx="2"/>
                    </svg>
                    <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                      <polyline points="22,6 12,13 2,6"/>
                    </svg>
                  </span>
                  <span class="group-name">{{ getGroupLabel(group.type) }}</span>
                  <span class="group-count">{{ group.permissions.length }}</span>
                  <button class="group-toggle-btn" @click="toggleGroup(group.type)">
                    {{ expandedGroups.includes(group.type) ? '收起' : '展开' }}
                  </button>
                </div>
                <div class="perm-group-items" v-show="expandedGroups.includes(group.type)">
                  <div class="perm-item" v-for="perm in group.permissions" :key="perm.id">
                    <label class="perm-checkbox">
                      <input type="checkbox" :value="perm.id" v-model="roleForm.permissionIds" />
                      <span class="checkbox-box"></span>
                    </label>
                    <div class="perm-info">
                      <span class="perm-name">{{ perm.name }}</span>
                      <span class="perm-code">{{ perm.code }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="permission-summary">
              已选择 <strong>{{ roleForm.permissionIds.length }}</strong> 个权限
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="cancel-btn" @click="closeRoleModal">{{ $t('common.cancel') || '取消' }}</button>
          <button class="save-btn" @click="saveRole" :disabled="saving">
            {{ saving ? ($t('common.saving') || '保存中...') : ($t('common.save') || '保存') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Permission Detail Modal -->
    <div class="modal-overlay" v-if="viewingRolePermissions" @click.self="viewingRolePermissions = null">
      <div class="modal-content perm-detail-modal">
        <div class="modal-header">
          <h3>{{ viewingRolePermissions.name }} - 权限列表</h3>
          <button class="close-btn" @click="viewingRolePermissions = null">&times;</button>
        </div>
        <div class="modal-body">
          <div class="perm-detail-list">
            <span class="perm-tag" v-for="perm in getRolePermissions(viewingRolePermissions.id)" :key="perm">
              {{ perm }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div class="modal-overlay" v-if="deletingRole" @click.self="deletingRole = null">
      <div class="modal-content confirm-modal">
        <div class="modal-header">
          <h3>{{ $t('auth.confirmDelete') || '确认删除' }}</h3>
          <button class="close-btn" @click="deletingRole = null">&times;</button>
        </div>
        <div class="modal-body">
          <p>{{ $t('auth.deleteConfirmRole') || '确定要删除角色' }} "{{ deletingRole.name }}" ?</p>
        </div>
        <div class="modal-footer">
          <button class="cancel-btn" @click="deletingRole = null">{{ $t('common.cancel') || '取消' }}</button>
          <button class="delete-btn" @click="deleteRole">{{ $t('auth.delete') || '删除' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import authService from '../../services/authService';

export default {
  name: 'RoleManagePage',
  data() {
    return {
      roles: [],
      rolePermissions: {},
      allPermissions: [],
      showAddRoleModal: false,
      editingRole: null,
      deletingRole: null,
      viewingRolePermissions: null,
      saving: false,
      permSearch: '',
      expandedGroups: [], // 动态初始化
      roleForm: {
        name: '',
        code: '',
        description: '',
        permissionIds: []
      }
    };
  },
  computed: {
    // 按类型分组权限
    groupedPermissions() {
      const groups = {};
      const search = this.permSearch.toLowerCase();

      this.allPermissions.forEach(perm => {
        // 搜索过滤
        if (search && !perm.name.toLowerCase().includes(search) && !perm.code.toLowerCase().includes(search)) {
          return;
        }

        const type = perm.type || 'api';
        if (!groups[type]) {
          groups[type] = {
            type,
            permissions: []
          };
        }
        groups[type].permissions.push(perm);
      });

      return Object.values(groups);
    }
  },
  async created() {
    await this.loadData();
  },
  methods: {
    async loadData() {
      try {
        const [rolesRes, permsRes] = await Promise.all([
          authService.getRoles(),
          authService.getAllPermissions()
        ]);
        if (rolesRes.success) {
          this.roles = rolesRes.data;
          for (const role of this.roles) {
            const permRes = await authService.getRolePermissions(role.id);
            if (permRes.success) {
              this.$set(this.rolePermissions, role.id, permRes.data || []);
            }
          }
        }
        if (permsRes.success) {
          this.allPermissions = permsRes.data;
          // 初始化展开所有分组
          const types = new Set(this.allPermissions.map(p => p.type || 'other'));
          this.expandedGroups = Array.from(types);
        }
      } catch (e) {
        console.error('Load data error:', e);
      }
    },

    getRolePermissions(roleId) {
      return this.rolePermissions[roleId] || [];
    },

    isSystemRole(code) {
      return ['ROLE_ADMIN', 'ROLE_USER', 'ROLE_GUEST'].includes(code);
    },

    getGroupLabel(type) {
      const labels = {
        file: '文件权限',
        terminal: '终端权限',
        settings: '设置权限',
        admin: '管理权限',
        menu: '菜单权限',
        button: '按钮权限',
        api: 'API权限'
      };
      return labels[type] || (type ? type.charAt(0).toUpperCase() + type.slice(1) + '权限' : '其他权限');
    },

    getGroupIconStyle(type) {
      // 预定义的颜色映射
      const colorMap = {
        file: { bg: 'rgba(76, 175, 80, 0.2)', color: '#4caf50' },
        terminal: { bg: 'rgba(156, 39, 176, 0.2)', color: '#9c27b0' },
        settings: { bg: 'rgba(255, 152, 0, 0.2)', color: '#ff9800' },
        admin: { bg: 'rgba(244, 67, 54, 0.2)', color: '#f44336' },
        menu: { bg: 'rgba(76, 175, 80, 0.2)', color: '#4caf50' },
        button: { bg: 'rgba(255, 152, 0, 0.2)', color: '#ff9800' },
        api: { bg: 'rgba(33, 150, 243, 0.2)', color: '#2196f3' }
      };

      if (colorMap[type]) {
        return {
          background: colorMap[type].bg,
          color: colorMap[type].color
        };
      }

      // 为未知类型生成基于类型名的颜色
      const hash = type.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const hue = hash % 360;
      return {
        background: `hsla(${hue}, 70%, 50%, 0.2)`,
        color: `hsl(${hue}, 70%, 50%)`
      };
    },

    toggleGroup(type) {
      const index = this.expandedGroups.indexOf(type);
      if (index > -1) {
        this.expandedGroups.splice(index, 1);
      } else {
        this.expandedGroups.push(type);
      }
    },

    selectAllVisible() {
      const visibleIds = [];
      this.groupedPermissions.forEach(group => {
        group.permissions.forEach(perm => {
          visibleIds.push(perm.id);
        });
      });
      // 合并已选择的和当前可见的
      this.roleForm.permissionIds = [...new Set([...this.roleForm.permissionIds, ...visibleIds])];
    },

    clearAllVisible() {
      const visibleIds = [];
      this.groupedPermissions.forEach(group => {
        group.permissions.forEach(perm => {
          visibleIds.push(perm.id);
        });
      });
      this.roleForm.permissionIds = this.roleForm.permissionIds.filter(id => !visibleIds.includes(id));
    },

    showPermissionDetail(role) {
      this.viewingRolePermissions = role;
    },

    editRole(role) {
      this.editingRole = role;
      this.roleForm = {
        name: role.name,
        code: role.code,
        description: role.description || '',
        permissionIds: []
      };
      this.permSearch = '';
      const permCodes = this.rolePermissions[role.id] || [];
      this.roleForm.permissionIds = this.allPermissions
        .filter(p => permCodes.includes(p.code))
        .map(p => p.id);
    },

    async saveRole() {
      this.saving = true;
      try {
        const data = {
          name: this.roleForm.name,
          code: this.roleForm.code,
          description: this.roleForm.description,
          permissionIds: this.roleForm.permissionIds
        };

        if (this.editingRole) {
          await authService.updateRole(this.editingRole.id, data);
        } else {
          await authService.createRole(data);
        }

        await this.loadData();
        this.closeRoleModal();
      } catch (e) {
        console.error('Save role error:', e);
      } finally {
        this.saving = false;
      }
    },

    closeRoleModal() {
      this.showAddRoleModal = false;
      this.editingRole = null;
      this.permSearch = '';
      this.roleForm = {
        name: '',
        code: '',
        description: '',
        permissionIds: []
      };
    },

    confirmDelete(role) {
      this.deletingRole = role;
    },

    async deleteRole() {
      try {
        await authService.deleteRole(this.deletingRole.id);
        await this.loadData();
        this.deletingRole = null;
      } catch (e) {
        console.error('Delete role error:', e);
      }
    }
  }
};
</script>

<style scoped>
.role-manage-page {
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

.add-role-btn {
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

.add-role-btn:hover {
  opacity: 0.9;
}

.roles-table-container {
  background: var(--bg-secondary);
  border-radius: 8px;
  border: 1px solid var(--border-primary);
  overflow: hidden;
}

.roles-table {
  width: 100%;
  border-collapse: collapse;
}

.roles-table th,
.roles-table td {
  padding: 12px 16px;
  text-align: left;
  border-bottom: 1px solid var(--border-primary);
}

.roles-table th {
  background: var(--bg-tertiary);
  font-weight: 500;
  color: var(--text-secondary);
  font-size: 12px;
  text-transform: uppercase;
}

.roles-table td {
  color: var(--text-primary);
  font-size: 13px;
}

.roles-table tr:last-child td {
  border-bottom: none;
}

.roles-table code {
  background: var(--bg-tertiary);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
}

.perm-tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}

.perm-tag {
  display: inline-block;
  padding: 2px 8px;
  background: rgba(33, 150, 243, 0.15);
  color: #2196f3;
  border-radius: 4px;
  font-size: 11px;
}

.perm-tag.more {
  background: rgba(156, 39, 176, 0.15);
  color: #9c27b0;
  cursor: pointer;
}

.perm-tag.more:hover {
  background: rgba(156, 39, 176, 0.25);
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

.modal-content.role-modal {
  width: 600px;
  max-height: 85vh;
}

.modal-content.perm-detail-modal {
  width: 400px;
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

.form-row {
  display: flex;
  gap: 16px;
}

.form-row .form-group {
  flex: 1;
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

.modal-body .form-group input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 13px;
}

.modal-body .form-group input:focus {
  outline: none;
  border-color: var(--accent-primary);
}

.modal-body .form-group input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Permission section */
.permission-section {
  margin-top: 20px;
  border: 1px solid var(--border-primary);
  border-radius: 8px;
  overflow: hidden;
}

.permission-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: var(--bg-tertiary);
  border-bottom: 1px solid var(--border-primary);
}

.permission-header label {
  font-size: 13px;
  color: var(--text-primary);
  font-weight: 500;
}

.permission-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.perm-search {
  padding: 6px 10px;
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 12px;
  width: 120px;
}

.perm-search:focus {
  outline: none;
  border-color: var(--accent-primary);
}

.select-all-btn,
.clear-all-btn {
  padding: 4px 10px;
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  background: var(--bg-secondary);
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
}

.select-all-btn:hover,
.clear-all-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

/* Permission groups */
.permission-groups {
  padding: 12px;
  max-height: 300px;
  overflow-y: auto;
}

.perm-group {
  margin-bottom: 12px;
  border: 1px solid var(--border-primary);
  border-radius: 6px;
  overflow: hidden;
}

.perm-group:last-child {
  margin-bottom: 0;
}

.perm-group-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--bg-secondary);
  cursor: pointer;
}

.perm-group-header:hover {
  background: var(--bg-hover);
}

.group-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 4px;
}

.group-name {
  font-size: 13px;
  color: var(--text-primary);
  font-weight: 500;
}

.group-count {
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--bg-tertiary);
  padding: 2px 6px;
  border-radius: 10px;
}

.group-toggle-btn {
  margin-left: auto;
  padding: 2px 8px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
}

.group-toggle-btn:hover {
  color: var(--accent-primary);
}

.perm-group-items {
  padding: 8px 12px;
  background: var(--bg-primary);
  border-top: 1px solid var(--border-primary);
}

.perm-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 4px;
  transition: background 0.15s;
}

.perm-item:hover {
  background: var(--bg-hover);
}

.perm-checkbox {
  position: relative;
  display: flex;
  align-items: center;
}

.perm-checkbox input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.checkbox-box {
  width: 16px;
  height: 16px;
  border: 2px solid var(--border-primary);
  border-radius: 3px;
  background: var(--bg-secondary);
  transition: all 0.15s;
}

.perm-checkbox input:checked + .checkbox-box {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
}

.perm-checkbox input:checked + .checkbox-box::after {
  content: '';
  position: absolute;
  left: 5px;
  top: 2px;
  width: 4px;
  height: 8px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.perm-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.perm-name {
  font-size: 13px;
  color: var(--text-primary);
}

.perm-code {
  font-size: 11px;
  color: var(--text-secondary);
  font-family: monospace;
}

.permission-summary {
  padding: 10px 16px;
  background: var(--bg-tertiary);
  border-top: 1px solid var(--border-primary);
  font-size: 12px;
  color: var(--text-secondary);
}

.permission-summary strong {
  color: var(--accent-primary);
}

/* Permission detail modal */
.perm-detail-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.perm-detail-list .perm-tag {
  padding: 4px 10px;
  font-size: 12px;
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

/* Scrollbar */
.permission-groups::-webkit-scrollbar {
  width: 6px;
}

.permission-groups::-webkit-scrollbar-track {
  background: var(--bg-tertiary);
}

.permission-groups::-webkit-scrollbar-thumb {
  background: var(--border-secondary);
  border-radius: 3px;
}

.permission-groups::-webkit-scrollbar-thumb:hover {
  background: var(--text-secondary);
}
</style>