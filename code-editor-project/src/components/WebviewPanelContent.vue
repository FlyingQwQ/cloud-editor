<template>
  <div class="webview-panel-content">
    <iframe
      ref="iframe"
      class="webview-iframe"
      sandbox="allow-scripts allow-same-origin"
      srcdoc="<!DOCTYPE html><html><head></head><body></body></html>"
      @load="onIframeLoad"
    ></iframe>
  </div>
</template>

<script>
export default {
  name: 'WebviewPanelContent',
  props: {
    panelId: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      htmlContent: '',
      iframeReady: false
    };
  },
  computed: {
    eventBus() {
      return this.$eventBus;
    }
  },
  watch: {
    htmlContent(newHtml) {
      if (newHtml && this.iframeReady) {
        this.updateIframeContent();
      }
    }
  },
  methods: {
    setHtml(html) {
      console.log('WebviewPanelContent setHtml called for', this.panelId, 'html length:', html?.length);
      this.htmlContent = html;
      if (this.iframeReady && this.$refs.iframe) {
        this.updateIframeContent();
      }
    },

    updateIframeContent() {
      if (this.$refs.iframe && this.htmlContent) {
        const iframe = this.$refs.iframe;
        try {
          const doc = iframe.contentDocument || iframe.contentWindow.document;
          doc.open();
          doc.write(this.htmlContent);
          doc.close();
          console.log('WebviewPanelContent:', this.panelId, 'iframe content updated successfully');
        } catch (e) {
          console.error('WebviewPanelContent: Error updating iframe:', e);
          iframe.srcdoc = this.htmlContent;
        }
      }
    },

    onIframeLoad() {
      console.log('WebviewPanelContent: iframe loaded for', this.panelId);
      this.iframeReady = true;
      if (this.htmlContent) {
        this.$nextTick(() => {
          this.updateIframeContent();
        });
      }
    },

    refresh() {
      if (this.htmlContent) {
        this.updateIframeContent();
      }
    },

    postMessage(message) {
      if (this.$refs.iframe && this.iframeReady) {
        this.$refs.iframe.contentWindow.postMessage(message, '*');
      }
    },

    handleHtmlUpdate(data) {
      if (data.id === this.panelId) {
        console.log('WebviewPanelContent: received html update for', this.panelId);
        this.setHtml(data.html);
      }
    },

    handlePanelShow(data) {
      // 当面板显示时，请求扩展更新内容
      if (data.id === this.panelId && this.$eventBus) {
        console.log('WebviewPanelContent: panel show event for', this.panelId);
        // 触发扩展更新内容
        this.$eventBus.$emit('webview-panel-show', data);
      }
    }
  },
  mounted() {
    console.log('WebviewPanelContent mounted, panelId:', this.panelId);
    if (this.$eventBus) {
      this.$eventBus.$on('webview-html-update', this.handleHtmlUpdate);

      // 通知扩展此面板已准备好，请求初始内容
      this.$eventBus.$emit('webview-panel-ready', { id: this.panelId });
    }
  },
  beforeDestroy() {
    if (this.$eventBus) {
      this.$eventBus.$off('webview-html-update', this.handleHtmlUpdate);
    }
  }
};
</script>

<style scoped>
.webview-panel-content {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.webview-iframe {
  width: 100%;
  height: 100%;
  border: none;
  background: #fff;
  flex: 1;
}
</style>
