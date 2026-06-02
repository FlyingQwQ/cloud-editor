<template>
  <div class="download-progress-container" v-if="downloads.length > 0">
    <div class="download-item" v-for="download in downloads" :key="download.taskId">
      <div class="download-header">
        <div class="download-info">
          <svg class="download-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          <span class="download-name" :title="download.name">{{ download.name }}</span>
        </div>
        <div class="download-actions">
          <span class="download-status" :class="download.status">
            {{ getStatusText(download) }}
          </span>
          <button
            class="cancel-btn"
            @click.stop="handleCancel(download.taskId)"
            v-if="download.status === 'downloading'"
            :title="$t('common.cancel')"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>
      <!-- 有进度时显示进度条 -->
      <div class="progress-bar" v-if="download.progress > 0 || download.totalSize > 0">
        <div
          class="progress-fill"
          :style="{ width: download.progress + '%' }"
          :class="download.status"
        ></div>
      </div>
      <!-- 无进度时显示加载动画 -->
      <div class="progress-bar indeterminate" v-else-if="download.status === 'downloading'">
        <div class="progress-fill-indeterminate"></div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapActions } from 'vuex';

export default {
  name: 'DownloadProgress',
  computed: {
    ...mapGetters('downloads', ['activeDownloads']),
    downloads() {
      return this.activeDownloads;
    }
  },
  methods: {
    ...mapActions('downloads', ['cancelDownload']),
    getStatusText(download) {
      if (download.status === 'downloading') {
        if (download.progress > 0) {
          return `${download.progress}%`;
        }
        return this.$t('download.downloading');
      }
      return this.$t(`download.${download.status}`);
    },
    handleCancel(taskId) {
      this.cancelDownload(taskId);
    }
  }
};
</script>

<style scoped>
.download-progress-container {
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

.download-item {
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
    transform: translateX(20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.download-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.download-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.download-icon {
  flex-shrink: 0;
  color: var(--accent-primary, #61afef);
}

.download-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary, #e5e5e5);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.download-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.download-status {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary, #888);
  min-width: 40px;
  text-align: right;
}

.download-status.downloading {
  color: var(--accent-primary, #61afef);
}

.download-status.completed {
  color: #4caf50;
}

.download-status.failed {
  color: #f44336;
}

.download-status.cancelled {
  color: #ff9800;
}

.progress-bar {
  height: 4px;
  background: var(--bg-tertiary, #2d2d2d);
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--accent-primary, #61afef);
  border-radius: 2px;
  transition: width 0.15s ease;
}

.progress-fill.completed {
  background: #4caf50;
}

.progress-fill.failed {
  background: #f44336;
}

.progress-fill.cancelled {
  background: #ff9800;
}

/* 不确定进度动画 */
.progress-bar.indeterminate {
  position: relative;
}

.progress-fill-indeterminate {
  height: 100%;
  width: 30%;
  background: var(--accent-primary, #61afef);
  border-radius: 2px;
  animation: indeterminate 1.5s ease-in-out infinite;
}

@keyframes indeterminate {
  0% {
    transform: translateX(-100%);
  }
  50% {
    transform: translateX(200%);
  }
  100% {
    transform: translateX(-100%);
  }
}

.cancel-btn {
  width: 22px;
  height: 22px;
  border: none;
  background: transparent;
  color: var(--text-secondary, #888);
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
  padding: 0;
}

.cancel-btn:hover {
  background: var(--bg-hover, #333);
  color: var(--text-primary, #e5e5e5);
}
</style>