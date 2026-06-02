/**
 * MonacoCommandBridge - Bridges Monaco editor commands to system CommandRegistry
 * Exposes Monaco's built-in actions in the unified Command Palette
 *
 * Architecture:
 * 1. Monaco actions are exposed as 'monaco.xxx' commands
 * 2. Workbench commands (workbench.action.xxx) are aliases that call Monaco actions
 * 3. Keybindings trigger workbench commands which bridge to Monaco
 */

import { CommandRegistry } from '../extensions/registries/CommandRegistry';
import { KeybindingRegistry, KeybindingWeight } from '../extensions/registries/KeybindingRegistry';

class MonacoCommandBridgeClass {
  constructor() {
    this._editor = null;
    this._registeredCommands = new Map();
    this._initialized = false;

    // Workbench command to Monaco action mapping
    // These are the standard VS Code-style command IDs
    this._workbenchToMonaco = {
      // Edit commands
      'workbench.action.toggleComment': 'editor.action.commentLine',
      'workbench.action.blockComment': 'editor.action.blockComment',
      'workbench.action.formatDocument': 'editor.action.formatDocument',
      'workbench.action.formatSelection': 'editor.action.formatSelection',
      'workbench.action.indentLines': 'editor.action.indentLines',
      'workbench.action.outdentLines': 'editor.action.outdentLines',

      // Line operations
      'workbench.action.deleteLines': 'editor.action.deleteLines',
      'workbench.action.copyLinesDownAction': 'editor.action.copyLinesDownAction',
      'workbench.action.copyLinesUpAction': 'editor.action.copyLinesUpAction',
      'workbench.action.moveLinesDownAction': 'editor.action.moveLinesDownAction',
      'workbench.action.moveLinesUpAction': 'editor.action.moveLinesUpAction',

      // Cursor/Selection
      'workbench.action.addCursorAbove': 'editor.action.insertCursorAbove',
      'workbench.action.addCursorBelow': 'editor.action.insertCursorBelow',
      'workbench.action.addCursorsToLineEnds': 'editor.action.addCursorsToLineEnds',
      'workbench.action.selectHighlights': 'editor.action.selectHighlights',
      'workbench.action.changeAll': 'editor.action.changeAll',

      // Find
      'workbench.action.find': 'actions.find',
      'workbench.action.replace': 'editor.action.startFindReplaceAction',
      'workbench.action.findNext': 'editor.action.nextMatchFindAction',
      'workbench.action.findPrevious': 'editor.action.previousMatchFindAction',

      // Navigation
      'workbench.action.goToDefinition': 'editor.action.revealDefinition',
      'workbench.action.goToTypeDefinition': 'editor.action.revealTypeDefinition',
      'workbench.action.goToReferences': 'editor.action.references',
      'workbench.action.showHover': 'editor.action.showHover',

      // Folding
      'workbench.action.fold': 'editor.fold',
      'workbench.action.unfold': 'editor.unfold',
      'workbench.action.foldAll': 'editor.foldAll',
      'workbench.action.unfoldAll': 'editor.unfoldAll',

      // Transform
      'workbench.action.transformToUppercase': 'editor.action.transformToUppercase',
      'workbench.action.transformToLowercase': 'editor.action.transformToLowercase',
      'workbench.action.transformToTitlecase': 'editor.action.transformToTitlecase',

      // Other
      'workbench.action.sortLinesAscending': 'editor.action.sortLinesAscending',
      'workbench.action.sortLinesDescending': 'editor.action.sortLinesDescending',
      'workbench.action.trimTrailingWhitespace': 'editor.action.trimTrailingWhitespace',
    };

    // Whitelist of Monaco action prefixes to expose
    this._exposedPrefixes = [
      'editor.action.format',
      'editor.action.goto',
      'editor.action.cursor',
      'editor.action.selection',
      'editor.action.comment',
      'editor.action.indent',
      'editor.action.transform',
      'editor.action.move',
      'editor.action.delete',
      'editor.action.clipboard',
      'editor.action.smartSelect',
      'editor.action.word',
      'editor.action.line',
      'editor.action.block',
      'editor.action.fold',
      'editor.action.unfold',
      'actions.'
    ];

    // Blacklist of Monaco actions to skip
    this._blacklistedActions = new Set([
      'editor.action.quickCommand', // We have our own command palette
      'editor.action.quickOutline',
      'editor.action.gotoSymbol',
      'editor.action.showReferences',
      'editor.action.rename',
      'editor.action.preview',
      'editor.action.openLink',
      'editor.action.selectEditor',
      'editor.action.selectPageUp',
      'editor.action.selectPageDown',
    ]);

    // Category mapping based on action ID prefix
    this._categoryMap = {
      'editor.action.format': 'Format',
      'editor.action.goto': 'Navigation',
      'editor.action.cursor': 'Cursor',
      'editor.action.selection': 'Selection',
      'editor.action.comment': 'Edit',
      'editor.action.indent': 'Edit',
      'editor.action.transform': 'Edit',
      'editor.action.move': 'Edit',
      'editor.action.delete': 'Edit',
      'editor.action.clipboard': 'Edit',
      'editor.action.smartSelect': 'Selection',
      'editor.action.word': 'Navigation',
      'editor.action.line': 'Edit',
      'editor.action.block': 'Edit',
      'editor.action.fold': 'View',
      'editor.action.unfold': 'View',
      'actions.': 'Find'
    };
  }

