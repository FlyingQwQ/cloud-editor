/**
 * KeybindingRegistry - Manages keyboard shortcuts for extensions
 * Extensions can register keybindings for their commands
 */

import { Disposable, DisposableStore } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';
import { CommandRegistry } from './CommandRegistry';

/**
 * Keybinding weight - determines priority
 */
export const KeybindingWeight = {
  Builtin: 100,
  Extension: 200,
  User: 300
};

/**
 * Keybinding class
 */
export class Keybinding {
  constructor(options) {
    this._key = options.key || '';
    this._command = options.command || '';
    this._when = options.when || null;
    this._args = options.args || null;
    this._weight = options.weight || KeybindingWeight.Extension;
    this._extensionId = options.extensionId || null;
    this._enabled = options.enabled !== false;
  }

  /**
   * Key sequence (e.g., 'ctrl+s', 'f2')
   */
  get key() {
    return this._key;
  }

  /**
   * Command to execute
   */
  get command() {
    return this._command;
  }

  /**
   * When condition (context)
   */
  get when() {
    return this._when;
  }

  /**
   * Arguments for the command
   */
  get args() {
    return this._args;
  }

  /**
   * Weight for priority
   */
  get weight() {
    return this._weight;
  }

  /**
   * Extension that registered this keybinding
   */
  get extensionId() {
    return this._extensionId;
  }

  /**
   * Whether the keybinding is enabled
   */
  get enabled() {
    return this._enabled;
  }
  set enabled(value) {
    this._enabled = value;
  }

  /**
   * Convert to JSON
   */
  toJSON() {
    return {
      key: this._key,
      command: this._command,
      when: this._when,
      args: this._args,
      weight: this._weight,
      extensionId: this._extensionId,
      enabled: this._enabled
    };
  }
}

/**
 * KeybindingRegistry - Singleton managing all keybindings
 */
class KeybindingRegistryClass {
  constructor() {
    this._keybindings = new Map(); // key -> Keybinding[]
    this._commandKeybindings = new Map(); // command -> Keybinding[]
    this._onDidChangeKeybindings = new EventEmitter();
    this._disposables = new DisposableStore();
    this._context = {}; // Current context for 'when' conditions
  }

  /**
   * Register a keybinding
   * @param {object} options - Keybinding options
   * @returns {Disposable}
   */
  registerKeybinding(options) {
    const keybinding = new Keybinding(options);
    const key = this._normalizeKey(keybinding.key);

    // Add to key-indexed map
    if (!this._keybindings.has(key)) {
      this._keybindings.set(key, []);
    }
    this._keybindings.get(key).push(keybinding);

    // Sort by weight (higher weight = higher priority)
    this._keybindings.get(key).sort((a, b) => b.weight - a.weight);

    // Add to command-indexed map
    if (!this._commandKeybindings.has(keybinding.command)) {
      this._commandKeybindings.set(keybinding.command, []);
    }
    this._commandKeybindings.get(keybinding.command).push(keybinding);

    this._fireDidChange();

    return new Disposable(() => {
      this._unregisterKeybinding(keybinding);
    });
  }

  /**
   * Register multiple keybindings
   * @param {object[]} keybindings - Array of keybinding options
   * @returns {Disposable}
   */
  registerKeybindings(keybindings) {
    const disposables = new DisposableStore();

    for (const kb of keybindings) {
      disposables.add(this.registerKeybinding(kb));
    }

    return disposables;
  }

  /**
   * Unregister a keybinding
   * @private
   */
  _unregisterKeybinding(keybinding) {
    const key = this._normalizeKey(keybinding.key);

    // Remove from key-indexed map
    const keyList = this._keybindings.get(key);
    if (keyList) {
      const index = keyList.indexOf(keybinding);
      if (index > -1) {
        keyList.splice(index, 1);
      }
      if (keyList.length === 0) {
        this._keybindings.delete(key);
      }
    }

    // Remove from command-indexed map
    const commandList = this._commandKeybindings.get(keybinding.command);
    if (commandList) {
      const index = commandList.indexOf(keybinding);
      if (index > -1) {
        commandList.splice(index, 1);
      }
      if (commandList.length === 0) {
        this._commandKeybindings.delete(keybinding.command);
      }
    }

    this._fireDidChange();
  }

  /**
   * Get keybindings for a key
   * @param {string} key - Key sequence
   * @returns {Keybinding[]}
   */
  getKeybindingsForKey(key) {
    const normalizedKey = this._normalizeKey(key);
    return this._keybindings.get(normalizedKey) || [];
  }

  /**
   * Get keybindings for a command
   * @param {string} command - Command ID
   * @returns {Keybinding[]}
   */
  getKeybindingsForCommand(command) {
    return this._commandKeybindings.get(command) || [];
  }

