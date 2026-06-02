/**
 * ExtensionHost - Manages extension lifecycle
 * Handles activation, deactivation, and event-driven loading
 */

import { ExtensionRegistry, ExtensionState } from './ExtensionRegistry';
import { Disposable, DisposableStore } from './Disposable';
import { pluginModuleLoader } from './PluginModuleLoader';
import { ContributionProcessor } from './ContributionProcessor';

/**
 * Activation event types
 */
export const ActivationEvents = {
  ON_STARTUP: '*',
  ON_COMMAND: 'onCommand',
  ON_VIEW: 'onView',
  ON_LANGUAGE: 'onLanguage',
  ON_FILESYSTEM: 'onFileSystem',
  ON_WORKSPACE_CONTAINS: 'onWorkspaceContains'
};

/**
 * Parse activation event string
 */
function parseActivationEvent(event) {
  if (event === '*') {
    return { type: ActivationEvents.ON_STARTUP };
  }

  const colonIndex = event.indexOf(':');
  if (colonIndex === -1) {
    return { type: event };
  }

  return {
    type: event.substring(0, colonIndex),
    value: event.substring(colonIndex + 1)
  };
}

/**
 * Check if an event matches activation criteria
 */
function matchesActivation(activationEvent, triggerEvent) {
  const parsed = parseActivationEvent(activationEvent);

  if (parsed.type === ActivationEvents.ON_STARTUP) {
    return true;
  }

  if (parsed.type === triggerEvent.type) {
    if (!parsed.value) return true;
    return parsed.value === triggerEvent.value;
  }

  return false;
}

/**
 * ExtensionContext - Context passed to extension during activation
 */
export class ExtensionContext {
  constructor(extension, subscriptions, store) {
    this.extension = extension;
    this.subscriptions = subscriptions;
    this.extensionPath = '';
    this._store = store;

    // Global state - persisted across sessions (localStorage)
    this.globalState = {
      get: (key, defaultValue) => {
        try {
          const value = localStorage.getItem(`ext_${extension.id}_${key}`);
          return value !== null ? JSON.parse(value) : defaultValue;
        } catch {
          return defaultValue;
        }
      },
      update: (key, value) => {
        localStorage.setItem(`ext_${extension.id}_${key}`, JSON.stringify(value));
        return Promise.resolve();
      },
      keys: () => {
        const keys = [];
        const prefix = `ext_${extension.id}_`;
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(prefix)) {
            keys.push(key.substring(prefix.length));
          }
        }
        return keys;
      },
      setKeysForSync: (keys) => {
        // Mark keys for sync (future implementation)
        localStorage.setItem(`ext_${extension.id}_syncKeys`, JSON.stringify(keys));
      }
    };

    // Workspace state - persisted per workspace
    this.workspaceState = {
      get: (key, defaultValue) => {
        try {
          const workspaceId = this._getWorkspaceId();
          if (!workspaceId) return defaultValue;
          const value = localStorage.getItem(`ws_${workspaceId}_${extension.id}_${key}`);
          return value !== null ? JSON.parse(value) : defaultValue;
        } catch {
          return defaultValue;
        }
      },
      update: (key, value) => {
        const workspaceId = this._getWorkspaceId();
        if (!workspaceId) return Promise.resolve();
        localStorage.setItem(`ws_${workspaceId}_${extension.id}_${key}`, JSON.stringify(value));
        return Promise.resolve();
      },
      keys: () => {
        const workspaceId = this._getWorkspaceId();
        if (!workspaceId) return [];
        const keys = [];
        const prefix = `ws_${workspaceId}_${extension.id}_`;
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(prefix)) {
            keys.push(key.substring(prefix.length));
          }
        }
        return keys;
      }
    };

    // Storage path for extension data
    this.storageUri = null;

    // Log path for extension logs
    this.logUri = null;

    // Extension mode (development, production, test)
    this.extensionMode = 'production';

    // Environment variable collection
    this.environmentVariableCollection = null;
  }

  /**
   * Get current workspace ID
   * @private
   */
  _getWorkspaceId() {
    if (this._store) {
      const rootPath = this._store.getters.rootPath;
      if (rootPath) {
        // Create a simple hash of the path for workspace ID
        return this._hashString(rootPath);
      }
    }
    return null;
  }

  /**
   * Simple string hash
   * @private
   */
  _hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Get extension's subscriptions
   */
  get extensionSubscriptions() {
    return this.subscriptions;
  }

  /**
   * Get extension's global state
   */
  get globalStateMemento() {
    return this.globalState;
  }

  /**
   * Get extension's workspace state
   */
  get workspaceStateMemento() {
    return this.workspaceState;
  }
}

/**
 * ExtensionHost - Singleton managing extension lifecycle
 */
class ExtensionHostClass {
  constructor() {
    this._activatedExtensions = new Map();
    this._activationQueue = [];
    this._isActivating = false;
    this._api = null;
    this._store = null;
  }

  /**
   * Set the extension API instance
   */
  setAPI(api) {
    this._api = api;
  }

  /**
   * Get the extension API
   */
  getAPI() {
    return this._api;
  }

  /**
   * Set the Vuex store
   */
  setStore(store) {
    this._store = store;
  }

  /**
   * Get the Vuex store
   */
  getStore() {
    return this._store;
  }

