/**
 * KeybindingService - Central keyboard event dispatcher
 * Unified entry point for all keyboard shortcuts
 *
 * Architecture:
 * 1. System keys (F1, Alt+P, etc.) - Always handled by app, prevent browser default
 * 2. Editor keys (Ctrl+F, Ctrl+/, etc.) - Let Monaco handle when editor focused
 * 3. Other keys - Try to resolve through registry
 *
 * Key principle: Editor-specific shortcuts should be handled by Monaco's built-in system
 * when the editor is focused, to ensure proper integration with Monaco's features.
 */

import { KeybindingRegistry, KeybindingWeight } from '../extensions/registries/KeybindingRegistry';
import { CommandRegistry } from '../extensions/registries/CommandRegistry';
import { EventEmitter } from '../extensions/core/EventEmitter';
import { MonacoCommandBridge } from './MonacoCommandBridge';

class KeybindingServiceClass {
  constructor() {
    this._editorFocus = false;
    this._monacoEditor = null;
    this._keybindingRegistry = KeybindingRegistry;
    this._commandRegistry = CommandRegistry;
    this._enabled = true;
    this._onDidChangeContext = new EventEmitter();

    // System keys: application-level commands, always prevent browser default
    // These are NOT editor-specific, they work globally
    this._systemKeys = new Set([
      // Function keys
      'f1',              // Command palette

      // Alt-based global shortcuts (safe from browser conflicts)
      'alt+p',           // Command palette
      'alt+o',           // Quick open
      'alt+s',           // Save
      'alt+shift+o',     // Open folder
      'alt+b',           // Toggle sidebar
      'alt+shift+b',     // Toggle right panel
      'alt+`',           // Toggle terminal
      'alt+g',           // Go to line
      'alt+,',           // Open settings
      'alt+1', 'alt+2', 'alt+3', // Panel switching
      'alt+right', 'alt+left',   // Tab navigation

      // Ctrl shortcuts that need preventDefault
      'ctrl+p',          // Quick open (browser print)
      'ctrl+s',          // Save (browser save page)
      'ctrl+o',          // Open folder (browser open file)
      'ctrl+b',          // Toggle sidebar
      'ctrl+shift+b',    // Toggle right panel
      'ctrl+g',          // Go to line
      'ctrl+,',          // Open settings
      'ctrl+`',          // Toggle terminal
    ]);

    // Editor keys: these should be handled by Monaco when editor is focused
    // We register them in KeybindingRegistry but let Monaco process the event
    // Monaco has built-in handlers for these that work better with its features
    this._monacoEditorKeys = new Set([
      // Find/Replace
      'ctrl+f', 'ctrl+h',
      // Undo/Redo
      'ctrl+z', 'ctrl+y',
      // Selection
      'ctrl+a', 'ctrl+x', 'ctrl+c', 'ctrl+v',
      // Line operations
      'ctrl+d', 'ctrl+shift+k',
      'ctrl+shift+up', 'ctrl+shift+down',
      'alt+up', 'alt+down',
      // Indent
      'ctrl+[', 'ctrl+]',
      // Comment - Monaco handles these perfectly
      'ctrl+/', 'ctrl+shift+/', 'alt+/',
      // Find navigation
      'f3', 'shift+f3',
      // Format
      'alt+shift+f', 'ctrl+shift+f',
    ]);

    // Browser-reserved keys: cannot be overridden
    this._browserReservedKeys = new Set([
      'ctrl+tab', 'ctrl+shift+tab',
      'ctrl+1', 'ctrl+2', 'ctrl+3', 'ctrl+4', 'ctrl+5',
      'ctrl+6', 'ctrl+7', 'ctrl+8', 'ctrl+9',
      'alt+tab',
      'ctrl+w',
    ]);
  }

  static getInstance() {
    if (!KeybindingServiceClass._instance) {
      KeybindingServiceClass._instance = new KeybindingServiceClass();
    }
    return KeybindingServiceClass._instance;
  }

  setMonacoEditor(editor) {
    this._monacoEditor = editor;
  }

  setEditorFocus(focused) {
    if (this._editorFocus !== focused) {
      this._editorFocus = focused;
      this._keybindingRegistry.setContext('editorTextFocus', focused);
      this._onDidChangeContext.fire({ key: 'editorTextFocus', value: focused });
    }
  }

  getEditorFocus() {
    return this._editorFocus;
  }

  setEnabled(enabled) {
    this._enabled = enabled;
  }