  /**
   * Initialize the bridge with a Monaco editor instance
   * @param {monaco.editor.IStandaloneCodeEditor} editor
   */
  initialize(editor) {
    if (this._initialized && this._editor === editor) {
      return;
    }

    // Clean up previous registrations
    this.dispose();

    this._editor = editor;
    this._initialized = true;

    // Register workbench command aliases first
    this._registerWorkbenchAliases();

    // Then register all Monaco actions
    this._registerMonacoCommands();
  }

  /**
   * Register workbench command aliases that bridge to Monaco actions
   * @private
   */
  _registerWorkbenchAliases() {
    for (const [workbenchId, monacoId] of Object.entries(this._workbenchToMonaco)) {
      const disposable = CommandRegistry.registerCommand(
        workbenchId,
        () => this._executeMonacoAction(monacoId),
        {
          title: this._getWorkbenchTitle(workbenchId),
          category: this._getCategory(monacoId)
        }
      );
      this._registeredCommands.set(workbenchId, disposable);
    }
  }

  /**
   * Get a nice title for workbench commands
   * @private
   */
  _getWorkbenchTitle(workbenchId) {
    const titleMap = {
      'workbench.action.toggleComment': 'Toggle Line Comment',
      'workbench.action.blockComment': 'Toggle Block Comment',
      'workbench.action.formatDocument': 'Format Document',
      'workbench.action.formatSelection': 'Format Selection',
      'workbench.action.indentLines': 'Indent Lines',
      'workbench.action.outdentLines': 'Outdent Lines',
      'workbench.action.deleteLines': 'Delete Lines',
      'workbench.action.copyLinesDownAction': 'Copy Line Down',
      'workbench.action.copyLinesUpAction': 'Copy Line Up',
      'workbench.action.moveLinesDownAction': 'Move Line Down',
      'workbench.action.moveLinesUpAction': 'Move Line Up',
      'workbench.action.addCursorAbove': 'Add Cursor Above',
      'workbench.action.addCursorBelow': 'Add Cursor Below',
      'workbench.action.addCursorsToLineEnds': 'Add Cursors to Line Ends',
      'workbench.action.selectHighlights': 'Select All Highlights',
      'workbench.action.changeAll': 'Change All Occurrences',
      'workbench.action.find': 'Find',
      'workbench.action.replace': 'Replace',
      'workbench.action.findNext': 'Find Next',
      'workbench.action.findPrevious': 'Find Previous',
      'workbench.action.goToDefinition': 'Go to Definition',
      'workbench.action.goToTypeDefinition': 'Go to Type Definition',
      'workbench.action.goToReferences': 'Go to References',
      'workbench.action.showHover': 'Show Hover',
      'workbench.action.fold': 'Fold',
      'workbench.action.unfold': 'Unfold',
      'workbench.action.foldAll': 'Fold All',
      'workbench.action.unfoldAll': 'Unfold All',
      'workbench.action.transformToUppercase': 'Transform to Uppercase',
      'workbench.action.transformToLowercase': 'Transform to Lowercase',
      'workbench.action.transformToTitlecase': 'Transform to Title Case',
      'workbench.action.sortLinesAscending': 'Sort Lines Ascending',
      'workbench.action.sortLinesDescending': 'Sort Lines Descending',
      'workbench.action.trimTrailingWhitespace': 'Trim Trailing Whitespace',
    };
    return titleMap[workbenchId] || workbenchId.split('.').pop();
  }

