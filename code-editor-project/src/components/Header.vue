<template>
  <div class="header-wrapper">
    <!-- Title Bar -->
    <header class="title-bar">
      <div class="title-left">
        <div class="logo">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M16 18l6-6-6-6M8 6l-6 6 6 6" stroke="#61afef"/>
          </svg>
          <span class="logo-text">Code Editor</span>
        </div>
      </div>

      <div class="title-center">
        <span class="current-title">{{ currentTitle }}</span>
      </div>

      <div class="title-right">
        <!-- Window controls placeholder -->
      </div>
    </header>

    <!-- Menu Bar -->
    <MenuBar />
  </div>
</template>

<script>
import MenuBar from './MenuBar.vue';

export default {
  name: 'AppHeader',
  components: {
    MenuBar
  },
  props: {
    activeTab: {
      type: String,
      default: null
    }
  },
  computed: {
    currentTitle() {
      if (this.activeTab) {
        return this.activeTab.split('/').pop();
      }
      return 'Code Editor';
    }
  }
};
</script>

<style scoped>
.header-wrapper {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.title-bar {
  height: 36px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
  display: flex;
  align-items: center;
  padding: 0 12px;
}

.title-left {
  display: flex;
  align-items: center;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
}

.logo-text {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: -0.02em;
}

.title-center {
  flex: 1;
  display: flex;
  justify-content: center;
}

.current-title {
  font-size: 12px;
  color: var(--text-secondary);
}

.title-right {
  display: flex;
  align-items: center;
}
</style>