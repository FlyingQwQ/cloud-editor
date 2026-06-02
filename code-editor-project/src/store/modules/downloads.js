import fsService from '../../services/fsService';
import Vue from 'vue';

export default {
  namespaced: true,

  state: {
    downloads: []
  },

  getters: {
    activeDownloads: state => state.downloads.filter(d =>
      d.status === 'downloading' || d.status === 'completed' || d.status === 'failed' || d.status === 'cancelled'
    ),
    hasActiveDownloads: state => state.downloads.some(d => d.status === 'downloading'),
    getDownloadById: state => taskId => state.downloads.find(d => d.taskId === taskId)
  },

  mutations: {
    ADD_DOWNLOAD(state, download) {
      state.downloads.push(download);
    },

    UPDATE_DOWNLOAD(state, { taskId, updates }) {
      const index = state.downloads.findIndex(d => d.taskId === taskId);
      if (index > -1) {
        // 使用 Vue.set 确保响应式更新
        Vue.set(state.downloads, index, { ...state.downloads[index], ...updates });
      }
    },

    REMOVE_DOWNLOAD(state, taskId) {
      const index = state.downloads.findIndex(d => d.taskId === taskId);
      if (index > -1) {
        state.downloads.splice(index, 1);
      }
    }
  },

  actions: {
    async startDownload({ commit }, { path, name, isDirectory }) {
      const taskId = `download-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      // 添加下载任务
      commit('ADD_DOWNLOAD', {
        taskId,
        path,
        name,
        isDirectory,
        status: 'downloading',
        progress: 0,
        totalSize: 0,
        processedSize: 0
      });

      try {
        // 发起下载请求
        const response = await fsService.download(path, taskId);

        if (!response.ok) {
          throw new Error(`Download failed: ${response.status} ${response.statusText}`);
        }

        // 获取文件大小
        const contentLength = response.headers.get('Content-Length');
        const totalSize = parseInt(contentLength, 10) || 0;

        commit('UPDATE_DOWNLOAD', {
          taskId,
          updates: { totalSize }
        });

        // 创建可读流读取器
        const reader = response.body.getReader();
        const chunks = [];
        let processedSize = 0;

        // 读取流
        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          chunks.push(value);
          processedSize += value.length;

          // 更新进度
          const progress = totalSize > 0 ? Math.round((processedSize / totalSize) * 100) : 0;
          commit('UPDATE_DOWNLOAD', {
            taskId,
            updates: { progress, processedSize }
          });
        }

        // 合并 chunks 并下载
        const blob = new Blob(chunks);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = isDirectory ? `${name}.zip` : name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // 标记完成
        commit('UPDATE_DOWNLOAD', {
          taskId,
          updates: { status: 'completed', progress: 100 }
        });

        // 3秒后移除完成的任务
        setTimeout(() => {
          commit('REMOVE_DOWNLOAD', taskId);
        }, 3000);

      } catch (error) {
        console.error('Download error:', error);
        commit('UPDATE_DOWNLOAD', {
          taskId,
          updates: { status: 'failed', error: error.message }
        });

        // 5秒后移除失败的任务
        setTimeout(() => {
          commit('REMOVE_DOWNLOAD', taskId);
        }, 5000);
      }
    },

    async cancelDownload({ commit }, taskId) {
      try {
        await fsService.cancelDownload(taskId);
        commit('UPDATE_DOWNLOAD', {
          taskId,
          updates: { status: 'cancelled' }
        });

        // 2秒后移除取消的任务
        setTimeout(() => {
          commit('REMOVE_DOWNLOAD', taskId);
        }, 2000);
      } catch (error) {
        console.error('Cancel download failed:', error);
      }
    },

    removeDownload({ commit }, taskId) {
      commit('REMOVE_DOWNLOAD', taskId);
    }
  }
};
