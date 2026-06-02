import api from './api';

export default {
  login(credentials) {
    return api.post('/auth/login', credentials);
  },

  logout() {
    return api.post('/auth/logout');
  },

  checkLogin() {
    return api.get('/auth/check');
  },

  getUserInfo() {
    return api.get('/auth/info');
  },

  getPermissions() {
    return api.get('/auth/permissions');
  },

  getAllowedDirectories() {
    return api.get('/auth/directories');
  },

  /**
   * 获取当前用户的完整信息（包含权限、角色、目录权限）
   * @returns {Promise<Object>} 用户完整信息
   */
  async getCurrentUser() {
    const response = await api.get('/auth/info');
    if (response && response.success) {
      return response.data;
    }
    return null;
  },

  /**
   * 检查当前用户是否有指定权限
   * @param {string} permission 权限代码
   * @returns {Promise<boolean>}
   */
  async hasPermission(permission) {
    const user = await this.getCurrentUser();
    if (!user || !user.permissions) return false;
    return user.permissions.includes(permission);
  },

  /**
   * 检查当前用户是否有指定角色
   * @param {string} role 角色代码
   * @returns {Promise<boolean>}
   */
  async hasRole(role) {
    const user = await this.getCurrentUser();
    if (!user || !user.roles) return false;
    return user.roles.includes(role);
  },

  /**
   * 检查当前用户是否可以访问指定目录
   * @param {string} path 目录路径
   * @param {string} accessType 访问类型: 'read', 'write', 'full'
   * @returns {Promise<boolean>}
   */
  async canAccessDirectory(path, accessType = 'read') {
    const user = await this.getCurrentUser();
    if (!user || !user.allowedDirectories) return false;

    for (const dir of user.allowedDirectories) {
      if (path.startsWith(dir.path)) {
        const permType = dir.permissionType;
        if (permType === 'full') return true;
        if (permType === 'write' && (accessType === 'read' || accessType === 'write')) return true;
        if (permType === 'read' && accessType === 'read') return true;
      }
    }
    return false;
  },

  // 用户管理API
  getUsers() {
    return api.get('/users');
  },

  getUser(id) {
    return api.get(`/users/${id}`);
  },

  getUserInfo(id) {
    return api.get(`/users/${id}/info`);
  },

  createUser(data) {
    return api.post('/users', data);
  },

  updateUser(id, data) {
    return api.put(`/users/${id}`, data);
  },

  deleteUser(id) {
    return api.delete(`/users/${id}`);
  },

  getUserDirectories(userId) {
    return api.get(`/users/${userId}/directories`);
  },

  addUserDirectory(userId, data) {
    return api.post(`/users/${userId}/directories`, data);
  },

  removeUserDirectory(userId, dirId) {
    return api.delete(`/users/${userId}/directories/${dirId}`);
  },

  // 角色管理API
  getRoles() {
    return api.get('/roles');
  },

  getRole(id) {
    return api.get(`/roles/${id}`);
  },

  createRole(data) {
    return api.post('/roles', data);
  },

  updateRole(id, data) {
    return api.put(`/roles/${id}`, data);
  },

  deleteRole(id) {
    return api.delete(`/roles/${id}`);
  },

  getRolePermissions(roleId) {
    return api.get(`/roles/${roleId}/permissions`);
  },

  // 权限管理API
  getAllPermissions() {
    return api.get('/permissions');
  },

  getPermission(id) {
    return api.get(`/permissions/${id}`);
  },

  createPermission(data) {
    return api.post('/permissions', data);
  },

  updatePermission(id, data) {
    return api.put(`/permissions/${id}`, data);
  },

  deletePermission(id) {
    return api.delete(`/permissions/${id}`);
  }
};
