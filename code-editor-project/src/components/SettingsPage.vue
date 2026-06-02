<template>
  <div class="settings-page">
    <div class="settings-header">
      <h1>{{ $t('settings.settings') }}</h1>
    </div>

    <div class="settings-content">
      <!-- Editor Settings -->
      <section class="settings-section">
        <div class="section-header">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
          <h2>{{ $t('settings.editor') }}</h2>
        </div>

        <div class="settings-card">
          <div class="setting-item">
            <div class="setting-label">
              <span class="label-text">{{ $t('settings.fontSize') }}</span>
              <span class="label-desc">{{ $t('settings.editorFontSize') }}</span>
            </div>
            <div class="setting-control">
              <input
                type="number"
                v-model.number="localSettings.fontSize"
                min="10"
                max="24"
                @change="saveSettings"
                class="number-input"
              />
              <span class="input-suffix">{{ $t('settings.pixels') }}</span>
            </div>
          </div>

          <div class="setting-item">
            <div class="setting-label">
              <span class="label-text">{{ $t('settings.tabSize') }}</span>
              <span class="label-desc">{{ $t('settings.numberOfSpaces') }}</span>
            </div>
            <div class="setting-control">
              <select v-model.number="localSettings.tabSize" @change="saveSettings" class="select-input">
                <option :value="2">2</option>
                <option :value="4">4</option>
                <option :value="8">8</option>
              </select>
              <span class="input-suffix">{{ $t('settings.spaces') }}</span>
            </div>
          </div>

          <div class="setting-item">
            <div class="setting-label">
              <span class="label-text">{{ $t('settings.wordWrap') }}</span>
              <span class="label-desc">{{ $t('settings.wrapLinesAtViewport') }}</span>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" v-model="localSettings.wordWrap" @change="saveSettings" />
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div class="setting-item">
            <div class="setting-label">
              <span class="label-text">{{ $t('settings.autoSave') }}</span>
              <span class="label-desc">{{ $t('settings.automaticallySave') }}</span>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" v-model="localSettings.autoSave" @change="saveSettings" />
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>
      </section>

      <!-- Appearance Settings -->
      <section class="settings-section">
        <div class="section-header">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/>
            <line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/>
            <line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
          </svg>
          <h2>{{ $t('settings.appearance') }}</h2>
        </div>

        <div class="settings-card">
          <div class="setting-item">
            <div class="setting-label">
              <span class="label-text">{{ $t('settings.theme') }}</span>
              <span class="label-desc">{{ $t('settings.colorTheme') }}</span>
            </div>
            <div class="setting-control">
              <select v-model="localSettings.theme" @change="saveSettings" class="select-input theme-select">
                <option v-for="theme in themes" :key="theme.id" :value="theme.id">{{ theme.label }}</option>
              </select>
            </div>
          </div>

          <div class="setting-item">
            <div class="setting-label">
              <span class="label-text">{{ $t('settings.minimap') }}</span>
              <span class="label-desc">{{ $t('settings.showMinimap') }}</span>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" v-model="localSettings.minimap" @change="saveSettings" />
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div class="setting-item">
            <div class="setting-label">
              <span class="label-text">{{ $t('settings.lineNumbers') }}</span>
              <span class="label-desc">{{ $t('settings.showLineNumbers') }}</span>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" v-model="localSettings.lineNumbers" @change="saveSettings" />
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>
      </section>

      <!-- Language Settings -->
      <section class="settings-section">
        <div class="section-header">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="2" y1="12" x2="22" y2="12"/>
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
          </svg>
          <h2>{{ $t('settings.language') }}</h2>
        </div>

        <div class="settings-card">
          <div class="setting-item">
            <div class="setting-label">
              <span class="label-text">{{ $t('settings.displayLanguage') }}</span>
              <span class="label-desc">{{ $t('settings.language') }}</span>
            </div>
            <div class="setting-control">
              <select v-model="currentLanguage" @change="changeLanguage" class="select-input">
                <option value="en">English</option>
                <option value="zh">中文</option>
              </select>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import { mapGetters } from 'vuex';
import i18n from '../locales';
import { getBuiltinThemes } from '../themes/themeService';

