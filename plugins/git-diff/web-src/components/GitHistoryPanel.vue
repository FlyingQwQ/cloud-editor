<template>
  <div class="git-history-panel">
    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-state">
      <div class="spinner"></div>
      <p>检查 git 状态...</p>
    </div>

    <!-- 非 Git 目录 -->
    <div v-else-if="!isGitRepoComputed" class="non-git-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="18" cy="18" r="3"/>
        <circle cx="6" cy="6" r="3"/>
        <path d="M13 6h3a2 2 0 0 1 2 2v7"/>
        <line x1="6" y1="9" x2="6" y2="21"/>
      </svg>
      <p class="title">非 Git 仓库</p>
      <p class="hint">打开包含 .git 目录的文件夹以查看历史记录</p>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="error-state">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <p>{{ error }}</p>
      <button @click="refresh" class="retry-btn">重试</button>
    </div>

    <!-- 空状态 -->
    <div v-else-if="!isLoadingCommits && commits.length === 0" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
        <line x1="3" y1="9" x2="21" y2="9"/>
        <line x1="9" y1="21" x2="9" y2="9"/>
      </svg>
      <p class="title">暂无提交记录</p>
      <p class="hint">创建首次提交后即可在此查看历史</p>
    </div>

    <!-- 正常状态 -->
    <template v-else>
      <!-- 头部 -->
      <div class="panel-header">
        <div class="branch-info" v-if="currentBranch">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="6" y1="3" x2="6" y2="15"/>
            <circle cx="18" cy="18" r="3"/>
            <circle cx="6" cy="18" r="3"/>
            <path d="M6 15a6 6 0 0 0 6 6h3"/>
          </svg>
          <span class="branch-name">{{ currentBranch }}</span>
        </div>
        <button @click="refresh" class="refresh-btn" :disabled="isLoadingAny" title="刷新">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M23 4v6h-6M1 20v-6h6"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l5.64 5.64A9 9 0 0 0 20.49 15"/>
          </svg>
        </button>
      </div>

      <!-- 提交列表 -->
      <div class="commit-list" ref="commitList" @scroll="handleScroll">
        <CommitItem
          v-for="commit in commits"
          :key="commit.hash"
          :commit="commit"
          :isSelected="commit.hash === selectedCommitHash"
          @click="selectCommit(commit.hash)"
        />

        <!-- 加载更多 -->
        <div v-if="hasMoreCommits" class="load-more">
          <button
            @click="loadMore"
            :disabled="isLoadingCommits"
            class="load-more-btn"
          >
            <span v-if="isLoadingCommits">加载中...</span>
            <span v-else>加载更多提交</span>
          </button>
        </div>
      </div>

      <!-- 变更文件面板 -->
      <FileListPanel
        v-if="selectedCommitHash"
        :files="changedFiles"
        :isLoading="isLoadingFiles"
        :selectedFilePath="selectedFilePath"
        @select-file="handleSelectFile"
        @close="clearSelection"
      />
    </template>
  </div>
</template>

<script>
import { mapState, mapGetters, mapActions } from 'vuex';
import CommitItem from './CommitItem.vue';
import FileListPanel from './FileListPanel.vue';

// Host CommandRegistry accessed via plugin sandbox
function executeCommand(commandId, ...args) {
  const sandbox = window.__pluginSandbox || {};
  if (sandbox.api && sandbox.api.commands) {
    return sandbox.api.commands.executeCommand(commandId, ...args);
  }
}

