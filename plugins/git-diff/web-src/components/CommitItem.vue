<template>
  <div class="commit-item" :class="{ selected: isSelected }" @click="$emit('click')">
    <div class="commit-hash">{{ commit.shortHash }}</div>
    <div class="commit-message">{{ truncatedMessage }}</div>
    <div class="commit-meta">
      <span class="commit-author">{{ commit.author.name }}</span>
      <span class="commit-time">{{ commit.dateRelative }}</span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'CommitItem',

  props: {
    commit: {
      type: Object,
      required: true
    },
    isSelected: {
      type: Boolean,
      default: false
    }
  },

  computed: {
    truncatedMessage() {
      const message = this.commit.message || '';
      const firstLine = message.split('\n')[0];
      if (firstLine.length > 60) {
        return firstLine.substring(0, 60) + '...';
      }
      return firstLine;
    }
  }
};
</script>

<style scoped>
.commit-item {
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-secondary, #3c3c3c);
  cursor: pointer;
  transition: background-color 0.15s;
}

.commit-item:hover {
  background: var(--bg-hover, #2a2d2e);
}

.commit-item.selected {
  background: var(--selection-bg, #094771);
}

.commit-hash {
  font-size: 11px;
  color: var(--accent-primary, #007acc);
  font-family: 'JetBrains Mono', monospace;
  margin-bottom: 4px;
}

.commit-message {
  font-size: 13px;
  color: var(--text-primary, #cccccc);
  line-height: 1.4;
  margin-bottom: 6px;
}

.commit-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 11px;
  color: var(--text-secondary, #888);
}

.commit-author {
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 120px;
}

.commit-time {
  color: var(--text-muted, #666);
}
</style>