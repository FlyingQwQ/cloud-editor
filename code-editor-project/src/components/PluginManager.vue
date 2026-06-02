<template>
  <div class="plugin-manager">
    <div class="plugin-header">
      <h2>{{ $t('extensions.extensions') }}</h2>
      <div class="plugin-actions">
        <button class="action-btn" @click="refreshAll" :title="$t('common.refresh')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M23 4v6h-6M1 20v-6h6"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
        </button>
      </div>
    </div>

    <div class="plugin-search">
      <input
        type="text"
        v-model="searchQuery"
        :placeholder="$t('extensions.search')"
        class="search-input"
      />
    </div>

    <div class="plugin-list">
      <div v-if="filteredExtensions.length === 0" class="plugin-empty">
        <p>{{ $t('extensions.noExtensions') }}</p>
      </div>

      <div
        v-for="ext in filteredExtensions"
        :key="ext.id"
        class="plugin-item"
        :class="{ disabled: !ext.enabled, active: ext.state === 'active' }"
        @click="selectExtension(ext)"
      >
        <div class="plugin-icon" :class="{ 'plugin-icon-external': isPlugin(ext.id) }">
          <svg v-if="isPlugin(ext.id)" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
            <polyline points="7.5 4.21 12 6.81 16.5 4.21"/>
            <polyline points="7.5 19.79 7.5 14.6 3 12"/>
            <polyline points="21 12 16.5 14.6 16.5 19.79"/>
            <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
            <line x1="12" y1="22.08" x2="12" y2="12"/>
          </svg>
          <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <path d="M9 9h6M9 12h6M9 15h4"/>
          </svg>
        </div>

        <div class="plugin-info">
          <div class="plugin-name">{{ ext.name }}</div>
          <div class="plugin-desc" v-if="ext.description">{{ ext.description }}</div>
        </div>

        <div class="plugin-controls" @click.stop>
          <label class="toggle-switch">
            <input
              type="checkbox"
              :checked="ext.enabled && ext.state === 'active'"
              @change="toggleExtension(ext)"
            />
            <span class="toggle-slider"></span>
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'PluginManager',
  data() {
    return {
      searchQuery: ''
    };
  },
  computed: {
    extensions() {
      if (this.$store && this.$store.state.extensions) {
        return this.$store.state.extensions.extensions || [];
      }
      return [];
    },

    filteredExtensions() {
      if (!this.searchQuery) {
        return this.extensions;
      }
      const query = this.searchQuery.toLowerCase();
      return this.extensions.filter(ext =>
        ext.name.toLowerCase().includes(query) ||
        (ext.description && ext.description.toLowerCase().includes(query))
      );
    }
  },
  methods: {
    isPlugin(id) {
      return id && id.startsWith('plugin.');
    },

    selectExtension(ext) {
      this.$store.dispatch('openSpecialTab', {
        id: `extension-${ext.id}`,
        title: ext.name,
        component: 'ExtensionDetail',
        extensionId: ext.id
      });
    },

    async toggleExtension(ext) {
      if (this.$store) {
        if (ext.enabled && ext.state === 'active') {
          await this.$store.dispatch('extensions/disableExtension', ext.id);
        } else {
          await this.$store.dispatch('extensions/enableExtension', ext.id);
        }
      } else {
        const { ExtensionRegistry } = await import('../extensions/core/ExtensionRegistry');
        const { ExtensionHost } = await import('../extensions/core/ExtensionHost');

        if (ext.enabled) {
          await ExtensionHost.deactivateExtension(ext.id);
          ExtensionRegistry.disableExtension(ext.id);
        } else {
          ExtensionRegistry.enableExtension(ext.id);
          await ExtensionHost.activateExtension(ext.id);
        }
      }
    },

    refreshAll() {
      this.$forceUpdate();
    }
  }
};
</script>

<style scoped>
.plugin-manager {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-secondary);
}

.plugin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-primary);
}

.plugin-header h2 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.plugin-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.action-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.plugin-search {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-primary);
}

.search-input {
  width: 100%;
  padding: 8px 12px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s ease;
}

.search-input:focus {
  border-color: var(--accent-primary);
}

.search-input::placeholder {
  color: var(--text-secondary);
}

.plugin-list {
  flex: 1;
  overflow-y: auto;
}

.plugin-empty {
  padding: 40px 20px;
  text-align: center;
}

.plugin-empty p {
  color: var(--text-secondary);
  font-size: 13px;
  margin: 0;
}

.plugin-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-primary);
  transition: background 0.15s ease;
  cursor: pointer;
}

.plugin-item:hover {
  background: var(--bg-hover);
}

.plugin-item.disabled {
  opacity: 0.6;
}

.plugin-icon {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  background: var(--bg-primary);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent-primary);
}

.plugin-icon-external {
  color: #e5c07b;
}

.plugin-info {
  flex: 1;
  min-width: 0;
}

.plugin-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 2px;
}

.plugin-desc {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.plugin-controls {
  flex-shrink: 0;
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 36px;
  height: 18px;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--border-secondary);
  transition: 0.2s;
  border-radius: 9px;
}

.toggle-slider:before {
  position: absolute;
  content: "";
  height: 14px;
  width: 14px;
  left: 2px;
  bottom: 2px;
  background-color: var(--text-primary);
  transition: 0.2s;
  border-radius: 50%;
}

.toggle-switch input:checked + .toggle-slider {
  background-color: var(--accent-primary);
}

.toggle-switch input:checked + .toggle-slider:before {
  transform: translateX(18px);
}
</style>