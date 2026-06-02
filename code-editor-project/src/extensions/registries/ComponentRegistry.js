/**
 * ComponentRegistry - Manages dynamic component registration
 * Allows extensions to register Vue components without modifying system code
 */

import { Disposable } from '../core/Disposable';

class ComponentRegistryClass {
  constructor() {
    this._components = new Map();
    this._onDidChange = [];
  }

  /**
   * Register a component
   * @param {string} id - Unique component identifier
   * @param {Object} component - Vue component object
   * @returns {Disposable} - Disposable for cleanup
   */
  register(id, component) {
    if (this._components.has(id)) {
      console.warn(`Component ${id} already registered, replacing`);
    }

    this._components.set(id, component);
    this._fireDidChange();

    return new Disposable(() => {
      this._components.delete(id);
      this._fireDidChange();
    });
  }

  /**
   * Unregister a component
   * @param {string} id - Component identifier
   */
  unregister(id) {
    if (this._components.delete(id)) {
      this._fireDidChange();
      return true;
    }
    return false;
  }

  /**
   * Get a component by ID
   * @param {string} id - Component identifier
   * @returns {Object|null} - Vue component or null
   */
  get(id) {
    return this._components.get(id) || null;
  }

  /**
   * Check if a component exists
   * @param {string} id - Component identifier
   * @returns {boolean}
   */
  has(id) {
    return this._components.has(id);
  }

  /**
   * Get all registered components
   * @returns {Array}
   */
  getAll() {
    return Array.from(this._components.entries()).map(([id, component]) => ({
      id,
      component
    }));
  }

  /**
   * Register change listener
   * @param {Function} callback
   * @returns {Disposable}
   */
  onDidChange(callback) {
    this._onDidChange.push(callback);
    return new Disposable(() => {
      const index = this._onDidChange.indexOf(callback);
      if (index > -1) {
        this._onDidChange.splice(index, 1);
      }
    });
  }

  _fireDidChange() {
    for (const callback of this._onDidChange) {
      try {
        callback();
      } catch (e) {
        console.error('Error in ComponentRegistry onChange callback:', e);
      }
    }
  }

  /**
   * Clear all components
   */
  clear() {
    this._components.clear();
    this._fireDidChange();
  }
}

export const ComponentRegistry = new ComponentRegistryClass();

export default ComponentRegistry;