export default {
  name: 'SettingsPage',
  data() {
    return {
      localSettings: {
        autoSave: false,
        fontSize: 14,
        tabSize: 2,
        wordWrap: true,
        theme: 'oneDark',
        minimap: true,
        lineNumbers: true
      },
      currentLanguage: 'en',
      themes: getBuiltinThemes()
    };
  },
  computed: {
    ...mapGetters(['settings'])
  },
  created() {
    // Load settings from store
    if (this.settings) {
      this.localSettings = { ...this.localSettings, ...this.settings };
    }
    // Load from localStorage
    const saved = localStorage.getItem('editorSettings');
    if (saved) {
      try {
        this.localSettings = { ...this.localSettings, ...JSON.parse(saved) };
      } catch (e) {
        // Ignore parse errors
      }
    }
    // Load current language
    this.currentLanguage = i18n.locale;
  },
  methods: {
    saveSettings() {
      // 使用 Vuex action 保存（会同步到后端和 localStorage）
      this.$store.dispatch('saveSettingsAction', this.localSettings);

      // Notify configuration service of changes
      if (this.$extension && this.$extension.workspace) {
        // The configuration service will emit change events
        const { configurationService } = require('../extensions/api/ConfigurationAPI');
        if (configurationService) {
          configurationService.setAllSettings(this.localSettings);
        }
      }

      // Also emit via event bus for immediate notification
      if (this.$eventBus) {
        this.$eventBus.$emit('settings-change', this.localSettings);
      }
    },
    changeLanguage() {
      i18n.locale = this.currentLanguage;
      // Force re-render to update all translations
      this.$forceUpdate();
    }
  }
};
</script>

<style scoped>
.settings-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
}

.settings-header {
  padding: 16px 24px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
  flex-shrink: 0;
}

.settings-header h1 {
  font-size: 18px;
  font-weight: 500;
  color: var(--text-primary);
  margin: 0;
}

.settings-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.settings-section {
  margin-bottom: 24px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding-left: 4px;
}

.section-header svg {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.section-header h2 {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.settings-card {
  background: var(--bg-secondary);
  border-radius: 8px;
  border: 1px solid var(--border-primary);
  overflow: hidden;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-primary);
  transition: background 0.15s ease;
}

.setting-item:last-child {
  border-bottom: none;
}

.setting-item:hover {
  background: var(--bg-tertiary);
}

.setting-label {
  flex: 1;
  min-width: 0;
}

.label-text {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 2px;
}

.label-desc {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
  line-height: 1.4;
}

.setting-control {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin-left: 16px;
}

/* Number Input */
.number-input {
  width: 56px;
  padding: 6px 10px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 13px;
  text-align: center;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.number-input:focus {
  border-color: var(--accent-primary);
  box-shadow: 0 0 0 2px rgba(97, 175, 239, 0.15);
}

.input-suffix {
  font-size: 11px;
  color: var(--text-secondary);
}

/* Select Input */
.select-input {
  padding: 6px 28px 6px 10px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
  cursor: pointer;
  min-width: 100px;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23808080' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 8px center;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.select-input:focus {
  border-color: var(--accent-primary);
  box-shadow: 0 0 0 2px rgba(97, 175, 239, 0.15);
}

.select-input option {
  background: var(--bg-secondary);
  color: var(--text-primary);
}

.theme-select {
  min-width: 120px;
}

/* Toggle Switch */
.toggle-switch {
  position: relative;
  display: inline-block;
  width: 36px;
  height: 20px;
  flex-shrink: 0;
  cursor: pointer;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-slider {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  transition: all 0.2s ease;
  border-radius: 10px;
}

.toggle-slider:before {
  position: absolute;
  content: "";
  height: 14px;
  width: 14px;
  left: 2px;
  bottom: 2px;
  background-color: var(--text-secondary);
  transition: all 0.2s ease;
  border-radius: 50%;
}

.toggle-switch input:checked + .toggle-slider {
  background-color: var(--accent-primary);
  border-color: var(--accent-primary);
}

.toggle-switch input:checked + .toggle-slider:before {
  transform: translateX(16px);
  background-color: #fff;
}
</style>
