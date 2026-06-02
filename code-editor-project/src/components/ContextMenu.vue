<template>
  <div
    v-if="visible"
    class="context-menu"
    :style="{ top: position.y + 'px', left: position.x + 'px' }"
    @click.stop
  >
    <template v-for="(item, index) in menuItems">
      <div
        v-if="item.separator"
        :key="'sep-' + index"
        class="menu-separator"
      ></div>
      <div
        v-else
        :key="item.action || index"
        class="menu-item"
        :class="{ disabled: item.disabled }"
        @click="handleClick(item)"
      >
        <span class="menu-label">{{ item.label }}</span>
      </div>
    </template>
  </div>
</template>

<script>
export default {
  name: 'ContextMenu',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    position: {
      type: Object,
      default: () => ({ x: 0, y: 0 })
    },
    items: {
      type: Array,
      default: () => []
    },
    target: {
      type: Object,
      default: null
    }
  },
  computed: {
    menuItems() {
      return this.items || [];
    }
  },
  methods: {
    handleClick(item) {
      if (item.disabled) return;
      this.$emit('action', { action: item.action, target: this.target });
      this.$emit('close');
    },
    handleOutsideClick(e) {
      if (this.$el && !this.$el.contains(e.target)) {
        this.$emit('close');
      }
    }
  },
  watch: {
    visible(newVal) {
      if (newVal) {
        this.$nextTick(() => {
          document.addEventListener('click', this.handleOutsideClick);
        });
      } else {
        document.removeEventListener('click', this.handleOutsideClick);
      }
    }
  },
  beforeDestroy() {
    document.removeEventListener('click', this.handleOutsideClick);
  }
};
</script>

<style scoped>
.context-menu {
  position: fixed;
  background: #21252b;
  border: 1px solid #3e4451;
  border-radius: 6px;
  padding: 4px 0;
  min-width: 150px;
  z-index: 10000;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  cursor: pointer;
  transition: background 0.1s ease;
}

.menu-item:hover:not(.disabled) {
  background: #2c313a;
}

.menu-item.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.menu-label {
  font-size: 13px;
  color: #abb2bf;
}

.menu-separator {
  height: 1px;
  background: #3e4451;
  margin: 4px 8px;
}
</style>