<template>
  <div class="webview-panel" v-show="visible">
    <div class="webview-header">
      <span class="webview-title">{{ title }}</span>
      <div class="webview-actions">
        <button class="webview-btn" @click="refresh" title="Refresh">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M23 4v6h-6M1 20v-6h6"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
        </button>
        <button class="webview-btn webview-close" @click="close" title="Close">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    </div>
    <div class="webview-content-wrapper">
      <iframe
        ref="iframe"
        class="webview-content"
        sandbox="allow-scripts allow-same-origin"
        srcdoc="<!DOCTYPE html><html><head></head><body></body></html>"
        @load="onIframeLoad"
      ></iframe>
    </div>
  </div>
</template>

<script>
export default {
  name: 'WebviewPanel',
  props: {
    id: {
      type: String,
      default: ''
    },
    title: {
      type: String,
      default: 'Preview'
    },
    visible: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      htmlContent: '',
      iframeReady: false
    };
  },
  watch: {
    visible(newVal) {
      if (newVal && this.htmlContent) {
        // When becoming visible, wait for iframe to be ready then update
        this.$nextTick(() => {
          if (this.iframeReady) {
            this.updateIframeContent();
          }
        });
      }
    },
    htmlContent(newHtml) {
      if (newHtml && this.visible && this.iframeReady) {
        this.updateIframeContent();
      }
    }
  },
  methods: {
    /**
     * Set HTML content
     * @param {string} html - HTML content
     */
    setHtml(html) {
      console.log('WebviewPanel setHtml called, html length:', html?.length);
      this.htmlContent = html;

      // Try to update immediately if ready
      if (this.visible && this.iframeReady && this.$refs.iframe) {
        console.log('WebviewPanel updating iframe content immediately');
        this.updateIframeContent();
      } else {
        console.log('WebviewPanel not ready yet, visible:', this.visible, 'iframeReady:', this.iframeReady, 'hasRef:', !!this.$refs.iframe);
        // The watcher will handle updating when conditions are met
      }
    },

    /**
     * Update iframe content
     */
    updateIframeContent() {
      console.log('updateIframeContent called');
      if (this.$refs.iframe && this.htmlContent) {
        const iframe = this.$refs.iframe;
        try {
          const doc = iframe.contentDocument || iframe.contentWindow.document;
          doc.open();
          doc.write(this.htmlContent);
          doc.close();
          console.log('iframe content updated successfully');
        } catch (e) {
          console.error('Error updating iframe:', e);
          // Fallback: use srcdoc attribute
          iframe.srcdoc = this.htmlContent;
        }
      } else {
        console.log('iframe or htmlContent not available');
      }
    },

    /**
     * Handle iframe load
     */
    onIframeLoad() {
      console.log('iframe loaded, htmlContent length:', this.htmlContent?.length);
      this.iframeReady = true;
      // Update content if we have it
      if (this.htmlContent && this.visible) {
        this.$nextTick(() => {
          this.updateIframeContent();
        });
      }
    },

    /**
     * Post message to iframe
     * @param {any} message - Message to send
     */
    postMessage(message) {
      if (this.$refs.iframe && this.iframeReady) {
        this.$refs.iframe.contentWindow.postMessage(message, '*');
      }
    },

    /**
     * Refresh the preview
     */
    refresh() {
      if (this.htmlContent) {
        this.updateIframeContent();
      }
    },

    /**
     * Close the panel
     */
    close() {
      this.$emit('close', this.id);
    }
  },
  mounted() {
    // Listen for messages from iframe
    window.addEventListener('message', this.handleIframeMessage);
  },
  beforeDestroy() {
    window.removeEventListener('message', this.handleIframeMessage);
  },
  handleIframeMessage(event) {
    // Handle messages from iframe if needed
    this.$emit('message', event.data);
  }
};
</script>

<style scoped>
.webview-panel {
  width: 50%;
  min-width: 300px;
  max-width: 800px;
  background: var(--bg-primary);
  border-left: 1px solid var(--border-primary);
  display: flex;
  flex-direction: column;
}

.webview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
  height: 36px;
  flex-shrink: 0;
}

.webview-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.webview-actions {
  display: flex;
  gap: 4px;
}

.webview-btn {
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.webview-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.webview-content-wrapper {
  flex: 1;
  overflow: hidden;
}

.webview-content {
  width: 100%;
  height: 100%;
  border: none;
  background: #fff;
}
</style>