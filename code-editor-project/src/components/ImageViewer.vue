<template>
  <div class="image-viewer">
    <!-- 工具栏 -->
    <div class="image-toolbar">
      <div class="toolbar-left">
        <span class="image-name">{{ fileName }}</span>
        <span class="image-info" v-if="imageInfo">{{ imageInfo }}</span>
      </div>
      <div class="toolbar-right">
        <button class="toolbar-btn" @click="zoomIn" title="放大">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            <line x1="11" y1="8" x2="11" y2="14"/>
            <line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
        </button>
        <button class="toolbar-btn" @click="zoomOut" title="缩小">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            <line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
        </button>
        <button class="toolbar-btn" @click="resetZoom" title="重置">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
          </svg>
        </button>
        <span class="zoom-level">{{ Math.round(scale * 100) }}%</span>
        <div class="toolbar-separator"></div>
        <button class="toolbar-btn" @click="rotateLeft" title="左旋转">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M2.5 2v6h6M2.66 15.57a10 10 0 1 0 .57-8.38"/>
          </svg>
        </button>
        <button class="toolbar-btn" @click="rotateRight" title="右旋转">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38"/>
          </svg>
        </button>
        <div class="toolbar-separator"></div>
        <button class="toolbar-btn" @click="downloadImage" title="下载">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
        </button>
      </div>
    </div>

    <!-- 图片显示区域 -->
    <div
      class="image-container"
      ref="container"
      @wheel="handleWheel"
      @mousedown="startDrag"
      @mousemove="handleDrag"
      @mouseup="endDrag"
      @mouseleave="endDrag"
    >
      <img
        ref="image"
        :src="imageSrc"
        :style="imageStyle"
        @load="onImageLoad"
        @error="onImageError"
        draggable="false"
      />
      <div v-if="loading" class="image-loading">
        <div class="spinner"></div>
        <span>加载中...</span>
      </div>
      <div v-if="error" class="image-error">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="15" y1="9" x2="9" y2="15"/>
          <line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
        <span>无法加载图片</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ImageViewer',
  props: {
    path: {
      type: String,
      required: true
    }
  },
  data() {
    return {
      scale: 1,
      rotation: 0,
      translateX: 0,
      translateY: 0,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0,
      loading: true,
      error: false,
      imageWidth: 0,
      imageHeight: 0,
      imageSrc: ''
    };
  },
  computed: {
    fileName() {
      return this.path.split('/').pop() || this.path.split('\\').pop();
    },
    imageInfo() {
      if (this.imageWidth && this.imageHeight) {
        return `${this.imageWidth} × ${this.imageHeight}`;
      }
      return '';
    },
    imageStyle() {
      return {
        transform: `scale(${this.scale}) rotate(${this.rotation}deg) translate(${this.translateX}px, ${this.translateY}px)`,
        transition: this.isDragging ? 'none' : 'transform 0.2s ease'
      };
    }
  },
  mounted() {
    this.loadImage();
  },
  watch: {
    path() {
      this.resetView();
      this.loadImage();
    }
  },
  methods: {
    async loadImage() {
      this.loading = true;
      this.error = false;

      try {
        // 使用图片 API 获取图片
        const token = localStorage.getItem('authToken');
        const baseUrl = 'http://localhost:2026';
        this.imageSrc = `${baseUrl}/api/fs/image?path=${encodeURIComponent(this.path)}&token=${token || ''}`;
      } catch (err) {
        console.error('Failed to load image:', err);
        this.error = true;
        this.loading = false;
      }
    },
    onImageLoad() {
      this.loading = false;
      this.error = false;
      const img = this.$refs.image;
      this.imageWidth = img.naturalWidth;
      this.imageHeight = img.naturalHeight;

      // 自动缩放以适应容器
      this.fitToContainer();
    },
    onImageError() {
      this.loading = false;
      this.error = true;
    },
    fitToContainer() {
      const container = this.$refs.container;
      if (!container || !this.imageWidth || !this.imageHeight) return;

      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;

      const scaleX = (containerWidth - 40) / this.imageWidth;
      const scaleY = (containerHeight - 40) / this.imageHeight;

      this.scale = Math.min(scaleX, scaleY, 1);
      this.translateX = 0;
      this.translateY = 0;
    },
    zoomIn() {
      this.scale = Math.min(this.scale * 1.2, 10);
    },
    zoomOut() {
      this.scale = Math.max(this.scale / 1.2, 0.1);
    },
    resetZoom() {
      this.fitToContainer();
      this.rotation = 0;
    },
    rotateLeft() {
      this.rotation -= 90;
    },
    rotateRight() {
      this.rotation += 90;
    },
    handleWheel(e) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      this.scale = Math.max(0.1, Math.min(10, this.scale + delta));
    },
    startDrag(e) {
      if (e.button === 0) {
        this.isDragging = true;
        this.dragStartX = e.clientX - this.translateX;
        this.dragStartY = e.clientY - this.translateY;
      }
    },
    handleDrag(e) {
      if (this.isDragging) {
        this.translateX = e.clientX - this.dragStartX;
        this.translateY = e.clientY - this.dragStartY;
      }
    },
    endDrag() {
      this.isDragging = false;
    },
    resetView() {
      this.scale = 1;
      this.rotation = 0;
      this.translateX = 0;
      this.translateY = 0;
      this.loading = true;
      this.error = false;
    },
    downloadImage() {
      window.open(this.imageSrc, '_blank');
    }
  }
};
</script>

<style scoped>
.image-viewer {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg-primary, #1e1e1e);
}

.image-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: var(--bg-secondary, #252526);
  border-bottom: 1px solid var(--border-primary, #333);
  height: 40px;
  flex-shrink: 0;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.image-name {
  font-size: 13px;
  color: var(--text-primary, #d4d4d4);
  font-weight: 500;
}

.image-info {
  font-size: 12px;
  color: var(--text-secondary, #9d9d9d);
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.toolbar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: transparent;
  border: none;
  color: var(--text-secondary, #9d9d9d);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.15s ease;
}

.toolbar-btn:hover {
  background: var(--bg-hover, #3c3c3c);
  color: var(--text-primary, #d4d4d4);
}

.zoom-level {
  font-size: 12px;
  color: var(--text-secondary, #9d9d9d);
  min-width: 40px;
  text-align: center;
}

.toolbar-separator {
  width: 1px;
  height: 20px;
  background: var(--border-secondary, #404040);
  margin: 0 8px;
}

.image-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
  cursor: grab;
}

.image-container:active {
  cursor: grabbing;
}

.image-container img {
  max-width: none;
  max-height: none;
  user-select: none;
}

.image-loading,
.image-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-secondary, #9d9d9d);
  font-size: 14px;
}

.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--border-secondary, #404040);
  border-top-color: var(--accent-primary, #007acc);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>