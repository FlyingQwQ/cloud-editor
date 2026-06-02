<template>
  <div class="goto-line-overlay" v-if="visible" @click.self="close">
    <div class="goto-line-dialog">
      <div class="dialog-input-wrapper">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 5v14M5 12l7-7 7 7"/>
        </svg>
        <input
          ref="input"
          type="text"
          v-model="lineNumber"
          :placeholder="placeholder"
          class="dialog-input"
          @keydown="handleKeydown"
        />
        <span v-if="error" class="error-message">{{ error }}</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'GoToLine',
  props: {
    visible: Boolean,
    maxLines: {
      type: Number,
      default: 1
    }
  },
  data() {
    return {
      lineNumber: '',
      error: ''
    };
  },
  computed: {
    placeholder() {
      return this.$t('editor.goToLine') + ` (1-${this.maxLines})`;
    }
  },
  watch: {
    visible(newVal) {
      if (newVal) {
        this.lineNumber = '';
        this.error = '';
        this.$nextTick(() => {
          this.$refs.input?.focus();
        });
      }
    }
  },
  methods: {
    close() {
      this.$emit('close');
    },
    handleKeydown(event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        this.goToLine();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        this.close();
      }
    },
    goToLine() {
      const line = parseInt(this.lineNumber, 10);
      if (isNaN(line)) {
        this.error = this.$t('common.error');
        return;
      }
      if (line < 1) {
        this.error = this.$t('common.error');
        return;
      }
      if (line > this.maxLines) {
        this.error = this.$t('common.error');
        return;
      }
      this.$emit('goto', line);
      this.close();
    }
  }
};
</script>

<style scoped>
.goto-line-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 15vh;
  z-index: 1000;
}

.goto-line-dialog {
  background: var(--bg-secondary);
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  width: 100%;
  max-width: 400px;
  overflow: hidden;
}

.dialog-input-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
}

.dialog-input-wrapper svg {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.dialog-input {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 14px;
  outline: none;
}

.dialog-input::placeholder {
  color: var(--text-tertiary);
}

.error-message {
  color: var(--color-error, #f44747);
  font-size: 12px;
  white-space: nowrap;
}
</style>