  isEnabled() {
    return this._enabled;
  }

  /**
   * Core method: Handle keyboard event
   * Single entry point for all keyboard shortcuts
   */
  handleKey(event) {
    if (!this._enabled) return false;

    // Don't handle events from input fields (except our UI components)
    if (this._isInputEvent(event)) {
      return false;
    }

    const keyCombo = this._eventToKey(event);

    // Warn about browser-reserved keys
    if (this._browserReservedKeys.has(keyCombo)) {
      console.warn(`Key "${keyCombo}" is browser-reserved. Use Alt-based alternatives.`);
    }

    // System keys: always handle at app level
    if (this._systemKeys.has(keyCombo)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const keybinding = this._keybindingRegistry.resolveKey(event);
      if (keybinding) {
        this._commandRegistry.executeCommand(keybinding.command, ...(keybinding.args || []));
        return true;
      }
      return true;
    }

    // Editor keys: when editor is focused, let Monaco handle them
    // Monaco's built-in handlers work better with its features
    if (this._editorFocus && this._monacoEditor && this._monacoEditorKeys.has(keyCombo)) {
      // Check if we have a registered command for this key
      const keybinding = this._keybindingRegistry.resolveKey(event);
      if (keybinding) {
        // Execute via MonacoCommandBridge for proper integration
        const result = MonacoCommandBridge.executeCommand(keybinding.command);
        if (result) {
          event.preventDefault();
          event.stopPropagation();
          return true;
        }
      }
      // Let Monaco handle it naturally
      return false;
    }

    // Other shortcuts: try to resolve through registry
    const keybinding = this._keybindingRegistry.resolveKey(event);
    if (keybinding) {
      event.preventDefault();
      event.stopPropagation();
      this._commandRegistry.executeCommand(keybinding.command, ...(keybinding.args || []));
      return true;
    }

    return false;
  }

  _isInputEvent(event) {
    const target = event.target;
    const tagName = target.tagName.toLowerCase();

    // Allow events from our UI components
    if (target.closest('.command-palette') || target.closest('.quick-open')) {
      return false;
    }

    // Allow events from Monaco editor
    if (target.closest('.monaco-editor')) {
      return false;
    }

    // Block events from other input fields
    if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
      return true;
    }

    return target.isContentEditable;
  }

  _eventToKey(event) {
    const parts = [];

    if (event.ctrlKey) parts.push('ctrl');
    if (event.altKey) parts.push('alt');
    if (event.shiftKey) parts.push('shift');
    if (event.metaKey) parts.push('meta');

    let key = event.key.toLowerCase();

    const keyMap = {
      'escape': 'escape',
      'enter': 'enter',
      'return': 'enter',
      'tab': 'tab',
      'backspace': 'backspace',
      'delete': 'delete',
      'arrowup': 'up',
      'arrowdown': 'down',
      'arrowleft': 'left',
      'arrowright': 'right',
      'home': 'home',
      'end': 'end',
      'pageup': 'pageup',
      'pagedown': 'pagedown',
      'space': 'space',
      ' ': 'space'
    };

    if (keyMap[key]) {
      key = keyMap[key];
    } else if (key.length === 1) {
      key = key;
    } else if (event.code) {
      const code = event.code.toLowerCase();
      if (code.startsWith('digit')) {
        key = code.replace('digit', '');
      } else if (code.startsWith('key')) {
        key = code.replace('key', '');
      } else if (code.startsWith('f') && code.length <= 3) {
        key = code;
      } else {
        key = code;
      }
    }

    parts.push(key);
    return parts.join('+');
  }

  registerKeybinding(options) {
    return this._keybindingRegistry.registerKeybinding(options);
  }

  registerKeybindings(keybindings) {
    return this._keybindingRegistry.registerKeybindings(keybindings);
  }

  getKeybindings() {
    return this._keybindingRegistry.getKeybindings();
  }

  getKeybindingsForCommand(command) {
    return this._keybindingRegistry.getKeybindingsForCommand(command);
  }

  setContext(key, value) {
    this._keybindingRegistry.setContext(key, value);
    this._onDidChangeContext.fire({ key, value });
  }

  getContext(key) {
    return this._keybindingRegistry.getContext(key);
  }

  get onDidChangeContext() {
    return this._onDidChangeContext.event;
  }

  dispose() {
    this._onDidChangeContext.dispose();
  }
}

export const KeybindingService = KeybindingServiceClass.getInstance();
export { KeybindingWeight };
export default KeybindingService;
