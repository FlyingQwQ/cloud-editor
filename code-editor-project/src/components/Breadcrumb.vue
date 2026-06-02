<template>
  <div class="breadcrumb" v-if="path">
    <template v-for="(part, index) in pathParts">
      <span
        :key="part + index"
        class="breadcrumb-item"
        :class="{ clickable: index < pathParts.length - 1 }"
        @click="handleClick(index)"
      >
        {{ part }}
      </span>
      <span
        v-if="index < pathParts.length - 1"
        :key="'sep' + index"
        class="breadcrumb-separator"
      >
        ›
      </span>
    </template>
  </div>
</template>

<script>
export default {
  name: 'Breadcrumb',
  props: {
    path: {
      type: String,
      default: ''
    }
  },
  computed: {
    pathParts() {
      if (!this.path) return [];
      return this.path.split('/');
    }
  },
  methods: {
    handleClick(index) {
      // Only emit for parent directories (not the current file)
      if (index < this.pathParts.length - 1) {
        const parentPath = this.pathParts.slice(0, index + 1).join('/');
        this.$emit('navigate', parentPath);
      }
    }
  }
};
</script>

<style scoped>
.breadcrumb {
  height: 24px;
  background: var(--bg-primary);
  border-bottom: 1px solid var(--border-primary);
  display: flex;
  align-items: center;
  padding: 0 16px;
  font-size: 12px;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.breadcrumb-item {
  padding: 2px 6px;
  border-radius: 4px;
  transition: all 0.15s ease;
}

.breadcrumb-item.clickable {
  cursor: pointer;
}

.breadcrumb-item.clickable:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.breadcrumb-separator {
  opacity: 0.5;
  margin: 0 2px;
}
</style>