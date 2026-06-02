<template>
  <div v-if="progressItems.length > 0" class="progress-indicator">
    <div
      v-for="progress in progressItems"
      :key="progress.id"
      class="progress-item"
      :class="progress.location"
    >
      <div class="progress-info">
        <span class="progress-title">{{ progress.title }}</span>
        <span v-if="progress.message" class="progress-message">{{ progress.message }}</span>
      </div>
      <div class="progress-bar-container">
        <div class="progress-bar" :style="{ width: progress.percentage + '%' }"></div>
      </div>
      <div class="progress-percentage">{{ progress.percentage }}%</div>
      <button
        v-if="progress.cancellable"
        class="progress-cancel"
        @click="cancelProgress(progress)"
        title="Cancel"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
  </div>
</template>

<script>
import { ProgressRegistry, ProgressLocation } from '../extensions/registries/ProgressRegistry';

export default {
  name: 'ProgressIndicator',

  data() {
    return {
      progressItems: []
    };
  },

  computed: {
    windowProgress() {
      return this.progressItems.filter(p => p.location === ProgressLocation.WINDOW);
    }
  },

  created() {
    // Load initial progress items
    this.progressItems = ProgressRegistry.getWindowProgress();

    // Listen for progress changes
    ProgressRegistry.onDidAddProgress((progress) => {
      this.updateProgressItems();
    });

    ProgressRegistry.onDidRemoveProgress(() => {
      this.updateProgressItems();
    });
  },

  methods: {
    updateProgressItems() {
      this.progressItems = ProgressRegistry.getWindowProgress();
    },

    cancelProgress(progress) {
      progress.cancel();
    }
  }
};
</script>

<style scoped>
.progress-indicator {
  position: fixed;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 400px;
  min-width: 300px;
}

.progress-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
}

.progress-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.progress-title {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.progress-message {
  font-size: 11px;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.progress-bar-container {
  width: 80px;
  height: 4px;
  background: var(--bg-tertiary);
  border-radius: 2px;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  background: var(--accent-primary);
  transition: width 0.2s ease;
}

.progress-percentage {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-secondary);
  min-width: 32px;
  text-align: right;
}

.progress-cancel {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.15s ease;
}

.progress-cancel:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}
</style>