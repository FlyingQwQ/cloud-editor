/**
 * Theme API - Manages editor themes
 * Extensions can register custom color themes
 */

import { Disposable, DisposableStore } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';
import { getBuiltinThemes, getMonacoThemeName } from '../../themes/themeService';

/**
 * ColorTheme type
 */
export const ColorThemeType = {
  Light: 'light',
  Dark: 'dark',
  HighContrast: 'hc'
};

/**
 * ColorTheme class
 */
export class ColorTheme {
  constructor(options) {
    this._id = options.id || `theme-${Date.now()}`;
    this._label = options.label || options.id;
    this._type = options.type || ColorThemeType.Dark;
    this._colors = options.colors || {};
    this._tokenColors = options.tokenColors || [];
    this._semanticTokenColors = options.semanticTokenColors || {};
    this._uiTheme = options.uiTheme || null;
    this._extensionId = options.extensionId || null;
  }

  /**
   * Theme ID
   */
  get id() {
    return this._id;
  }

  /**
   * Theme display name
   */
  get label() {
    return this._label;
  }

  /**
   * Theme type (light, dark, high contrast)
   */
  get type() {
    return this._type;
  }

  /**
   * Color definitions
   */
  get colors() {
    return this._colors;
  }

  /**
   * Token colors (syntax highlighting)
   */
  get tokenColors() {
    return this._tokenColors;
  }

  /**
   * Semantic token colors
   */
  get semanticTokenColors() {
    return this._semanticTokenColors;
  }

  /**
   * Extension that registered this theme
   */
  get extensionId() {
    return this._extensionId;
  }

  /**
   * Convert to Monaco theme
   */
  toMonacoTheme() {
    const base = this._type === ColorThemeType.Light ? 'vs' :
                 this._type === ColorThemeType.HighContrast ? 'hc-black' : 'vs-dark';

    const rules = this._tokenColors.map(token => ({
      token: Array.isArray(token.scope) ? token.scope.join(',') : token.scope,
      foreground: token.settings?.foreground,
      background: token.settings?.background,
      fontStyle: this._getFontStyle(token.settings)
    }));

    const colors = {};
    for (const [key, value] of Object.entries(this._colors)) {
      // Convert VSCode color names to Monaco color names
      const monacoKey = this._convertColorName(key);
      if (monacoKey) {
        colors[monacoKey] = value;
      }
    }

    return {
      base,
      inherit: true,
      rules,
      colors
    };
  }

  /**
   * Get font style string
   * @private
   */
  _getFontStyle(settings) {
    const styles = [];
    if (settings?.fontStyle) {
      const fontStyle = settings.fontStyle.toLowerCase();
      if (fontStyle.includes('bold')) styles.push('bold');
      if (fontStyle.includes('italic')) styles.push('italic');
      if (fontStyle.includes('underline')) styles.push('underline');
      if (fontStyle.includes('strikethrough')) styles.push('strikethrough');
    }
    return styles.join(' ') || undefined;
  }