  /**
   * Activate an extension by ID
   */
  async activateExtension(extensionId) {
    const extension = ExtensionRegistry.getExtension(extensionId);
    if (!extension) {
      console.warn(`Extension not found: ${extensionId}`);
      return null;
    }

    if (extension.state === ExtensionState.ACTIVE) {
      return extension.exports;
    }

    if (extension.state === ExtensionState.ACTIVATING) {
      // Wait for activation to complete
      return new Promise((resolve) => {
        const check = () => {
          const ext = ExtensionRegistry.getExtension(extensionId);
          if (ext.state === ExtensionState.ACTIVE) {
            resolve(ext.exports);
          } else if (ext.state === ExtensionState.FAILED) {
            resolve(null);
          } else {
            setTimeout(check, 50);
          }
        };
        check();
      });
    }

    if (!extension.enabled) {
      console.warn(`Extension is disabled: ${extensionId}`);
      return null;
    }

    ExtensionRegistry.setExtensionState(extensionId, ExtensionState.ACTIVATING);

    try {
      const subscriptions = new DisposableStore();
      const context = new ExtensionContext(extension, subscriptions, this._store);

      // Try to load extension module
      let activateFn = null;

      if (extensionId.startsWith('plugin.')) {
        // Backend plugins: loaded at runtime via PluginModuleLoader
        const module = await pluginModuleLoader.loadModule(extensionId, this._api);
        if (module && typeof module.activate === 'function') {
          activateFn = module.activate;
          if (module.deactivate) {
            extension._pluginDeactivate = module.deactivate;
          }
          if (module.contributes) {
            extension.contributes = module.contributes;
          }
          if (module.readme) {
            extension.readme = module.readme;
          }
        } else {
          console.warn(`Plugin module has no activate function: ${extensionId}`);
        }
      } else {
        // For external extensions, try dynamic import
        try {
          const module = await import(`../extensions/${extensionId}/index.js`);
          activateFn = module.activate;
        } catch (e) {
          console.warn(`Could not load extension module: ${extensionId}`, e);
        }
      }

      let exports = null;
      if (typeof activateFn === 'function') {
        exports = await activateFn(context, this._api);
      }

      // Process contributions from extension manifest
      if (extension.contributes) {
        const contributionProcessor = new ContributionProcessor(extension, this._api);
        contributionProcessor.process();
        context.subscriptions.add(contributionProcessor);
        extension._contributionProcessor = contributionProcessor;
      }

      extension.subscriptions.add(subscriptions);
      extension.exports = exports;
      ExtensionRegistry.setExtensionState(extensionId, ExtensionState.ACTIVE);

      console.log(`Extension activated: ${extensionId}`);
      return exports;

    } catch (error) {
      extension.error = error;
      ExtensionRegistry.setExtensionState(extensionId, ExtensionState.FAILED);
      console.error(`Failed to activate extension ${extensionId}:`, error);
      return null;
    }
  }

  /**
   * Deactivate an extension
   */
  async deactivateExtension(extensionId) {
    const extension = ExtensionRegistry.getExtension(extensionId);
    if (!extension) {
      return false;
    }

    if (extension.state !== ExtensionState.ACTIVE) {
      return true;
    }

    try {
      // Call deactivate if available
      if (extension.exports && typeof extension.exports.deactivate === 'function') {
        await extension.exports.deactivate();
      } else if (extension._pluginDeactivate && typeof extension._pluginDeactivate === 'function') {
        await extension._pluginDeactivate();
      }

      // Dispose subscriptions
      extension.subscriptions.dispose();
      extension.exports = null;
      extension._pluginDeactivate = null;
      extension._contributionProcessor = null;

      // Clear module cache for plugin extensions
      if (extensionId.startsWith('plugin.')) {
        pluginModuleLoader.clearCache(extensionId);
      }

      // 关键修复：重新初始化订阅存储器，允许重新激活
      extension._subscriptions = new DisposableStore();

      // 设置状态为 INACTIVE 而非 DEACTIVATED，表示可重新激活
      ExtensionRegistry.setExtensionState(extensionId, ExtensionState.INACTIVE);

      console.log(`Extension deactivated: ${extensionId}`);
      return true;

    } catch (error) {
      console.error(`Failed to deactivate extension ${extensionId}:`, error);
      // 即使失败，也尝试重置状态以便重新激活
      extension._subscriptions = new DisposableStore();
      ExtensionRegistry.setExtensionState(extensionId, ExtensionState.INACTIVE);
      return false;
    }
  }

  /**
   * Fire activation event and activate matching extensions
   */
  async fireActivationEvent(event) {
    const parsed = typeof event === 'string' ? parseActivationEvent(event) : event;

    const extensions = ExtensionRegistry.getExtensions();
    const toActivate = extensions.filter(ext => {
      if (ext.state !== ExtensionState.INACTIVE || !ext.enabled) {
        return false;
      }

      return ext.activationEvents.some(ae => matchesActivation(ae, parsed));
    });

    // Activate in parallel
    await Promise.all(toActivate.map(ext => this.activateExtension(ext.id)));
  }

  /**
   * Activate all startup extensions
   */
  async activateStartupExtensions() {
    await this.fireActivationEvent({ type: ActivationEvents.ON_STARTUP });
  }

  /**
   * Get all active extensions
   */
  getActiveExtensions() {
    return ExtensionRegistry.getActiveExtensions();
  }

  /**
   * Check if extension is active
   */
  isExtensionActive(extensionId) {
    const extension = ExtensionRegistry.getExtension(extensionId);
    return extension && extension.state === ExtensionState.ACTIVE;
  }
}

// Export singleton instance
export const ExtensionHost = new ExtensionHostClass();

export default ExtensionHost;
