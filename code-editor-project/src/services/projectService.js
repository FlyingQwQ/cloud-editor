import api from './api';

export default {
  // 获取所有项目
  getAll() {
    return api.get('/projects');
  },

  // 获取单个项目
  getById(id) {
    return api.get(`/projects/${id}`);
  },

  // 创建项目
  create(name) {
    return api.post('/projects', { name });
  },

  // 更新项目
  update(id, name) {
    return api.put(`/projects/${id}`, { name });
  },

  // 删除项目
  delete(id) {
    return api.delete(`/projects/${id}`);
  }
};
