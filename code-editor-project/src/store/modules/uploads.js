import fsService from '../../services/fsService';
import Vue from 'vue';

export default {
  namespaced: true,

  state: {
    uploads: []
  },

  getters: {
    activeUploads: state => state.uploads.filter(u =>
      u.status === 'uploading' || u.status === 'completed' || u.status === 'failed' || u.status === 'cancelled'
    ),
    hasActiveUploads: state => state.uploads.some(u => u.status === 'uploading'),
    getUploadById: state => taskId => state.uploads.find(u => u.taskId === taskId)
  },

  mutations: {
    ADD_UPLOAD(state, upload) {
      state.uploads.push(upload);
    },

    UPDATE_UPLOAD(state, { taskId, updates }) {
      const index = state.uploads.findIndex(u => u.taskId === taskId);
      if (index > -1) {
        Vue.set(state.uploads, index, { ...state.uploads[index], ...updates });
      }
    },

    REMOVE_UPLOAD(state, taskId) {
      const index = state.uploads.findIndex(u => u.taskId === taskId);
      if (index > -1) {
        state.uploads.splice(index, 1);
      }
    }
  },

  actions: {
    async startUpload({ commit, dispatch }, { files, targetPath }) {
      const uploadTasks = [];

      for (const file of files) {
        const taskId = `upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        commit('ADD_UPLOAD', {
          taskId,
          name: file.name,
          targetPath,
          status: 'uploading',
          progress: 0,
          totalSize: file.size,
          processedSize: 0
        });

        uploadTasks.push(
          dispatch('uploadFile', { taskId, file, targetPath })
        );
      }

      await Promise.allSettled(uploadTasks);
    },

    async uploadFile({ commit, state }, { taskId, file, targetPath }) {
      try {
        const upload = state.uploads.find(u => u.taskId === taskId);
        if (!upload) return;

        await fsService.uploadFile(
          file,
          targetPath,
          (progress, processedSize) => {
            commit('UPDATE_UPLOAD', {
              taskId,
              updates: { progress, processedSize }
            });
          }
        );

        commit('UPDATE_UPLOAD', {
          taskId,
          updates: { status: 'completed', progress: 100 }
        });

        setTimeout(() => {
          commit('REMOVE_UPLOAD', taskId);
        }, 3000);

      } catch (error) {
        console.error('Upload error:', error);
        commit('UPDATE_UPLOAD', {
          taskId,
          updates: { status: 'failed', error: error.message }
        });

        setTimeout(() => {
          commit('REMOVE_UPLOAD', taskId);
        }, 5000);
      }
    },

    async cancelUpload({ commit }, taskId) {
      try {
        await fsService.cancelUpload(taskId);
        commit('UPDATE_UPLOAD', {
          taskId,
          updates: { status: 'cancelled' }
        });

        setTimeout(() => {
          commit('REMOVE_UPLOAD', taskId);
        }, 2000);
      } catch (error) {
        console.error('Cancel upload failed:', error);
      }
    },

    removeUpload({ commit }, taskId) {
      commit('REMOVE_UPLOAD', taskId);
    }
  }
};