<template>
  <div class="theme-picker-overlay" v-if="visible" @click.self="close">
    <div class="theme-picker">
      <div class="picker-header">
        <h3>{{ $t('themePicker.title') }}</h3>
        <button class="close-btn" @click="close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>

      <div class="picker-search">
        <input
          type="text"
          v-model="searchQuery"
          :placeholder="$t('settings.searchSettings')"
          class="search-input"
        />
      </div>

      <div class="picker-content">
        <!-- Light Themes -->
        <div class="theme-group" v-if="lightThemes.length > 0">
          <div class="group-header">{{ $t('themePicker.lightThemes') }}</div>
          <div class="theme-list">
            <div
              v-for="theme in lightThemes"
              :key="theme.id"
              class="theme-item"
              :class="{ active: currentTheme === theme.id }"
              @click="selectTheme(theme.id)"
            >
              <div class="theme-preview" :style="getPreviewStyle(theme)">
                <div class="preview-line" v-for="i in 4" :key="i"></div>
              </div>
              <div class="theme-info">
                <span class="theme-name">{{ theme.label }}</span>
                <span class="theme-type">Light</span>
              </div>
              <div class="theme-check" v-if="currentTheme === theme.id">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Dark Themes -->
        <div class="theme-group" v-if="darkThemes.length > 0">
          <div class="group-header">{{ $t('themePicker.darkThemes') }}</div>
          <div class="theme-list">
            <div
              v-for="theme in darkThemes"
              :key="theme.id"
              class="theme-item"
              :class="{ active: currentTheme === theme.id }"
              @click="selectTheme(theme.id)"
            >
              <div class="theme-preview" :style="getPreviewStyle(theme)">
                <div class="preview-line" v-for="i in 4" :key="i"></div>
              </div>
              <div class="theme-info">
                <span class="theme-name">{{ theme.label }}</span>
                <span class="theme-type">Dark</span>
              </div>
              <div class="theme-check" v-if="currentTheme === theme.id">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- High Contrast Themes -->
        <div class="theme-group" v-if="highContrastThemes.length > 0">
          <div class="group-header">{{ $t('themePicker.highContrastThemes') }}</div>
          <div class="theme-list">
            <div
              v-for="theme in highContrastThemes"
              :key="theme.id"
              class="theme-item"
              :class="{ active: currentTheme === theme.id }"
              @click="selectTheme(theme.id)"
            >
              <div class="theme-preview" :style="getPreviewStyle(theme)">
                <div class="preview-line" v-for="i in 4" :key="i"></div>
              </div>
              <div class="theme-info">
                <span class="theme-name">{{ theme.label }}</span>
                <span class="theme-type">High Contrast</span>
              </div>
              <div class="theme-check" v-if="currentTheme === theme.id">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="picker-footer">
        <button class="btn-link" @click="installTheme">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          {{ $t('themePicker.installTheme') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { getBuiltinThemes, getMonacoThemeName } from '../themes/themeService';
import { ThemeRegistry } from '../extensions/api/ThemeAPI';

export default {
  name: 'ThemePicker',

  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },

  data() {
    return {
      searchQuery: '',
      currentTheme: 'oneDark',
      builtinThemes: getBuiltinThemes()
    };
  },

  computed: {
    allThemes() {
      // Get extension themes from ThemeRegistry
      const extensionThemes = ThemeRegistry.getThemes()
        .filter(t => !this.builtinThemes.find(bt => bt.id === t.id))
        .map(theme => ({
          id: theme.id,
          label: theme.label,
          type: theme.type === 'hc' ? 'highContrast' : theme.type,
          colors: theme.colors
        }));

      return [...this.builtinThemes, ...extensionThemes];
    },

    filteredThemes() {
      const query = this.searchQuery.toLowerCase().trim();
      if (!query) return this.allThemes;

      return this.allThemes.filter(theme =>
        theme.label.toLowerCase().includes(query) ||
        theme.id.toLowerCase().includes(query)
      );
    },

    lightThemes() {
      return this.filteredThemes.filter(t => t.type === 'light');
    },

    darkThemes() {
      return this.filteredThemes.filter(t => t.type === 'dark');
    },

    highContrastThemes() {
      return this.filteredThemes.filter(t => t.type === 'highContrast');
    }
  },

  created() {
    // Load current theme from settings
    const saved = localStorage.getItem('editorSettings');
    if (saved) {
      try {
        const settings = JSON.parse(saved);
        this.currentTheme = settings.theme || 'oneDark';
      } catch (e) {
        // Ignore
      }
    }
  },

  watch: {
    visible(newVal) {
      if (newVal) {
        this.searchQuery = '';
      }
    }
  },

  methods: {
    close() {
      this.$emit('close');
    },

    selectTheme(themeId) {
      this.currentTheme = themeId;

      // Save to settings
      const saved = localStorage.getItem('editorSettings');
      let settings = {};
      if (saved) {
        try {
          settings = JSON.parse(saved);
        } catch (e) {
          // Ignore
        }
      }
      settings.theme = themeId;
      localStorage.setItem('editorSettings', JSON.stringify(settings));

      // Update Vuex store
      if (this.$store) {
        this.$store.commit('UPDATE_SETTINGS', settings);
      }

      // Apply Monaco theme directly
      const monacoThemeName = getMonacoThemeName(themeId);
      if (window.monaco) {
        window.monaco.editor.setTheme(monacoThemeName);
      }

      // Emit event for Monaco editor theme change
      if (this.$eventBus) {
        this.$eventBus.$emit('theme-change', themeId);
      }

      // Apply theme via ThemeRegistry
      ThemeRegistry.setActiveTheme(themeId);
    },

    getPreviewStyle(theme) {
      return {
        backgroundColor: theme.colors?.background || '#1e1e1e',
        borderColor: theme.colors?.primary || '#61afef'
      };
    },

    installTheme() {
      // This would open a file picker or marketplace to install themes
      console.log('Install theme - not implemented');
    }
  }
};
</script>

<style scoped>
.theme-picker-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.theme-picker {
  background: var(--bg-secondary);
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  width: 100%;
  max-width: 480px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.picker-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-primary);
}

.picker-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: var(--text-primary);
}

.close-btn {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
}

.close-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.picker-search {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-primary);
}

.search-input {
  width: 100%;
  padding: 8px 12px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
}

.search-input:focus {
  border-color: var(--accent-primary);
}

.picker-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.theme-group {
  margin-bottom: 16px;
}

.group-header {
  padding: 8px 20px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.theme-list {
  padding: 0 12px;
}

.theme-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.theme-item:hover {
  background: var(--bg-hover);
}

.theme-item.active {
  background: rgba(97, 175, 239, 0.15);
}

.theme-preview {
  width: 48px;
  height: 36px;
  border-radius: 4px;
  border: 2px solid;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  padding: 4px 6px;
  flex-shrink: 0;
}

.preview-line {
  height: 3px;
  background: currentColor;
  opacity: 0.5;
  border-radius: 1px;
}

.preview-line:nth-child(1) { width: 80%; }
.preview-line:nth-child(2) { width: 60%; }
.preview-line:nth-child(3) { width: 70%; }
.preview-line:nth-child(4) { width: 50%; }

.theme-info {
  flex: 1;
  min-width: 0;
}

.theme-name {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.theme-type {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.theme-check {
  color: var(--accent-primary);
  flex-shrink: 0;
}

.picker-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--border-primary);
}

.btn-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: none;
  color: var(--accent-primary);
  font-size: 13px;
  cursor: pointer;
  padding: 4px;
}

.btn-link:hover {
  text-decoration: underline;
}
</style>