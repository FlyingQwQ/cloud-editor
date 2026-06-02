import api from './api';

export default {
  // 获取文件树
  getTree(projectId) {
    return api.get(`/projects/${projectId}/tree`);
  },

  // 获取文件内容
  getById(id) {
    return api.get(`/files/${id}`);
  },

  // 保存文件
  save(id, content) {
    return api.put(`/files/${id}`, { content });
  },

  // 创建文件
  createFile(projectId, { path, name, parentId, content }) {
    return api.post(`/projects/${projectId}/files`, {
      path,
      name,
      parentId,
      content: content || ''
    });
  },

  // 创建文件夹
  createFolder(projectId, { path, name, parentId }) {
    return api.post(`/projects/${projectId}/folders`, {
      path,
      name,
      parentId
    });
  },

  // 删除文件
  deleteFile(id) {
    return api.delete(`/files/${id}`);
  },

  // 删除文件夹
  deleteFolder(id) {
    return api.delete(`/folders/${id}`);
  },

  // 重命名
  rename(id, newName) {
    return api.put(`/files/${id}/rename`, { newName });
  }
};
