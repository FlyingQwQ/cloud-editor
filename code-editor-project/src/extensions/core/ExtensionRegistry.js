/**
 * ExtensionRegistry - Central storage for extension metadata and contributions
 * Tracks all registered extensions and their states
 */

import { Disposable, DisposableStore } from './Disposable';

/**
 * Extension states
 */
export const ExtensionState = {
  INACTIVE: 'inactive',
  ACTIVATING: 'activating',
  ACTIVE: 'active',
  DEACTIVATED: 'deactivated',
  FAILED: 'failed'
};

/**
 * Extension metadata structure
 */
export class Extension {
  constructor(manifest) {
    this.id = manifest.id;
    this.name = manifest.name || manifest.id;
    this.version = manifest.version || '1.0.0';
    this.description = manifest.description || '';
    this.author = manifest.author || '';
    this.main = manifest.main || 'index.js';
    this.activationEvents = manifest.activationEvents || ['*'];
    this.contributes = manifest.contributes || {};
    this.readme = manifest.readme || '';
    this.enabled = manifest.enabled !== false;
    this._state = ExtensionState.INACTIVE;
    this._exports = null;
    this._subscriptions = new DisposableStore();
    this._error = null;
  }

  get state() {
    return this._state;
  }

  set state(value) {
    this._state = value;
  }

  get exports() {
    return this._exports;
  }

  set exports(value) {
    this._exports = value;
  }

  get subscriptions() {
    return this._subscriptions;
  }

  get error() {
    return this._error;
  }

  set error(value) {
    this._error = value;
  }

  dispose() {
    this._subscriptions.dispose();
  }
}

/**
 * ExtensionRegistry - Singleton registry for all extensions
 */
class ExtensionRegistryClass {
  constructor() {
    this._extensions = new Map();
    this._onDidChangeExtensions = [];
    this._onDidChangeExtensionState = [];
  }

  /**
   * Register an extension from manifest
   */
  registerExtension(manifest) {
    const extension = new Extension(manifest);
    this._extensions.set(extension.id, extension);
    this._fireDidChangeExtensions();
    return extension;
  }

  /**
   * Unregister an extension
   */
  unregisterExtension(extensionId) {
    const extension = this._extensions.get(extensionId);
    if (extension) {
      extension.dispose();
      this._extensions.delete(extensionId);
      this._fireDidChangeExtensions();
      return true;
    }
    return false;
  }

  /**
   * Get extension by ID
   */
  getExtension(extensionId) {
    return this._extensions.get(extensionId);
  }

  /**
   * Get all extensions
   */
  getExtensions() {
    return Array.from(this._extensions.values());
  }

  /**
   * Get extensions by state
   */
  getExtensionsByState(state) {
    return this.getExtensions().filter(ext => ext.state === state);
  }

  /**
   * Get active extensions
   */
  getActiveExtensions() {
    return this.getExtensionsByState(ExtensionState.ACTIVE);
  }

  /**
   * Check if extension is registered
   */
  hasExtension(extensionId) {
    return this._extensions.has(extensionId);
  }

  /**
   * Update extension state
   */
  setExtensionState(extensionId, state) {
    const extension = this._extensions.get(extensionId);
    if (extension) {
      const oldState = extension.state;
      extension.state = state;
      this._fireDidChangeExtensionState(extension, oldState, state);
      return true;
    }
    return false;
  }

  /**
   * Enable an extension
   */
  enableExtension(extensionId) {
    const extension = this._extensions.get(extensionId);
    if (extension && !extension.enabled) {
      extension.enabled = true;

      // 如果扩展处于 DEACTIVATED 状态，重置为 INACTIVE
      // 这允许扩展被重新激活
      if (extension.state === ExtensionState.DEACTIVATED) {
        extension.state = ExtensionState.INACTIVE;
      }

      this._fireDidChangeExtensions();
      return true;
    }
    return false;
  }

  /**
   * Disable an extension
   */
  disableExtension(extensionId) {
    const extension = this._extensions.get(extensionId);
    if (extension && extension.enabled) {
      extension.enabled = false;
      this._fireDidChangeExtensions();
      return true;
    }
    return false;
  }

  /**
   * Check if extension is enabled
   */
  isExtensionEnabled(extensionId) {
    const extension = this._extensions.get(extensionId);
    return extension ? extension.enabled : false;
  }

  /**
   * Register event listeners
   */
  onDidChangeExtensions(callback) {
    this._onDidChangeExtensions.push(callback);
    return new Disposable(() => {
      const index = this._onDidChangeExtensions.indexOf(callback);
      if (index > -1) {
        this._onDidChangeExtensions.splice(index, 1);
      }
    });
  }

  onDidChangeExtensionState(callback) {
    this._onDidChangeExtensionState.push(callback);
    return new Disposable(() => {
      const index = this._onDidChangeExtensionState.indexOf(callback);
      if (index > -1) {
        this._onDidChangeExtensionState.splice(index, 1);
      }
    });
  }

  _fireDidChangeExtensions() {
    for (const callback of this._onDidChangeExtensions) {
      try {
        callback();
      } catch (e) {
        console.error('Error in onDidChangeExtensions callback:', e);
      }
    }
  }

  _fireDidChangeExtensionState(extension, oldState, newState) {
    for (const callback of this._onDidChangeExtensionState) {
      try {
        callback(extension, oldState, newState);
      } catch (e) {
        console.error('Error in onDidChangeExtensionState callback:', e);
      }
    }
  }

  /**
   * Clear all extensions
   */
  clear() {
    for (const extension of this._extensions.values()) {
      extension.dispose();
    }
    this._extensions.clear();
    this._fireDidChangeExtensions();
  }
}

// Export singleton instance
export const ExtensionRegistry = new ExtensionRegistryClass();

export default ExtensionRegistry;
