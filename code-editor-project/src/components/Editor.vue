<template>
  <div class="monaco-editor-container" ref="editorContainer"></div>
</template>

<script>
import * as monaco from 'monaco-editor';
window.monaco = monaco;
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import { registerMonacoThemes, getMonacoThemeName } from '../themes/themeService';
import { MonacoCommandBridge } from '../services/MonacoCommandBridge';
import { MenuRegistry } from '../extensions/registries/MenuRegistry';
import { CommandRegistry } from '../extensions/registries/CommandRegistry';
import * as monacoActions from 'monaco-editor/esm/vs/platform/actions/common/actions';

// Configure Monaco Editor workers for different languages
self.MonacoEnvironment = {
  getWorker(workerId, label) {
    switch (label) {
      case 'json':
        return new jsonWorker();
      case 'html':
      case 'handlebars':
      case 'razor':
        return new htmlWorker();
      default:
        return new editorWorker();
    }
  }
};

export default {
  name: 'MonacoEditor',
  props: {
    value: {
      type: String,
      default: ''
    },
    language: {
      type: String,
      default: 'javascript'
    }
  },
  data() {
    return {
      editor: null,
      ignoreChange: false,
      themesRegistered: false,
      _monacoKeyHandler: null,
      _customActionDisposables: [],
      _menuChangeListener: null
    };
  },
  computed: {
    settings() {
      return this.$store?.state?.settings || {};
    },
    currentFilePath() {
      // Try to get from parent (App.vue)
      if (this.$parent?.activeTabPath) {
        return this.$parent.activeTabPath;
      }
      // Fallback: get from store directly
      return this.$store?.getters?.activeTabPath || '';
    }
  },
  watch: {
    value(newVal) {
      if (this.editor) {
        const currentValue = this.editor.getValue();
        // 只有内容真正改变时才更新
        if (newVal !== currentValue) {
          this.ignoreChange = true;
          this.editor.setValue(newVal);
          this.$nextTick(() => {
            this.ignoreChange = false;
          });
        }
      }
    },
    language(newLang) {
      if (this.editor) {
        monaco.editor.setModelLanguage(this.editor.getModel(), newLang);
      }
    },
    settings: {
      handler(newSettings, oldSettings) {
        if (this.editor && newSettings) {
          // Check if theme changed
          if (newSettings.theme !== oldSettings?.theme) {
            this.applyTheme(newSettings.theme);
          }
          // Apply other settings
          this.applySettings(newSettings);
        }
      },
      deep: true,
      immediate: false
    }
  },
  mounted() {
    this.initEditor();
  },
  beforeDestroy() {
    if (this._menuChangeListener) {
      this._menuChangeListener.dispose();
    }
    this._removeCustomActions();
    if (this._monacoKeyHandler) {
      this._monacoKeyHandler.dispose();
    }
    if (this.editor) {
      this.editor.dispose();
    }
  },
  methods: {
    initEditor() {
      // Register custom themes
      this.registerThemes();

      // Load saved settings
      const savedSettings = this.loadSettings();

      // Set ignoreChange to prevent initial value from triggering change event
      this.ignoreChange = true;

      // Create editor with settings
      this.editor = monaco.editor.create(this.$refs.editorContainer, {
        value: this.value,
        language: this.language,
        theme: this.getThemeName(savedSettings.theme),
        fontSize: savedSettings.fontSize,
        fontFamily: "'JetBrains Mono', Consolas, monospace",
        fontLigatures: true,
        lineHeight: 24,
        minimap: {
          enabled: savedSettings.minimap,
          side: 'right',
          showSlider: 'mouseover',
          renderCharacters: true,
          maxColumn: 80
        },
        renderWhitespace: 'selection',
        renderLineHighlight: 'all',
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        smoothScrolling: true,
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: savedSettings.tabSize,
        insertSpaces: true,
        wordWrap: savedSettings.wordWrap ? 'on' : 'off',
        folding: true,
        foldingHighlight: true,
        showFoldingControls: 'mouseover',
        bracketPairColorization: { enabled: true },
        guides: {
          bracketPairs: true,
          indentation: true
        },
        padding: { top: 12, bottom: 12 },
        suggest: {
          showKeywords: true,
          showSnippets: true,
          showClasses: true,
          showFunctions: true,
          showVariables: true,
          showConstants: true,
          showProperties: true,
          showMethods: true
        },
        quickSuggestions: {
          other: true,
          comments: false,
          strings: true
        },
        parameterHints: { enabled: true, cycle: true },
        hover: { enabled: true, delay: 300, sticky: true },
        formatOnPaste: true,
        formatOnType: true,
        autoClosingBrackets: 'always',
        autoClosingQuotes: 'always',
        autoSurround: 'languageDefined',
        links: true,
        colorDecorators: true,
        lineNumbers: savedSettings.lineNumbers ? 'on' : 'off',
        // Disable Monaco's built-in command palette features
        quickSuggestionsDelay: 10
      });

      // Reset ignoreChange after editor is created
      this.$nextTick(() => {
        this.ignoreChange = false;
      });

      // Listen for content changes
      this.editor.onDidChangeModelContent((e) => {
        // Ignore changes triggered by setValue (programmatic changes)
        if (this.ignoreChange) {
          return;
        }

        const content = this.editor.getValue();
        this.$emit('change', content);

        // Emit document-change event for extension system
        if (this.$eventBus) {
          this.$eventBus.$emit('document-change', {
            document: {
              path: this.$parent?.activeTabPath || this.$attrs?.path,
              content,
              language: this.language
            },
            changes: e.changes,
            editor: this.editor,
            model: this.editor.getModel()
          });
        }
      });

      // Listen for cursor position changes
      this.editor.onDidChangeCursorPosition((e) => {
        this.$emit('cursor-change', {
          line: e.position.lineNumber,
          column: e.position.column
        });

        // Emit selection-change event for extension system
        if (this.$eventBus) {
          this.$eventBus.$emit('editor-selection-change', {
            textEditor: this._getTextEditor(),
            selections: this._getSelections()
          });
        }
      });

      // Listen for cursor selection changes
      this.editor.onDidChangeCursorSelection((e) => {
        // Emit selection-change event for extension system
        if (this.$eventBus) {
          this.$eventBus.$emit('editor-selection-change', {
            textEditor: this._getTextEditor(),
            selections: this._getSelections()
          });
        }
      });

      // Listen for model changes (document switch)
      this.editor.onDidChangeModel((e) => {
        if (this.$eventBus) {
          this.$eventBus.$emit('editor-model-change', {
            oldModel: e.oldModel,
            newModel: e.newModel
          });
        }
      });

      // Listen for editor focus
      this.editor.onDidFocusEditorText(() => {
        if (this.$eventBus) {
          this.$eventBus.$emit('editor-focus', {
            textEditor: this._getTextEditor()
          });
        }
      });

      // Listen for editor blur
      this.editor.onDidBlurEditorText(() => {
        if (this.$eventBus) {
          this.$eventBus.$emit('editor-blur', {
            textEditor: this._getTextEditor()
          });
        }
      });

      // Bridge Monaco commands to system registry
      MonacoCommandBridge.initialize(this.editor);

      // Disable Monaco's built-in command palette from context menu
      this._disableMonacoCommandPalette();

      // Add custom context menu items from MenuRegistry
      this._setupCustomContextMenu();

      // Listen for menu changes (register once, not inside _setupCustomContextMenu)
      this._menuChangeListener = MenuRegistry.onDidChangeMenu((location) => {
        if (location === 'editor/context') {
          this._setupCustomContextMenu();
        }
      });

      // Notify that Monaco editor is ready
      if (this.$eventBus) {
        this.$eventBus.$emit('monaco-editor-ready', this.editor);
      }
    },

    /**
     * Disable Monaco's built-in command palette
     * System shortcuts are handled by KeybindingService, not here
     * @private
     */
    _disableMonacoCommandPalette() {
      if (!this.editor) return;

      // Steal F1 keybinding — prevent Monaco from showing its own Command Palette
      try {
        this.editor.addCommand(monaco.KeyCode.F1, () => {}, 'editorFocus');
      } catch (e) {
        // Ignore if monaco is not available
      }

      // Remove Command Palette from context menu via internal MenuRegistry
      this._removeFromContextMenu(['editor.action.quickCommand']);
    },

    /**
     * Remove specific actions from Monaco's EditorContext menu via internal API.
     * @param {string[]} ids - Monaco action IDs to remove from the right-click menu
     * @private
     */
    _removeFromContextMenu(ids) {
      try {
        const menus = monacoActions.MenuRegistry._menuItems;
        if (!menus) return;

        const contextMenuEntry = [...menus].find(entry => entry[0].id === 'EditorContext');
        if (!contextMenuEntry) return;

        const contextMenuLinks = contextMenuEntry[1];
        let node = contextMenuLinks._first;
        do {
          const id = node.element?.command?.id || node.element?.title;
          if (ids.includes(id)) {
            contextMenuLinks._remove(node);
          }
        } while ((node = node.next));
      } catch (e) {
        // Internal API may change between Monaco versions
        console.warn('Failed to remove context menu items:', e);
      }
    },

    /**
     * Setup custom context menu items from MenuRegistry
     * @private
     */
    _setupCustomContextMenu() {
      if (!this.editor) return;

      // Remove previously added custom actions to prevent duplicates
      this._removeCustomActions();

      // Get editor/context menu items
      const menuItems = MenuRegistry.getMenuItems('editor/context');

      // Get current file extension for 'when' condition evaluation
      const currentPath = this.currentFilePath;
      const currentExt = currentPath.split('.').pop()?.toLowerCase() || '';

      // Add each menu item as a Monaco action
      menuItems.forEach((item, index) => {
        try {
          // Check 'when' condition
          if (item.when && !this._evaluateWhenCondition(item.when, currentExt)) {
            return; // Skip this item
          }

          const label = item.label || item.command;
          const actionId = `custom.${item.command || item.id}`;
          const disposable = this.editor.addAction({
            id: actionId,
            label: label,
            keybindings: [],
            contextMenuGroupId: 'custom',
            contextMenuOrder: item.order || index,
            run: (editor) => {
              // Execute the command
              const command = CommandRegistry.getCommand(item.command);
              if (command && command.handler) {
                command.handler();
              } else {
                // Try to execute via eventBus
                if (this.$eventBus) {
                  this.$eventBus.$emit('execute-command', item.command);
                }
              }
            }
          });
          // Track disposable for cleanup
          this._customActionDisposables.push(disposable);
        } catch (e) {
          console.warn('Failed to add context menu item:', e);
        }
      });
    },

    /**
     * Remove previously added custom Monaco actions
     * @private
     */
    _removeCustomActions() {
      if (!this._customActionDisposables) {
        this._customActionDisposables = [];
      }
      for (const disposable of this._customActionDisposables) {
        try {
          disposable.dispose();
        } catch (e) {
          // Ignore
        }
      }
      this._customActionDisposables = [];
    },

    /**
     * Evaluate 'when' condition for menu items
     * @param {string} when - When condition string
     * @param {string} fileExt - Current file extension
     * @returns {boolean}
     * @private
     */
    _evaluateWhenCondition(when, fileExt) {
      if (!when) return true;

      // Simple evaluation for resourceExtname
      const extMatch = when.match(/resourceExtname\s*==\s*['"]\.?(\w+)['"]/);
      if (extMatch) {
        const requiredExt = extMatch[1].toLowerCase();
        return fileExt === requiredExt;
      }

      // Handle OR conditions
      if (when.includes('||')) {
        const conditions = when.split('||').map(c => c.trim());
        return conditions.some(condition => this._evaluateWhenCondition(condition, fileExt));
      }

      // Default: show the item
      return true;
    },

    registerThemes() {
      if (this.themesRegistered) return;
      registerMonacoThemes(monaco);
      this.themesRegistered = true;
    },

    getThemeName(themeId) {
      return getMonacoThemeName(themeId);
    },

    loadSettings() {
      const defaultSettings = {
        autoSave: false,
        fontSize: 14,
        tabSize: 2,
        wordWrap: true,
        theme: 'oneDark',
        minimap: true,
        lineNumbers: true
      };

      try {
        const saved = localStorage.getItem('editorSettings');
        if (saved) {
          return { ...defaultSettings, ...JSON.parse(saved) };
        }
      } catch (e) {
        // Ignore parse errors
      }

      return defaultSettings;
    },

    applyTheme(themeId) {
      const themeName = this.getThemeName(themeId);
      monaco.editor.setTheme(themeName);
    },

    applySettings(settings) {
      if (!this.editor || !settings) return;

      // Apply theme first
      if (settings.theme) {
        this.applyTheme(settings.theme);
      }

      // Apply font size
      if (settings.fontSize) {
        this.editor.updateOptions({ fontSize: settings.fontSize });
      }

      // Apply tab size
      if (settings.tabSize) {
        this.editor.updateOptions({ tabSize: settings.tabSize });
      }

      // Apply word wrap
      if (settings.wordWrap !== undefined) {
        this.editor.updateOptions({ wordWrap: settings.wordWrap ? 'on' : 'off' });
      }

      // Apply minimap
      if (settings.minimap !== undefined) {
        this.editor.updateOptions({
          minimap: { enabled: settings.minimap !== false }
        });
      }

      // Apply line numbers
      if (settings.lineNumbers !== undefined) {
        this.editor.updateOptions({ lineNumbers: settings.lineNumbers ? 'on' : 'off' });
      }
    },

    getEditor() {
      return this.editor;
    },

    focus() {
      if (this.editor) {
        this.editor.focus();
      }
    },

    /**
     * Get TextEditor object for extension API
     * @private
     */
    _getTextEditor() {
      return {
        document: {
          uri: { toString: () => this.$parent?.activeTabPath || '' },
          fileName: this.$parent?.activeTabPath || '',
          languageId: this.language,
          getText: () => this.editor?.getValue() || '',
          lineCount: this.editor?.getModel()?.getLineCount() || 0
        },
        selection: this._getSelections()[0] || null,
        selections: this._getSelections()
      };
    },

    /**
     * Get selections for extension API
     * @private
     */
    _getSelections() {
      if (!this.editor) return [];
      const selection = this.editor.getSelection();
      if (!selection) return [];

      return [{
        start: {
          line: selection.startLineNumber - 1,
          character: selection.startColumn - 1
        },
        end: {
          line: selection.endLineNumber - 1,
          character: selection.endColumn - 1
        },
        anchor: {
          line: selection.selectionStartLineNumber - 1,
          character: selection.selectionStartColumn - 1
        },
        active: {
          line: selection.positionLineNumber - 1,
          character: selection.positionColumn - 1
        }
      }];
    }
  }
};
</script>

<style scoped>
.monaco-editor-container {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>