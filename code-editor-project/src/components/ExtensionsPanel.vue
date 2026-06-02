<template>
  <div class="extensions-panel">
    <div class="panel-header">
      <span>{{ $t('sidebar.extensions') || 'EXTENSIONS' }}</span>
    </div>

    <div class="extensions-content">
      <div class="search-wrapper">
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="$t('extensions.search') || 'Search Extensions'"
          class="search-input"
        />
      </div>

      <!-- Installed Extensions from Registry -->
      <div class="installed-section" v-if="registeredExtensions.length > 0">
        <div class="section-title">{{ $t('extensions.installed') || 'Installed' }} ({{ registeredExtensions.length }})</div>
        <div class="extensions-list">
          <div
            v-for="ext in filteredRegisteredExtensions"
            :key="ext.id"
            class="extension-item"
          >
            <div class="extension-icon" :style="{ background: getExtensionColor(ext) }">
              {{ ext.name.charAt(0) }}
            </div>
            <div class="extension-info">
              <div class="extension-name">{{ ext.name }}</div>
              <div class="extension-desc">{{ ext.description }}</div>
              <div class="extension-meta">
                <span class="extension-author">{{ ext.author }}</span>
                <span class="extension-version">v{{ ext.version }}</span>
              </div>
              <div class="extension-state" :class="ext.state">
                {{ getStateLabel(ext.state) }}
              </div>
            </div>
            <div class="extension-actions">
              <button
                v-if="ext.state === 'active'"
                class="action-btn disable"
                @click="deactivateExtension(ext)"
                :title="$t('extensions.deactivate') || 'Deactivate'"
              >
                {{ $t('extensions.disable') || 'Disable' }}
              </button>
              <button
                v-else-if="ext.state === 'inactive' && ext.enabled"
                class="action-btn activate"
                @click="activateExtension(ext)"
                :title="$t('extensions.activate') || 'Activate'"
              >
                {{ $t('extensions.enable') || 'Enable' }}
              </button>
              <button
                v-else-if="!ext.enabled"
                class="action-btn activate"
                @click="enableExtension(ext)"
                :title="$t('extensions.enable') || 'Enable'"
              >
                {{ $t('extensions.enable') || 'Enable' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Marketplace Extensions (mock data for future) -->
      <div class="marketplace-section">
        <div class="section-title">{{ $t('extensions.marketplace') || 'Marketplace' }}</div>
        <div class="extensions-list">
          <div
            v-for="ext in filteredMarketplaceExtensions"
            :key="ext.id"
            class="extension-item marketplace"
          >
            <div class="extension-icon" :style="{ background: ext.color }">
              {{ ext.name.charAt(0) }}
            </div>
            <div class="extension-info">
              <div class="extension-name">{{ ext.name }}</div>
              <div class="extension-desc">{{ ext.description }}</div>
              <div class="extension-meta">
                <span class="extension-author">{{ ext.author }}</span>
                <span class="extension-downloads">{{ formatDownloads(ext.downloads) }}</span>
              </div>
            </div>
            <button
              class="install-btn"
              :class="{ installed: isInstalled(ext.id) }"
              @click="toggleInstall(ext)"
            >
              {{ isInstalled(ext.id) ? ($t('extensions.installed') || 'Installed') : ($t('extensions.install') || 'Install') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex';
import { ExtensionRegistry, ExtensionState } from '../extensions';

export default {
  name: 'ExtensionsPanel',

  data() {
    return {
      searchQuery: '',
      registeredExtensions: [],
      marketplaceExtensions: [
        {
          id: 'prettier',
          name: 'Prettier',
          description: 'Code formatter using prettier',
          author: 'Prettier',
          downloads: 25000000,
          color: '#c596c7'
        },
        {
          id: 'eslint',
          name: 'ESLint',
          description: 'Integrates ESLint JavaScript into VS Code',
          author: 'Microsoft',
          downloads: 22000000,
          color: '#4b32c3'
        },
        {
          id: 'gitlens',
          name: 'GitLens',
          description: 'Supercharge Git within VS Code',
          author: 'GitKraken',
          downloads: 18000000,
          color: '#f05133'
        },
        {
          id: 'bracket-pair',
          name: 'Bracket Pair Colorizer',
          description: 'Colorizes matching brackets',
          author: 'CoenraadS',
          downloads: 8000000,
          color: '#ffc107'
        },
        {
          id: 'auto-rename',
          name: 'Auto Rename Tag',
          description: 'Auto rename paired HTML/XML tag',
          author: 'Jun Han',
          downloads: 12000000,
          color: '#e06c75'
        },
        {
          id: 'path-intellisense',
          name: 'Path Intellisense',
          description: 'Autocomplete filenames in your code',
          author: 'Christian Kohler',
          downloads: 9000000,
          color: '#61afef'
        }
      ]
    };
  },

  computed: {
    ...mapState('extensions', ['extensions', 'activeExtensions']),

    filteredRegisteredExtensions() {
      if (!this.searchQuery) return this.registeredExtensions;
      const query = this.searchQuery.toLowerCase();
      return this.registeredExtensions.filter(ext =>
        ext.name.toLowerCase().includes(query) ||
        ext.description.toLowerCase().includes(query) ||
        ext.id.toLowerCase().includes(query)
      );
    },

    filteredMarketplaceExtensions() {
      if (!this.searchQuery) return this.marketplaceExtensions;
      const query = this.searchQuery.toLowerCase();
      return this.marketplaceExtensions.filter(ext =>
        ext.name.toLowerCase().includes(query) ||
        ext.description.toLowerCase().includes(query)
      );
    }
  },

  created() {
    // Load extensions from registry
    this.loadExtensions();

    // Listen for extension changes
    ExtensionRegistry.onDidChangeExtensions(() => {
      this.loadExtensions();
    });

    ExtensionRegistry.onDidChangeExtensionState(() => {
      this.loadExtensions();
    });
  },

  methods: {
    ...mapActions('extensions', ['activateExtension', 'deactivateExtension', 'enableExtension', 'disableExtension']),

    loadExtensions() {
      this.registeredExtensions = ExtensionRegistry.getExtensions();
    },

    getExtensionColor(extension) {
      // Generate a consistent color based on extension ID
      const colors = [
        '#e06c75', '#98c379', '#61afef', '#c678dd',
        '#56b6c2', '#be5046', '#d19a66', '#abb2bf'
      ];
      let hash = 0;
      for (let i = 0; i < extension.id.length; i++) {
        hash = ((hash << 5) - hash) + extension.id.charCodeAt(i);
        hash = hash & hash;
      }
      return colors[Math.abs(hash) % colors.length];
    },

    getStateLabel(state) {
      const labels = {
        [ExtensionState.INACTIVE]: this.$t('extensions.inactive') || 'Inactive',
        [ExtensionState.ACTIVATING]: this.$t('extensions.activating') || 'Activating...',
        [ExtensionState.ACTIVE]: this.$t('extensions.active') || 'Active',
        [ExtensionState.DEACTIVATED]: this.$t('extensions.deactivated') || 'Deactivated',
        [ExtensionState.FAILED]: this.$t('extensions.failed') || 'Failed'
      };
      return labels[state] || state;
    },

    isInstalled(id) {
      return this.registeredExtensions.some(ext => ext.id === id);
    },

    formatDownloads(num) {
      if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
      } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
      }
      return num.toString();
    },

    async toggleInstall(ext) {
      // For marketplace extensions - in future this would install from a marketplace
      console.log('Install/Uninstall extension:', ext.id);
    },

    async activateExtension(ext) {
      try {
        await this.$store.dispatch('extensions/activateExtension', ext.id);
      } catch (error) {
        console.error('Failed to activate extension:', error);
      }
    },

    async deactivateExtension(ext) {
      try {
        await this.$store.dispatch('extensions/deactivateExtension', ext.id);
      } catch (error) {
        console.error('Failed to deactivate extension:', error);
      }
    },

    async enableExtension(ext) {
      try {
        await this.$store.dispatch('extensions/enableExtension', ext.id);
      } catch (error) {
        console.error('Failed to enable extension:', error);
      }
    },

    async disableExtension(ext) {
      try {
        await this.$store.dispatch('extensions/disableExtension', ext.id);
      } catch (error) {
        console.error('Failed to disable extension:', error);
      }
    }
  }
};
</script>

<style scoped>
.extensions-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.panel-header {
  padding: 10px 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary, #abb2bf);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  border-bottom: 1px solid var(--border-primary, #181a1f);
  flex-shrink: 0;
}

.extensions-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.search-wrapper {
  margin-bottom: 16px;
}

.search-input {
  width: 100%;
  padding: 8px 12px;
  background: var(--bg-tertiary, #1e2127);
  border: 1px solid var(--border-secondary, #3e4451);
  border-radius: 4px;
  color: var(--text-primary, #abb2bf);
  font-size: 13px;
  outline: none;
}

.search-input:focus {
  border-color: var(--accent-primary, #61afef);
}

.search-input::placeholder {
  color: var(--text-tertiary, #5c6370);
}

.section-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-tertiary, #5c6370);
  text-transform: uppercase;
  margin-bottom: 12px;
}

.installed-section,
.marketplace-section {
  margin-bottom: 24px;
}

.extensions-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.extension-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  background: var(--bg-tertiary, #1e2127);
  border-radius: 6px;
}

.extension-icon {
  width: 42px;
  height: 42px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 600;
  color: white;
  flex-shrink: 0;
}

.extension-info {
  flex: 1;
  min-width: 0;
}

.extension-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary, #abb2bf);
  margin-bottom: 4px;
}

.extension-desc {
  font-size: 11px;
  color: var(--text-tertiary, #5c6370);
  margin-bottom: 6px;
  line-height: 1.4;
}

.extension-meta {
  display: flex;
  gap: 12px;
  font-size: 10px;
  color: var(--text-tertiary, #5c6370);
}

.extension-state {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 3px;
  margin-top: 4px;
  display: inline-block;
}

.extension-state.active {
  background: rgba(152, 195, 121, 0.2);
  color: #98c379;
}

.extension-state.inactive {
  background: rgba(92, 99, 112, 0.2);
  color: #5c6370;
}

.extension-state.activating {
  background: rgba(97, 175, 239, 0.2);
  color: #61afef;
}

.extension-state.failed {
  background: rgba(224, 108, 117, 0.2);
  color: #e06c75;
}

.extension-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.action-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
}

.action-btn.activate {
  background: var(--accent-primary, #61afef);
  color: var(--bg-primary, #282c34);
}

.action-btn.activate:hover {
  background: #528bff;
}

.action-btn.disable {
  background: var(--bg-hover, #3e4451);
  color: var(--text-primary, #abb2bf);
}

.action-btn.disable:hover {
  background: var(--border-secondary, #4e5459);
}

.install-btn {
  padding: 6px 12px;
  background: var(--accent-primary, #61afef);
  color: var(--bg-primary, #282c34);
  border: none;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
  flex-shrink: 0;
}

.install-btn:hover {
  background: #528bff;
}

.install-btn.installed {
  background: var(--bg-hover, #3e4451);
  color: var(--text-primary, #abb2bf);
}
</style>
