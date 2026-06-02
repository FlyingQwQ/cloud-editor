/**
 * CommandRegistry - Manages command registration and execution
 * Commands are the primary way extensions expose functionality
 */

import { Disposable, DisposableStore } from '../core/Disposable';

/**
 * Command structure
 */
export class Command {
  constructor(id, handler, options = {}) {
    this.id = id;
    this.handler = handler;
    this.title = options.title || id;
    this.category = options.category || '';
    this.icon = options.icon || null;
    this.keybinding = options.keybinding || null;
    this.when = options.when || null;
    this.enabled = options.enabled !== false;
    this._subscriptions = new DisposableStore();
  }

  execute(...args) {
    if (!this.enabled) {
      console.warn(`Command ${this.id} is disabled`);
      return null;
    }
    try {
      return this.handler(...args);
    } catch (error) {
      console.error(`Error executing command ${this.id}:`, error);
      throw error;
    }
  }

  dispose() {
    this._subscriptions.dispose();
  }
}

/**
 * CommandRegistry - Singleton managing all commands
 */
class CommandRegistryClass {
  constructor() {
    this._commands = new Map();
    this._recentCommands = [];
    this._maxRecentCommands = 50;
    this._onDidRegisterCommand = [];
    this._onDidExecuteCommand = [];
  }

  /**
   * Register a command
   */
  registerCommand(id, handler, options = {}) {
    if (this._commands.has(id)) {
      console.warn(`Command ${id} already registered, replacing`);
      this._commands.get(id).dispose();
    }

    const command = new Command(id, handler, options);
    this._commands.set(id, command);
    this._fireDidRegisterCommand(command);

    return new Disposable(() => {
      this.unregisterCommand(id);
    });
  }

  /**
   * Unregister a command
   */
  unregisterCommand(id) {
    const command = this._commands.get(id);
    if (command) {
      command.dispose();
      this._commands.delete(id);
      return true;
    }
    return false;
  }

  /**
   * Execute a command by ID
   */
  executeCommand(id, ...args) {
    const command = this._commands.get(id);
    if (!command) {
      console.warn(`Command not found: ${id}`);
      return null;
    }

    this._addRecentCommand(id, args);
    const result = command.execute(...args);
    this._fireDidExecuteCommand(command, args, result);

    return result;
  }

  /**
   * Execute command and return promise
   */
  async executeCommandAsync(id, ...args) {
    const result = this.executeCommand(id, ...args);
    if (result && typeof result.then === 'function') {
      return result;
    }
    return Promise.resolve(result);
  }

  /**
   * Get command by ID
   */
  getCommand(id) {
    return this._commands.get(id);
  }

  /**
   * Get all commands
   */
  getCommands() {
    return Array.from(this._commands.values());
  }

  /**
   * Get commands by category
   */
  getCommandsByCategory(category) {
    return this.getCommands().filter(cmd => cmd.category === category);
  }

  /**
   * Check if command exists
   */
  hasCommand(id) {
    return this._commands.has(id);
  }

  /**
   * Get recent commands
   */
  getRecentCommands() {
    return this._recentCommands.slice();
  }

  /**
   * Clear recent commands
   */
  clearRecentCommands() {
    this._recentCommands = [];
  }

  /**
   * Register event listeners
   */
  onDidRegisterCommand(callback) {
    this._onDidRegisterCommand.push(callback);
    return new Disposable(() => {
      const index = this._onDidRegisterCommand.indexOf(callback);
      if (index > -1) {
        this._onDidRegisterCommand.splice(index, 1);
      }
    });
  }

  onDidExecuteCommand(callback) {
    this._onDidExecuteCommand.push(callback);
    return new Disposable(() => {
      const index = this._onDidExecuteCommand.indexOf(callback);
      if (index > -1) {
        this._onDidExecuteCommand.splice(index, 1);
      }
    });
  }

  _addRecentCommand(id, args) {
    this._recentCommands.unshift({
      id,
      args,
      timestamp: Date.now()
    });
    if (this._recentCommands.length > this._maxRecentCommands) {
      this._recentCommands.pop();
    }
  }

  _fireDidRegisterCommand(command) {
    for (const callback of this._onDidRegisterCommand) {
      try {
        callback(command);
      } catch (e) {
        console.error('Error in onDidRegisterCommand callback:', e);
      }
    }
  }

  _fireDidExecuteCommand(command, args, result) {
    for (const callback of this._onDidExecuteCommand) {
      try {
        callback(command, args, result);
      } catch (e) {
        console.error('Error in onDidExecuteCommand callback:', e);
      }
    }
  }

  /**
   * Clear all commands
   */
  clear() {
    for (const command of this._commands.values()) {
      command.dispose();
    }
    this._commands.clear();
    this._recentCommands = [];
  }
}

// Export singleton instance
export const CommandRegistry = new CommandRegistryClass();

export default CommandRegistry;