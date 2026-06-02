<template>
  <div class="extension-detail">
    <div class="detail-header">
      <div class="extension-icon-large">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <path d="M9 9h6M9 12h6M9 15h4"/>
        </svg>
      </div>
      <div class="extension-header-info">
        <h1 class="extension-title">{{ extension?.name || $t('extensionDetail.unknown') }}</h1>
        <div class="extension-meta-row">
          <span class="extension-id">{{ extension?.id }}</span>
          <span class="extension-version">v{{ extension?.version || '1.0.0' }}</span>
          <span class="extension-author" v-if="extension?.author">{{ extension?.author }}</span>
        </div>
        <div class="extension-status-badge" :class="extension?.state">
          {{ formatState(extension?.state) }}
        </div>
      </div>
      <div class="extension-actions">
        <button
          class="action-btn primary"
          :class="{ disabled: extension?.enabled }"
          @click="enableExtension"
          v-if="!extension?.enabled"
        >
          {{ $t('extensions.enable') }}
        </button>
        <button
          class="action-btn danger"
          :class="{ disabled: !extension?.enabled }"
          @click="disableExtension"
          v-if="extension?.enabled"
        >
          {{ $t('extensions.disable') }}
        </button>
      </div>
    </div>

    <div class="detail-content">
      <section class="detail-section">
        <h2>{{ $t('extensionDetail.description') }}</h2>
        <p class="description-text">{{ extension?.description || $t('extensionDetail.noDescription') }}</p>
      </section>

      <section class="detail-section" v-if="extension?.activationEvents?.length">
        <h2>{{ $t('extensions.activationEvents') }}</h2>
        <div class="activation-list">
          <code v-for="event in extension.activationEvents" :key="event" class="activation-event">
            {{ event }}
          </code>
        </div>
      </section>

      <section class="detail-section" v-if="extension?.contributes">
        <h2>{{ $t('extensions.contributes') }}</h2>
        <div class="contributions">
          <div v-if="extension.contributes.commands?.length" class="contribution-group">
            <h3>{{ $t('extensions.commands') }}</h3>
            <div class="contribution-list">
              <div v-for="cmd in extension.contributes.commands" :key="cmd.command" class="contribution-item">
                <span class="contribution-id">{{ cmd.command }}</span>
                <span class="contribution-title">{{ cmd.title }}</span>
              </div>
            </div>
          </div>

          <div v-if="extension.contributes.keybindings?.length" class="contribution-group">
            <h3>{{ $t('extensions.keybindings') }}</h3>
            <div class="contribution-list">
              <div v-for="kb in extension.contributes.keybindings" :key="kb.command" class="contribution-item">
                <span class="contribution-id">{{ kb.command }}</span>
                <kbd class="keybinding">{{ formatKeybinding(kb.key) }}</kbd>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="detail-section">
        <h2>{{ $t('extensions.readme') }}</h2>
        <div class="readme-content" v-html="renderedReadme"></div>
      </section>
    </div>
  </div>
</template>

<script>
import { marked } from 'marked';

// Configure marked options
marked.setOptions({
  breaks: true,
  gfm: true,
  headerIds: false,
  mangle: false
});

export default {
  name: 'ExtensionDetail',

  computed: {
    extension() {
      // 从当前激活的特殊页签获取扩展ID
      const activeSpecialTab = this.$store?.state?.activeSpecialTab;
      if (!activeSpecialTab) return null;

      // 查找当前激活的特殊页签
      const specialTabs = this.$store?.state?.specialTabs || [];
      const currentTab = specialTabs.find(t => t.id === activeSpecialTab);
      if (!currentTab || !currentTab.extensionId) return null;

      // 从 extensions store 获取扩展信息
      const extensions = this.$store?.state?.extensions?.extensions || [];
      return extensions.find(ext => ext.id === currentTab.extensionId) || null;
    },

    renderedReadme() {
      const readme = this.extension?.readme || this.extension?.description || this.$t('extensionDetail.noReadme');
      return this.renderMarkdown(readme);
    }
  },

  methods: {
    formatState(state) {
      const stateKey = {
        inactive: 'inactive',
        activating: 'activating',
        active: 'active',
        deactivated: 'deactivated',
        failed: 'failed'
      };
      const key = stateKey[state] || 'unknown';
      return this.$t(`extensions.${key}`);
    },

    formatKeybinding(key) {
      return key
        .replace('Ctrl', '⌃')
        .replace('Shift', '⇧')
        .replace('Alt', '⌥')
        .replace(/\+/g, ' ');
    },

    renderMarkdown(text) {
      if (!text) return '';

      try {
        // Use marked to parse markdown
        const html = marked.parse(text);

        // Sanitize HTML to prevent XSS (basic sanitization)
        return this.sanitizeHtml(html);
      } catch (error) {
        console.error('Error parsing markdown:', error);
        return text;
      }
    },

    sanitizeHtml(html) {
      // Basic HTML sanitization - remove script tags and dangerous attributes
      return html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/on\w+="[^"]*"/gi, '')
        .replace(/on\w+='[^']*'/gi, '')
        .replace(/javascript:/gi, '');
    },

    async enableExtension() {
      if (this.extension && this.$store) {
        await this.$store.dispatch('extensions/enableExtension', this.extension.id);
      }
    },

    async disableExtension() {
      if (this.extension && this.$store) {
        await this.$store.dispatch('extensions/disableExtension', this.extension.id);
      }
    }
  }
};
</script>

