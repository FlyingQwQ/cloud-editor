/**
 * Configuration API - Manages editor and extension configuration
 * Provides configuration reading, writing, and change notifications
 */

import { Disposable } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';

/**
 * ConfigurationTarget - Where configuration is stored
 */
export const ConfigurationTarget = {
  Global: 1,      // User settings
  Workspace: 2,   // Workspace settings
  WorkspaceFolder: 3 // Folder settings
};

/**
 * ConfigurationChangeEvent - Describes what changed
 */
export class ConfigurationChangeEvent {
  constructor(changedKeys, affects) {
    this._changedKeys = new Set(changedKeys);
    this._affects = affects;
  }

  /**
   * Check if a specific section was affected
   * @param {string} section - Configuration key to check
   * @param {object} [scope] - Optional scope to check
   * @returns {boolean}
   */
  affectsConfiguration(section, scope) {
    // Check if any changed key starts with or equals the section
    for (const key of this._changedKeys) {
      if (key === section || key.startsWith(section + '.')) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get all changed keys
   * @returns {string[]}
   */
  get changedKeys() {
    return Array.from(this._changedKeys);
  }
}

/**
 * WorkspaceConfiguration - Configuration object for a section
 */
export class WorkspaceConfiguration {
  constructor(section, configurationService) {
    this._section = section;
    this._service = configurationService;
  }

  /**
   * Get a configuration value
   * @param {string} key - Configuration key
   * @param {any} defaultValue - Default value if not found
   * @returns {any}
   */
  get(key, defaultValue) {
    const fullKey = this._section ? `${this._section}.${key}` : key;
    return this._service.getValue(fullKey, defaultValue);
  }

  /**
   * Check if a key exists
   * @param {string} key - Configuration key
   * @returns {boolean}
   */
  has(key) {
    const fullKey = this._section ? `${this._section}.${key}` : key;
    return this._service.hasValue(fullKey);
  }

  /**
   * Inspect a configuration key
   * @param {string} key - Configuration key
   * @returns {object|undefined}
   */
  inspect(key) {
    const fullKey = this._section ? `${this._section}.${key}` : key;
    return this._service.inspect(fullKey);
  }

  /**
   * Update a configuration value
   * @param {string} key - Configuration key
   * @param {any} value - New value
   * @param {number} [target] - Configuration target
   * @returns {Promise<void>}
   */
  async update(key, value, target = ConfigurationTarget.Global) {
    const fullKey = this._section ? `${this._section}.${key}` : key;
    await this._service.updateValue(fullKey, value, target);
  }
}

/**
 * ConfigurationService - Central configuration management
 */
class ConfigurationService {
  constructor() {
    this._globalSettings = {};
    this._workspaceSettings = {};
    this._onDidChangeConfiguration = new EventEmitter();
    this._storageKey = 'editorSettings';
    this._workspaceStorageKey = 'workspaceSettings';

    // Load settings from localStorage
    this._loadSettings();
  }

  /**
   * Load settings from storage
   * @private
   */
  _loadSettings() {
    try {
      const globalSettings = localStorage.getItem(this._storageKey);
      if (globalSettings) {
        this._globalSettings = JSON.parse(globalSettings);
      }
    } catch (e) {
      console.error('Error loading global settings:', e);
    }

    try {
      const workspaceSettings = localStorage.getItem(this._workspaceStorageKey);
      if (workspaceSettings) {
        this._workspaceSettings = JSON.parse(workspaceSettings);
      }
    } catch (e) {
      console.error('Error loading workspace settings:', e);
    }
  }

  /**
   * Save global settings to storage
   * @private
   */
  _saveGlobalSettings() {
    try {
      localStorage.setItem(this._storageKey, JSON.stringify(this._globalSettings));
    } catch (e) {
      console.error('Error saving global settings:', e);
    }
  }

  /**
   * Save workspace settings to storage
   * @private
   */
  _saveWorkspaceSettings() {
    try {
      localStorage.setItem(this._workspaceStorageKey, JSON.stringify(this._workspaceSettings));
    } catch (e) {
      console.error('Error saving workspace settings:', e);
    }
  }

  /**
   * Get a configuration value
   * @param {string} key - Configuration key
   * @param {any} defaultValue - Default value
   * @returns {any}
   */
  getValue(key, defaultValue) {
    // Check workspace settings first, then global
    const parts = key.split('.');
    let value = this._getValueFromObject(this._workspaceSettings, parts);
    if (value === undefined) {
      value = this._getValueFromObject(this._globalSettings, parts);
    }
    return value !== undefined ? value : defaultValue;
  }

  /**
   * Check if a key exists
   * @param {string} key - Configuration key
   * @returns {boolean}
   */
  hasValue(key) {
    return this.getValue(key) !== undefined;
  }

  /**
   * Inspect a configuration key
   * @param {string} key - Configuration key
   * @returns {object}
   */
  inspect(key) {
    const parts = key.split('.');
    return {
      key,
      defaultValue: undefined,
      globalValue: this._getValueFromObject(this._globalSettings, parts),
      workspaceValue: this._getValueFromObject(this._workspaceSettings, parts)
    };
  }

  /**
   * Update a configuration value
   * @param {string} key - Configuration key
   * @param {any} value - New value
   * @param {number} target - Configuration target
   */
  async updateValue(key, value, target = ConfigurationTarget.Global) {
    const parts = key.split('.');
    const oldGlobalValue = this._getValueFromObject(this._globalSettings, parts);
    const oldWorkspaceValue = this._getValueFromObject(this._workspaceSettings, parts);

    if (target === ConfigurationTarget.Global) {
      this._setValueToObject(this._globalSettings, parts, value);
      this._saveGlobalSettings();
    } else if (target === ConfigurationTarget.Workspace) {
      this._setValueToObject(this._workspaceSettings, parts, value);
      this._saveWorkspaceSettings();
    }

    // Fire change event
    const event = new ConfigurationChangeEvent([key]);
    this._onDidChangeConfiguration.fire(event);
  }

  /**
   * Get all settings
   * @returns {object}
   */
  getAllSettings() {
    return { ...this._globalSettings };
  }

  /**
   * Get workspace settings
   * @returns {object}
   */
  getWorkspaceSettings() {
    return { ...this._workspaceSettings };
  }

  /**
   * Set all global settings (used by SettingsPage)
   * @param {object} settings
   */
  setAllSettings(settings) {
    const oldSettings = { ...this._globalSettings };
    this._globalSettings = { ...settings };
    this._saveGlobalSettings();

    // Find changed keys
    const changedKeys = this._findChangedKeys(oldSettings, settings);

    if (changedKeys.length > 0) {
      const event = new ConfigurationChangeEvent(changedKeys);
      this._onDidChangeConfiguration.fire(event);
    }
  }

  /**
   * Set workspace settings
   * @param {object} settings
   */
  setWorkspaceSettings(settings) {
    const oldSettings = { ...this._workspaceSettings };
    this._workspaceSettings = { ...settings };
    this._saveWorkspaceSettings();

    const changedKeys = this._findChangedKeys(oldSettings, settings);

    if (changedKeys.length > 0) {
      const event = new ConfigurationChangeEvent(changedKeys);
      this._onDidChangeConfiguration.fire(event);
    }
  }

  /**
   * Get configuration for a section
   * @param {string} [section] - Configuration section
   * @param {object} [scope] - Configuration scope
   * @returns {WorkspaceConfiguration}
   */
  getConfiguration(section, scope) {
    return new WorkspaceConfiguration(section, this);
  }

  /**
   * Event: Configuration changed
   */
  get onDidChangeConfiguration() {
    return this._onDidChangeConfiguration.event;
  }

  /**
   * Helper: Get value from nested object
   * @private
   */
  _getValueFromObject(obj, parts) {
    let current = obj;
    for (const part of parts) {
      if (current === undefined || current === null || typeof current !== 'object') {
        return undefined;
      }
      current = current[part];
    }
    return current;
  }

  /**
   * Helper: Set value in nested object
   * @private
   */
  _setValueToObject(obj, parts, value) {
    let current = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (current[part] === undefined || current[part] === null) {
        current[part] = {};
      }
      current = current[part];
    }
    current[parts[parts.length - 1]] = value;
  }

  /**
   * Helper: Find changed keys between two objects
   * @private
   */
  _findChangedKeys(oldObj, newObj, prefix = '') {
    const changed = [];
    const allKeys = new Set([
      ...Object.keys(oldObj || {}),
      ...Object.keys(newObj || {})
    ]);

    for (const key of allKeys) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      const oldValue = oldObj?.[key];
      const newValue = newObj?.[key];

      if (typeof oldValue === 'object' && typeof newValue === 'object' &&
          oldValue !== null && newValue !== null) {
        changed.push(...this._findChangedKeys(oldValue, newValue, fullKey));
      } else if (oldValue !== newValue) {
        changed.push(fullKey);
      }
    }

    return changed;
  }

  /**
   * Dispose
   */
  dispose() {
    this._onDidChangeConfiguration.dispose();
  }
}

// Export singleton instance
export const configurationService = new ConfigurationService();

export default ConfigurationService;