  /**
   * Execute a Monaco action by ID
   * @private
   */
  _executeMonacoAction(actionId) {
    if (!this._editor) {
      console.warn('Monaco editor not available');
      return false;
    }

    const action = this._editor.getAction(actionId);
    if (action) {
      action.run();
      return true;
    } else {
      console.warn(`Monaco action not found: ${actionId}`);
      return false;
    }
  }

  /**
   * Register Monaco actions as system commands
   * @private
   */
  _registerMonacoCommands() {
    if (!this._editor) return;

    const actions = this._editor.getActions();

    actions.forEach(action => {
      if (!this._shouldExpose(action.id)) {
        return;
      }

      const commandId = `monaco.${action.id}`;

      // Skip if already registered as workbench alias
      if (this._registeredCommands.has(commandId)) {
        return;
      }

      const category = this._getCategory(action.id);
      const title = this._formatTitle(action.label || action.id);

      // Register command
      const disposable = CommandRegistry.registerCommand(
        commandId,
        () => {
          if (this._editor) {
            return action.run();
          }
        },
        {
          title,
          category,
          icon: this._getIcon(action.id)
        }
      );

      this._registeredCommands.set(commandId, disposable);
    });
  }

  /**
   * Check if an action should be exposed
   * @private
   */
  _shouldExpose(actionId) {
    // Skip blacklisted actions
    if (this._blacklistedActions.has(actionId)) {
      return false;
    }

    // Check if action matches any exposed prefix
    return this._exposedPrefixes.some(prefix => actionId.startsWith(prefix));
  }

  /**
   * Get category for an action
   * @private
   */
  _getCategory(actionId) {
    for (const [prefix, category] of Object.entries(this._categoryMap)) {
      if (actionId.startsWith(prefix)) {
        return category;
      }
    }
    return 'Editor';
  }

  /**
   * Format action title for display
   * @private
   */
  _formatTitle(label) {
    // Remove keyboard shortcuts from label (e.g., "Format Document (Shift+Alt+F)")
    return label.replace(/\s*\([^)]+\)\s*$/, '').trim();
  }

  /**
   * Get icon for an action
   * @private
   */
  _getIcon(actionId) {
    const iconMap = {
      'editor.action.formatDocument': 'code',
      'editor.action.formatSelection': 'code',
      'editor.action.commentLine': 'comment',
      'editor.action.blockComment': 'comment',
      'editor.action.indentLines': 'indent-increase',
      'editor.action.outdentLines': 'indent-decrease',
      'editor.action.cursorLeft': 'arrow-left',
      'editor.action.cursorRight': 'arrow-right',
      'editor.action.cursorUp': 'arrow-up',
      'editor.action.cursorDown': 'arrow-down',
    };

    return iconMap[actionId] || null;
  }

  /**
   * Get all registered Monaco commands
   */
  getCommands() {
    return Array.from(this._registeredCommands.keys());
  }

  /**
   * Execute a Monaco command
   * @param {string} commandId - Monaco command ID (with or without 'monaco.' prefix)
   */
  executeCommand(commandId) {
    if (!this._editor) return false;

    // Check if it's a workbench command
    if (this._workbenchToMonaco[commandId]) {
      return this._executeMonacoAction(this._workbenchToMonaco[commandId]);
    }

    // Remove 'monaco.' prefix if present
    const monacoId = commandId.startsWith('monaco.') ? commandId.substring(7) : commandId;

    return this._executeMonacoAction(monacoId);
  }

  /**
   * Check if bridge is initialized
   */
  isInitialized() {
    return this._initialized;
  }

  /**
   * Get the current editor instance
   */
  getEditor() {
    return this._editor;
  }

  /**
   * Update editor instance (for editor switches)
   * @param {monaco.editor.IStandaloneCodeEditor} editor
   */
  updateEditor(editor) {
    if (this._editor !== editor) {
      this.initialize(editor);
    }
  }

  /**
   * Dispose all registered commands
   */
  dispose() {
    // Dispose all registered commands
    for (const [commandId, disposable] of this._registeredCommands) {
      if (disposable && typeof disposable.dispose === 'function') {
        disposable.dispose();
      }
    }

    this._registeredCommands.clear();
    this._initialized = false;
  }
}

// Export singleton
export const MonacoCommandBridge = new MonacoCommandBridgeClass();
export default MonacoCommandBridge;