export default {
  name: 'GitHistoryPanel',

  components: {
    CommitItem,
    FileListPanel
  },

  computed: {
    ...mapState('git', [
      'commits',
      'changedFiles',
      'selectedCommitHash',
      'selectedFilePath',
      'isLoading',
      'isLoadingCommits',
      'isLoadingFiles',
      'error',
      'isGitRepo',
      'hasMoreCommits'
    ]),
    ...mapGetters('git', ['isLoadingAny', 'currentBranch']),

    isGitRepoComputed() {
      return this.isGitRepo;
    }
  },

  methods: {
    ...mapActions('git', [
      'refresh',
      'loadMoreCommits',
      'selectCommit',
      'selectFile'
    ]),

    clearSelection() {
      this.selectCommit(null);
    },

    loadMore() {
      this.loadMoreCommits();
    },

    handleScroll() {
      const list = this.$refs.commitList;
      if (!list || !this.hasMoreCommits || this.isLoadingCommits) return;

      const threshold = 100;
      const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < threshold;

      if (nearBottom) {
        this.loadMore();
      }
    },

    async handleSelectFile(filePath) {
      // 使用 api.commands 打开新的差异标签页
      executeCommand('git.openDiff', this.selectedCommitHash, filePath);
    }
  },

  mounted() {
    // 如果是 git 仓库且没有提交记录，初始加载
    if (this.isGitRepoComputed && this.commits.length === 0) {
      this.refresh();
    }
  },

  watch: {
    // 监听 git 仓库状态变化，切换项目后自动加载
    isGitRepoComputed(newVal, oldVal) {
      // 当从非 git 仓库变为 git 仓库，或者切换项目后重新检测为 git 仓库时
      if (newVal && !oldVal && this.commits.length === 0) {
        this.refresh();
      }
    }
  }
};
</script>

<style scoped>
.git-history-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-secondary, #252526);
  color: var(--text-primary, #cccccc);
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 20px;
}

.spinner {
  width: 24px;
  height: 24px;
  border: 2px solid var(--border-secondary, #555);
  border-top-color: var(--accent-primary, #007acc);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-state p {
  margin-top: 12px;
  color: var(--text-secondary, #888);
  font-size: 13px;
}

/* 非 Git 状态 */
.non-git-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px 20px;
  text-align: center;
}

.non-git-state svg {
  color: var(--text-tertiary, #555);
  margin-bottom: 16px;
}

.non-git-state .title {
  font-size: 14px;
  color: var(--text-secondary, #888);
  margin: 0;
}

.non-git-state .hint {
  font-size: 12px;
  color: var(--text-muted, #666);
  margin-top: 8px;
}

/* 错误状态 */
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 20px;
}

.error-state svg {
  color: var(--accent-error, #f44336);
  margin-bottom: 12px;
}

.error-state p {
  color: var(--accent-error, #f44336);
  font-size: 13px;
  margin: 0;
}

.retry-btn {
  margin-top: 12px;
  padding: 6px 16px;
  background: var(--accent-primary, #007acc);
  color: white;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
}

.retry-btn:hover {
  background: var(--accent-secondary, #005a9e);
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px 20px;
  text-align: center;
}

.empty-state svg {
  color: var(--text-tertiary, #555);
  margin-bottom: 16px;
}

.empty-state .title {
  font-size: 14px;
  color: var(--text-secondary, #888);
  margin: 0;
}

.empty-state .hint {
  font-size: 12px;
  color: var(--text-muted, #666);
  margin-top: 8px;
}

/* 面板头部 */
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border-secondary, #3c3c3c);
  min-height: 36px;
}

.branch-info {
  display: flex;
  align-items: center;
  gap: 6px;
}

.branch-info svg {
  color: var(--accent-primary, #007acc);
}

.branch-name {
  font-size: 12px;
  color: var(--text-primary, #cccccc);
}

.refresh-btn {
  padding: 4px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--text-secondary, #888);
  border-radius: 3px;
}

.refresh-btn:hover:not(:disabled) {
  background: var(--bg-hover, #3c3c3c);
  color: var(--text-primary, #cccccc);
}

.refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 提交列表 */
.commit-list {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

/* 加载更多 */
.load-more {
  padding: 12px;
  text-align: center;
}

.load-more-btn {
  padding: 8px 16px;
  background: var(--bg-hover, #3c3c3c);
  color: var(--text-primary, #cccccc);
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
}

.load-more-btn:hover:not(:disabled) {
  background: var(--bg-active, #4c4c4c);
}

.load-more-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>