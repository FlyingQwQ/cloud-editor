<template>
  <div class="upload-progress-container" v-if="uploads.length > 0">
    <div class="upload-item" v-for="upload in uploads" :key="upload.taskId">
      <div class="upload-header">
        <div class="upload-info">
          <svg class="upload-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          <span class="upload-name" :title="upload.name">{{ upload.name }}</span>
        </div>
        <div class="upload-actions">
          <span class="upload-status" :class="upload.status">
            {{ getStatusText(upload) }}
          </span>
          <button
            class="cancel-btn"
            @click.stop="handleCancel(upload.taskId)"
            v-if="upload.status === 'uploading'"
            :title="$t('common.cancel')"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="progress-bar" v-if="upload.progress > 0 || upload.totalSize > 0">
        <div
          class="progress-fill"
          :style="{ width: upload.progress + '%' }"
          :class="upload.status"
        ></div>
      </div>
      <div class="progress-bar indeterminate" v-else-if="upload.status === 'uploading'">
        <div class="progress-fill-indeterminate"></div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapActions } from 'vuex';

export default {
  name: 'UploadProgress',
  computed: {
    ...mapGetters('uploads', ['activeUploads']),
    uploads() {
      return this.activeUploads;
    }
  },
  methods: {
    ...mapActions('uploads', ['cancelUpload']),
    getStatusText(upload) {
      if (upload.status === 'uploading') {
        if (upload.progress > 0) {
          return `${upload.progress}%`;
        }
        return this.$t('upload.uploading');
      }
      return this.$t(`upload.${upload.status}`);
    },
    handleCancel(taskId) {
      this.cancelUpload(taskId);
    }
  }
};
</script>

<style scoped>
.upload-progress-container {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 280px;
  max-width: 360px;
}

.upload-item {
  background: var(--bg-secondary, #1e1e1e);
  border: 1px solid var(--border-secondary, #333);
  border-radius: 8px;
  padding: 12px 14px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  animation: slideIn 0.2s ease;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.upload-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.upload-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.upload-icon {
  color: var(--accent-primary, #61afef);
}

.upload-name {
  font-size: 13px;
  color: var(--text-primary, #abb2bf);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.upload-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.upload-status {
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--bg-hover, #2c323c);
  color: var(--text-secondary, #5c6370);
}

.upload-status.uploading {
  background: rgba(97, 175, 239, 0.2);
  color: var(--accent-primary, #61afef);
}

.upload-status.completed {
  background: rgba(76, 175, 80, 0.2);
  color: #4caf50;
}

.upload-status.failed {
  background: rgba(244, 67, 54, 0.2);
  color: #f44336;
}

.upload-status.cancelled {
  background: rgba(255, 152, 0, 0.2);
  color: #ff9800;
}

.cancel-btn {
  background: transparent;
  border: none;
  color: var(--text-secondary, #5c6370);
  cursor: pointer;
  padding: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.15s ease;
}

.cancel-btn:hover {
  background: var(--bg-hover, #2c323c);
  color: var(--text-primary, #abb2bf);
}

.progress-bar {
  height: 4px;
  background: var(--bg-tertiary, #282c34);
  border-radius: 2px;
  margin-top: 8px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--accent-primary, #61afef);
  border-radius: 2px;
  transition: width 0.2s ease;
}

.progress-fill.completed {
  background: #4caf50;
}

.progress-fill.failed {
  background: #f44336;
}

.progress-bar.indeterminate {
  position: relative;
}

.progress-fill-indeterminate {
  height: 100%;
  width: 30%;
  background: var(--accent-primary, #61afef);
  border-radius: 2px;
  animation: indeterminate 1.5s infinite linear;
  position: absolute;
}

@keyframes indeterminate {
  0% {
    left: -30%;
  }
  100% {
    left: 100%;
  }
}
</style>