<style scoped>
.extension-detail {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
  overflow-y: auto;
}

.detail-header {
  display: flex;
  align-items: flex-start;
  gap: 24px;
  padding: 24px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
}

.extension-icon-large {
  width: 80px;
  height: 80px;
  background: var(--bg-primary);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent-primary);
  flex-shrink: 0;
}

.extension-header-info {
  flex: 1;
}

.extension-title {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.extension-meta-row {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}

.extension-id {
  font-size: 13px;
  color: var(--text-secondary);
  font-family: 'JetBrains Mono', monospace;
}

.extension-version {
  font-size: 13px;
  color: var(--accent-primary);
}

.extension-author {
  font-size: 13px;
  color: var(--text-secondary);
}

.extension-status-badge {
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 12px;
  background: var(--border-secondary);
  color: var(--text-primary);
  display: inline-block;
}

.extension-status-badge.active {
  background: rgba(152, 195, 121, 0.2);
  color: var(--accent-success);
}

.extension-status-badge.failed {
  background: rgba(224, 108, 117, 0.2);
  color: var(--accent-error);
}

.extension-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.action-btn.primary {
  background: var(--accent-primary);
  color: var(--bg-secondary);
}

.action-btn.primary:hover {
  filter: brightness(1.1);
}

.action-btn.danger {
  background: var(--accent-error);
  color: var(--bg-secondary);
}

.action-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.detail-content {
  padding: 24px;
}

.detail-section {
  margin-bottom: 24px;
}

.detail-section h2 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 12px 0;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-secondary);
}

.description-text {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.6;
  margin: 0;
}

.activation-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.activation-event {
  font-size: 12px;
  padding: 4px 8px;
  background: var(--bg-secondary);
  border-radius: 4px;
  color: var(--accent-warning);
  font-family: 'JetBrains Mono', monospace;
}

.contributions {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.contribution-group h3 {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.contribution-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.contribution-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: var(--bg-secondary);
  border-radius: 4px;
}

.contribution-id {
  font-size: 12px;
  color: var(--accent-primary);
  font-family: 'JetBrains Mono', monospace;
}

.contribution-title {
  font-size: 13px;
  color: var(--text-primary);
}

.keybinding {
  font-size: 11px;
  padding: 2px 6px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 3px;
  color: var(--text-primary);
  font-family: 'JetBrains Mono', monospace;
}

.readme-content {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.6;
  background: var(--bg-secondary);
  padding: 16px;
  border-radius: 6px;
}

/* Markdown styles */
.readme-content :deep(h1) {
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 16px 0;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-secondary);
}

.readme-content :deep(h2) {
  font-size: 20px;
  font-weight: 600;
  margin: 24px 0 12px 0;
}

.readme-content :deep(h3) {
  font-size: 16px;
  font-weight: 500;
  margin: 20px 0 8px 0;
}

.readme-content :deep(h4) {
  font-size: 14px;
  font-weight: 500;
  margin: 16px 0 8px 0;
}

.readme-content :deep(p) {
  margin: 0 0 12px 0;
}

.readme-content :deep(ul),
.readme-content :deep(ol) {
  margin: 0 0 12px 0;
  padding-left: 24px;
}

.readme-content :deep(li) {
  margin-bottom: 4px;
}

.readme-content :deep(code) {
  font-size: 13px;
  padding: 2px 6px;
  background: var(--bg-tertiary);
  border-radius: 3px;
  color: var(--accent-warning);
  font-family: 'JetBrains Mono', monospace;
}

.readme-content :deep(pre) {
  margin: 12px 0;
  padding: 12px;
  background: var(--bg-tertiary);
  border-radius: 6px;
  overflow-x: auto;
}

.readme-content :deep(pre code) {
  padding: 0;
  background: transparent;
  display: block;
}

.readme-content :deep(a) {
  color: var(--accent-primary);
  text-decoration: none;
}

.readme-content :deep(a:hover) {
  text-decoration: underline;
}

.readme-content :deep(blockquote) {
  margin: 12px 0;
  padding: 8px 16px;
  border-left: 4px solid var(--accent-primary);
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.readme-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 12px 0;
}

.readme-content :deep(th),
.readme-content :deep(td) {
  padding: 8px 12px;
  border: 1px solid var(--border-secondary);
  text-align: left;
}

.readme-content :deep(th) {
  background: var(--bg-tertiary);
  font-weight: 500;
}

.readme-content :deep(hr) {
  border: none;
  border-top: 1px solid var(--border-secondary);
  margin: 16px 0;
}

.readme-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
}
</style>