  /**
   * Get all keybindings
   * @returns {Keybinding[]}
   */
  getKeybindings() {
    const result = [];
    for (const keybindings of this._keybindings.values()) {
      result.push(...keybindings);
    }
    return result;
  }

  /**
   * Resolve a key event to a keybinding
   * @param {KeyboardEvent} event - Keyboard event
   * @returns {Keybinding|null}
   */
  resolveKey(event) {
    const key = this._eventToKey(event);
    const keybindings = this.getKeybindingsForKey(key);

    // Find first enabled keybinding that matches context
    for (const kb of keybindings) {
      if (kb.enabled && this._matchesContext(kb.when)) {
        return kb;
      }
    }

    return null;
  }

  /**
   * Handle a key event
   * @param {KeyboardEvent} event - Keyboard event
   * @returns {boolean} - Whether the key was handled
   */
  handleKey(event) {
    const keybinding = this.resolveKey(event);

    if (keybinding) {
      // Execute the command
      const args = keybinding.args || [];
      CommandRegistry.executeCommand(keybinding.command, ...args);
      return true;
    }

    return false;
  }

  /**
   * Set context value for 'when' conditions
   * @param {string} key - Context key
   * @param {any} value - Context value
   */
  setContext(key, value) {
    this._context[key] = value;
  }

  /**
   * Get context value
   * @param {string} key - Context key
   * @returns {any}
   */
  getContext(key) {
    return this._context[key];
  }

  /**
   * Clear context
   */
  clearContext() {
    this._context = {};
  }

  /**
   * Event: Keybindings changed
   */
  get onDidChangeKeybindings() {
    return this._onDidChangeKeybindings.event;
  }

  /**
   * Normalize key string
   * @private
   */
  _normalizeKey(key) {
    if (!key) return '';

    // Convert to lowercase and normalize format
    let normalized = key.toLowerCase().trim();

    // Normalize modifier order: ctrl, alt, shift, meta
    const parts = normalized.split('+').map(p => p.trim());

    const modifiers = [];
    const nonModifiers = [];

    const modifierSet = new Set(['ctrl', 'control', 'alt', 'shift', 'meta', 'cmd', 'command']);

    for (const part of parts) {
      if (modifierSet.has(part)) {
        modifiers.push(part === 'control' ? 'ctrl' : part === 'command' ? 'cmd' : part);
      } else {
        nonModifiers.push(part);
      }
    }

    // Sort modifiers
    const modifierOrder = ['ctrl', 'alt', 'shift', 'meta', 'cmd'];
    modifiers.sort((a, b) => modifierOrder.indexOf(a) - modifierOrder.indexOf(b));

    return [...modifiers, ...nonModifiers].join('+');
  }

  /**
   * Convert keyboard event to key string
   * @private
   */
  _eventToKey(event) {
    const parts = [];

    if (event.ctrlKey) parts.push('ctrl');
    if (event.altKey) parts.push('alt');
    if (event.shiftKey) parts.push('shift');
    if (event.metaKey) parts.push('meta');

    // Get the key
    let key = event.key.toLowerCase();

    // Normalize special keys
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
      // Single character key
      key = key;
    } else if (event.code) {
      // Use code for special keys like F1-F12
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

  /**
   * Check if 'when' condition matches current context
   * @private
   */
  _matchesContext(when) {
    if (!when) return true;

    // Simple context matching
    // Supports: 'editorTextFocus', '!editorTextFocus', 'editorLangId == javascript'
    try {
      // Handle negation
      if (when.startsWith('!')) {
        const key = when.substring(1).trim();
        return !this._context[key];
      }

      // Handle equality
      if (when.includes('==')) {
        const [key, value] = when.split('==').map(s => s.trim());
        return this._context[key] === value;
      }

      // Handle inequality
      if (when.includes('!=')) {
        const [key, value] = when.split('!=').map(s => s.trim());
        return this._context[key] !== value;
      }

      // Simple boolean check
      return !!this._context[when];
    } catch (e) {
      console.error('Error evaluating when condition:', e);
      return false;
    }
  }

  /**
   * Fire change event
   * @private
   */
  _fireDidChange() {
    this._onDidChangeKeybindings.fire();
  }

  /**
   * Clear all keybindings
   */
  clear() {
    this._keybindings.clear();
    this._commandKeybindings.clear();
    this._fireDidChange();
  }

  /**
   * Dispose
   */
  dispose() {
    this.clear();
    this._disposables.dispose();
    this._onDidChangeKeybindings.dispose();
  }
}

// Export singleton instance
export const KeybindingRegistry = new KeybindingRegistryClass();

export default KeybindingRegistry;