  /**
   * Convert VSCode color name to Monaco color name
   * @private
   */
  _convertColorName(vscodeName) {
    const colorMap = {
      'editor.background': 'editor.background',
      'editor.foreground': 'editor.foreground',
      'editorLineNumber.foreground': 'editorLineNumber.foreground',
      'editorLineNumber.activeForeground': 'editorLineNumber.activeForeground',
      'editor.selectionBackground': 'editor.selectionBackground',
      'editor.inactiveSelectionBackground': 'editor.inactiveSelectionBackground',
      'editor.selectionHighlightBackground': 'editor.selectionHighlightBackground',
      'editorCursor.foreground': 'editorCursor.foreground',
      'editorWhitespace.foreground': 'editorWhitespace.foreground',
      'editorIndentGuide.background': 'editorIndentGuide.background',
      'editorIndentGuide.activeBackground': 'editorIndentGuide.activeBackground',
      'editor.lineHighlightBackground': 'editor.lineHighlightBackground',
      'editor.findMatchBackground': 'editor.findMatchBackground',
      'editor.findMatchHighlightBackground': 'editor.findMatchHighlightBackground',
      'editorBracketMatch.background': 'editorBracketMatch.background',
      'editorBracketMatch.border': 'editorBracketMatch.border',
      'editorOverviewRuler.border': 'editorOverviewRuler.border',
      'editorGutter.background': 'editorGutter.background',
      'editorWidget.background': 'editorWidget.background',
      'editorWidget.foreground': 'editorWidget.foreground',
      'editorWidget.border': 'editorWidget.border',
      'editorSuggestWidget.background': 'editorSuggestWidget.background',
      'editorSuggestWidget.border': 'editorSuggestWidget.border',
      'editorSuggestWidget.foreground': 'editorSuggestWidget.foreground',
      'editorSuggestWidget.highlightForeground': 'editorSuggestWidget.highlightForeground',
      'editorSuggestWidget.selectedBackground': 'editorSuggestWidget.selectedBackground',
      'minimap.background': 'minimap.background',
      'minimap.selectionHighlight': 'minimap.selectionHighlight',
      'scrollbar.shadow': 'scrollbar.shadow',
      'scrollbarSlider.activeBackground': 'scrollbarSlider.activeBackground',
      'scrollbarSlider.background': 'scrollbarSlider.background',
      'scrollbarSlider.hoverBackground': 'scrollbarSlider.hoverBackground'
    };

    return colorMap[vscodeName] || null;
  }

  /**
   * Convert to JSON
   */
  toJSON() {
    return {
      id: this._id,
      label: this._label,
      type: this._type,
      extensionId: this._extensionId
    };
  }
}

/**
 * ThemeRegistry - Manages all themes
 */
class ThemeRegistryClass {
  constructor() {
    this._themes = new Map();
    this._activeThemeId = null;
    this._monaco = null;
    this._onDidChangeActiveTheme = new EventEmitter();
    this._onDidRegisterTheme = new EventEmitter();
    this._builtinRegistered = false;
    this._store = null;

    // Register built-in themes immediately (don't wait for Monaco)
    this._registerBuiltinThemes();

    // Initialize active theme from localStorage
    this._initializeActiveTheme();
  }

  /**
   * Set Vuex store reference for syncing theme settings
   * @param {object} store - Vuex store instance
   */
  setStore(store) {
    this._store = store;

    // Sync active theme with store if store has a theme setting
    if (store && store.state?.settings?.theme) {
      const storeTheme = store.state.settings.theme;
      if (storeTheme && this._themes.has(storeTheme) && this._activeThemeId !== storeTheme) {
        this._activeThemeId = storeTheme;
      }
    }
  }

  /**
   * Initialize active theme from localStorage
   * @private
   */
  _initializeActiveTheme() {
    // Try to get saved theme from localStorage
    const savedTheme = localStorage.getItem('activeTheme');
    if (savedTheme && this._themes.has(savedTheme)) {
      this._activeThemeId = savedTheme;
    } else {
      // Default to 'oneDark' if available, otherwise first registered theme
      if (this._themes.has('oneDark')) {
        this._activeThemeId = 'oneDark';
      } else if (this._themes.size > 0) {
        this._activeThemeId = this._themes.keys().next().value;
      }
    }
  }

  /**
   * Initialize with Monaco (for Monaco-specific theme operations)
   */
  initialize(monaco) {
    this._monaco = monaco;

    // Re-register themes with Monaco now that it's available
    for (const theme of this._themes.values()) {
      try {
        const monacoTheme = theme.toMonacoTheme();
        this._monaco.editor.defineTheme(theme.id, monacoTheme);
      } catch (e) {
        console.error(`Error registering theme ${theme.id} with Monaco:`, e);
      }
    }
  }

