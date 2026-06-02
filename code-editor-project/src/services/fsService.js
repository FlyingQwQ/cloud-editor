import api, { API_BASE_URL } from './api';

export default {
  // 获取根目录（驱动器列表）
  getRoots() {
    return api.get('/fs/roots');
  },

  // 获取用户主目录和快捷访问路径
  getHome() {
    return api.get('/fs/home');
  },

  // 列出目录内容
  listDirectory(path) {
    return api.get('/fs/list', { params: { path } });
  },

  // 读取文件内容
  readFile(path) {
    return api.get('/fs/file', { params: { path } });
  },

  // 保存文件
  saveFile(path, content) {
    return api.post('/fs/file', { path, content });
  },

  // 创建文件或文件夹
  createFile(path, isDirectory = false) {
    return api.post('/fs/create-file', { path, isDirectory });
  },

  // 删除文件或文件夹
  deleteFile(path) {
    return api.delete('/fs/file', { params: { path } });
  },

  // 重命名
  rename(oldPath, newName) {
    return api.post('/fs/rename', { oldPath, newName });
  },

  // 移动文件或文件夹
  move(oldPath, newPath) {
    return api.post('/fs/move', { oldPath, newPath });
  },

  // 最近打开的目录
  getRecentFolders() {
    return api.get('/fs/recent-folders');
  },

  addRecentFolder(path, name) {
    return api.post('/fs/recent-folders', { path, name });
  },

  removeRecentFolder(path) {
    return api.delete('/fs/recent-folders', { params: { path } });
  },

  clearRecentFolders() {
    return api.delete('/fs/recent-folders');
  },

  // 搜索文件内容
  searchInFiles(params) {
    return api.post('/fs/search', params);
  },

  // 搜索文件名
  searchFiles(rootPath, query, limit = 50) {
    return api.post('/fs/search-files', { rootPath, query, limit });
  },

  // 批量替换文件内容
  replaceInFiles(params) {
    return api.post('/fs/replace', params);
  },

  // 获取终端会话列表
  getTerminalSessions() {
    return api.get('/terminal/sessions');
  },

  // 删除终端会话
  deleteTerminalSession(sessionId) {
    return api.delete(`/terminal/sessions/${sessionId}`);
  },

  // 清空所有终端会话
  clearTerminalSessions() {
    return api.delete('/terminal/sessions');
  },

  // ============ 下载功能 ============

  // 下载文件或目录
  download(path, taskId) {
    return fetch(`${API_BASE_URL}/fs/download?taskId=${encodeURIComponent(taskId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path })
    });
  },

  // 取消下载
  cancelDownload(taskId) {
    return api.post('/fs/download/cancel', null, { params: { taskId } });
  },

  // ============ 上传功能 ============

  // 上传文件（带进度回调）
  uploadFile(file, targetPath, onProgress) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('targetPath', targetPath);

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const progress = Math.round((e.loaded / e.total) * 100);
          onProgress?.(progress, e.loaded);
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText);
            resolve(response);
          } catch (e) {
            reject(new Error('Invalid response'));
          }
        } else {
          reject(new Error(`Upload failed: ${xhr.status}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Network error'));
      });

      xhr.addEventListener('abort', () => {
        reject(new Error('Upload cancelled'));
      });

      xhr.open('POST', `${API_BASE_URL}/fs/upload`);
      xhr.send(formData);

      // 存储 xhr 以便取消
      this._uploadXhrs = this._uploadXhrs || new Map();
      const taskId = `upload-${Date.now()}`;
      this._uploadXhrs.set(taskId, xhr);

      // 返回 taskId 用于取消
      return taskId;
    });
  },

  // 取消上传
  cancelUpload(taskId) {
    const xhr = this._uploadXhrs?.get(taskId);
    if (xhr) {
      xhr.abort();
      this._uploadXhrs.delete(taskId);
    }
    return Promise.resolve();
  }
};
