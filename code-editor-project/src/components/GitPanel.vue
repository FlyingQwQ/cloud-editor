<template>
  <div class="git-panel">
    <div class="panel-header">
      <span>SOURCE CONTROL</span>
    </div>

    <div class="git-content">
      <div v-if="!hasOpenFolder" class="panel-empty">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="18" cy="18" r="3"/>
          <circle cx="6" cy="6" r="3"/>
          <path d="M13 6h3a2 2 0 0 1 2 2v7M6 9v12"/>
        </svg>
        <p>Open a folder to use source control</p>
      </div>

      <div v-else class="git-status">
        <div class="status-section">
          <div class="section-header" @click="toggleSection('changes')">
            <svg :class="{ rotated: !expandedSections.changes }" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
            <span>Changes</span>
            <span class="count">{{ changedFiles.length }}</span>
          </div>
          <div v-if="expandedSections.changes" class="section-content">
            <div
              v-for="file in changedFiles"
              :key="file.path"
              class="file-item"
              @click="openFile(file.path)"
            >
              <span class="file-status" :class="file.status">{{ file.status }}</span>
              <span class="file-name">{{ file.name }}</span>
            </div>
            <div v-if="changedFiles.length === 0" class="empty-section">
              No changes
            </div>
          </div>
        </div>

        <div class="status-section">
          <div class="section-header" @click="toggleSection('staged')">
            <svg :class="{ rotated: !expandedSections.staged }" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
            <span>Staged Changes</span>
            <span class="count">{{ stagedFiles.length }}</span>
          </div>
          <div v-if="expandedSections.staged" class="section-content">
            <div
              v-for="file in stagedFiles"
              :key="file.path"
              class="file-item"
              @click="openFile(file.path)"
            >
              <span class="file-status staged">S</span>
              <span class="file-name">{{ file.name }}</span>
            </div>
            <div v-if="stagedFiles.length === 0" class="empty-section">
              No staged changes
            </div>
          </div>
        </div>

        <div class="commit-section">
          <textarea
            v-model="commitMessage"
            placeholder="Message (press Ctrl+Enter to commit)"
            class="commit-input"
            @keydown.ctrl.enter="commit"
          ></textarea>
          <button class="commit-btn" @click="commit" :disabled="!commitMessage || stagedFiles.length === 0">
            Commit
          </button>
        </div>

        <div class="branch-info">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="6" y1="3" x2="6" y2="15"/>
            <circle cx="18" cy="18" r="3"/>
            <circle cx="6" cy="18" r="3"/>
            <path d="M6 15a3 3 0 0 0 3 3h3"/>
          </svg>
          <span>{{ currentBranch }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapActions } from 'vuex';

export default {
  name: 'GitPanel',
  data() {
    return {
      commitMessage: '',
      currentBranch: 'main',
      expandedSections: {
        changes: true,
        staged: true
      },
      changedFiles: [],
      stagedFiles: []
    };
  },
  computed: {
    ...mapGetters(['hasOpenFolder'])
  },
  methods: {
    ...mapActions(['openFile']),

    toggleSection(section) {
      this.expandedSections[section] = !this.expandedSections[section];
    },

    commit() {
      if (this.commitMessage && this.stagedFiles.length > 0) {
        console.log('Commit:', this.commitMessage);
        this.commitMessage = '';
        this.stagedFiles = [];
      }
    }
  }
};
</script>

<style scoped>
.git-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.panel-header {
  padding: 10px 12px;
  font-size: 11px;
  font-weight: 600;
  color: #abb2bf;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  border-bottom: 1px solid #181a1f;
  flex-shrink: 0;
}

.git-content {
  flex: 1;
  overflow-y: auto;
}

.panel-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
  color: #5c6370;
}

.panel-empty svg {
  margin-bottom: 16px;
  color: #3e4451;
}

.panel-empty p {
  font-size: 13px;
}

.git-status {
  padding: 12px;
}

.status-section {
  margin-bottom: 16px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  font-size: 11px;
  font-weight: 600;
  color: #abb2bf;
  text-transform: uppercase;
  cursor: pointer;
  border-radius: 4px;
}

.section-header:hover {
  background: #2c313a;
}

.section-header svg {
  transition: transform 0.15s ease;
}

.section-header svg.rotated {
  transform: rotate(-90deg);
}

.section-header .count {
  margin-left: auto;
  background: #3e4451;
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 10px;
}

.section-content {
  margin-top: 4px;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  font-size: 13px;
  color: #abb2bf;
  cursor: pointer;
  border-radius: 4px;
}

.file-item:hover {
  background: #2c313a;
}

.file-status {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 600;
  border-radius: 3px;
}

.file-status.M {
  background: #e5c07b;
  color: #282c34;
}

.file-status.A {
  background: #98c379;
  color: #282c34;
}

.file-status.D {
  background: #e06c75;
  color: #282c34;
}

.file-status.staged {
  background: #61afef;
  color: #282c34;
}

.file-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty-section {
  padding: 12px 8px;
  font-size: 12px;
  color: #5c6370;
}

.commit-section {
  margin-top: 16px;
}

.commit-input {
  width: 100%;
  min-height: 80px;
  padding: 10px 12px;
  background: #1e2127;
  border: 1px solid #3e4451;
  border-radius: 4px;
  color: #abb2bf;
  font-size: 13px;
  resize: vertical;
  outline: none;
  font-family: inherit;
}

.commit-input:focus {
  border-color: #61afef;
}

.commit-input::placeholder {
  color: #5c6370;
}

.commit-btn {
  width: 100%;
  margin-top: 8px;
  padding: 8px 16px;
  background: #61afef;
  color: #282c34;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.commit-btn:hover:not(:disabled) {
  background: #528bff;
}

.commit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.branch-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  padding: 8px 12px;
  background: #1e2127;
  border-radius: 4px;
  font-size: 12px;
  color: #abb2bf;
}
</style>