  /**
   * Register built-in themes
   * @private
   */
  _registerBuiltinThemes() {
    if (this._builtinRegistered) return;
    this._builtinRegistered = true;

    for (const theme of getBuiltinThemes()) {
      this.registerColorTheme({
        id: theme.id,
        label: theme.label,
        type: theme.type === 'highContrast' ? ColorThemeType.HighContrast :
              theme.type === 'light' ? ColorThemeType.Light : ColorThemeType.Dark,
        colors: theme.colors,
        tokenColors: theme.definition?.rules || [],
        uiTheme: theme.definition?.base || null
      });
    }
  }

  /**
   * Register a color theme
   * @param {object} options - Theme options
   * @returns {Disposable}
   */
  registerColorTheme(options) {
    const theme = new ColorTheme(options);

    if (this._themes.has(theme.id)) {
      console.warn(`Theme ${theme.id} already registered, replacing`);
    }

    this._themes.set(theme.id, theme);

    // Register with Monaco
    if (this._monaco) {
      try {
        const monacoTheme = theme.toMonacoTheme();
        this._monaco.editor.defineTheme(theme.id, monacoTheme);
      } catch (e) {
        console.error(`Error registering theme ${theme.id} with Monaco:`, e);
      }
    }

    this._fireDidRegisterTheme(theme);

    return new Disposable(() => {
      this._themes.delete(theme.id);
    });
  }

  /**
   * Get theme by ID
   * @param {string} id
   * @returns {ColorTheme|undefined}
   */
  getTheme(id) {
    return this._themes.get(id);
  }

  /**
   * Get all themes
   * @returns {ColorTheme[]}
   */
  getThemes() {
    return Array.from(this._themes.values());
  }

  /**
   * Get themes by type
   * @param {string} type
   * @returns {ColorTheme[]}
   */
  getThemesByType(type) {
    return this.getThemes().filter(theme => theme.type === type);
  }

  /**
   * Get active theme
   * @returns {ColorTheme|null}
   */
  getActiveTheme() {
    return this._activeThemeId ? this._themes.get(this._activeThemeId) : null;
  }

  /**
   * Set active theme
   * @param {string} id - Theme ID
   */
  setActiveTheme(id) {
    if (!this._themes.has(id)) {
      console.warn(`Theme ${id} not found`);
      return false;
    }

    const oldThemeId = this._activeThemeId;
    this._activeThemeId = id;

    // Apply to Monaco
    if (this._monaco) {
      try {
        this._monaco.editor.setTheme(id);
      } catch (e) {
        console.error(`Error applying theme ${id}:`, e);
        return false;
      }
    }

    // Save preference to localStorage
    localStorage.setItem('activeTheme', id);

    // Sync to store settings
    if (this._store) {
      this._store.dispatch('saveSettingsAction', { theme: id }).catch(err => {
        console.warn('Failed to sync theme to store:', err);
      });
    }

    this._fireDidChangeActiveTheme(this._themes.get(id), oldThemeId ? this._themes.get(oldThemeId) : null);

    return true;
  }

  /**
   * Get active theme ID
   */
  get activeThemeId() {
    return this._activeThemeId;
  }

  /**
   * Event: Active theme changed
   */
  get onDidChangeActiveTheme() {
    return this._onDidChangeActiveTheme.event;
  }

  /**
   * Event: Theme registered
   */
  get onDidRegisterTheme() {
    return this._onDidRegisterTheme.event;
  }

  /**
   * Fire active theme change event
   * @private
   */
  _fireDidChangeActiveTheme(newTheme, oldTheme) {
    this._onDidChangeActiveTheme.fire({ newTheme, oldTheme });
  }

  /**
   * Fire theme register event
   * @private
   */
  _fireDidRegisterTheme(theme) {
    this._onDidRegisterTheme.fire(theme);
  }

  /**
   * Clear all themes
   */
  clear() {
    this._themes.clear();
  }

  /**
   * Dispose
   */
  dispose() {
    this.clear();
    this._onDidChangeActiveTheme.dispose();
    this._onDidRegisterTheme.dispose();
  }
}

// Export singleton instance
export const ThemeRegistry = new ThemeRegistryClass();

export default ThemeRegistry;
