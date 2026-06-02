/**
 * ViewContainerRegistry - Manages custom view containers
 * Extensions can create their own sidebar icons (like Git, Debug)
 */

import { Disposable } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';

/**
 * ViewContainer class
 */
export class ViewContainer {
  constructor(options) {
    this.id = options.id;
    this.title = options.title || options.id;
    this.icon = options.icon || null;  // SVG string
    this.order = options.order || 100;
    this.views = [];  // Child views list
    this.builtIn = options.builtIn || false;
    this.visible = options.visible !== false;
    this._disposed = false;
  }

  /**
   * Add a view to this container
   * @param {object} viewOptions
   */
  addView(viewOptions) {
    const view = {
      id: viewOptions.id,
      name: viewOptions.name || viewOptions.id,
      component: viewOptions.component || null,
      order: viewOptions.order || 0,
      when: viewOptions.when || null
    };
    this.views.push(view);
    this.views.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  /**
   * Remove a view from this container
   * @param {string} viewId
   */
  removeView(viewId) {
    const index = this.views.findIndex(v => v.id === viewId);
    if (index > -1) {
      this.views.splice(index, 1);
    }
  }

  /**
   * Get views in this container
   * @returns {object[]}
   */
  getViews() {
    return [...this.views];
  }

  /**
   * Dispose
   */
  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.views = [];
  }
}

/**
 * ViewContainerRegistry - Singleton managing all view containers
 */
class ViewContainerRegistryClass {
  constructor() {
    this._containers = new Map();
    this._onDidChangeContainers = new EventEmitter();
  }

  /**
   * Register a view container
   * @param {object} options - Container options
   * @returns {Disposable}
   */
  registerContainer(options) {
    if (this._containers.has(options.id)) {
      console.warn(`ViewContainer ${options.id} already registered, replacing`);
      this._containers.get(options.id).dispose();
    }

    const container = new ViewContainer(options);
    this._containers.set(container.id, container);
    this._fireDidChangeContainers();

    return new Disposable(() => {
      this.unregisterContainer(container.id);
    });
  }

  /**
   * Unregister a view container
   * @param {string} containerId
   * @returns {boolean}
   */
  unregisterContainer(containerId) {
    const container = this._containers.get(containerId);
    if (container) {
      container.dispose();
      this._containers.delete(containerId);
      this._fireDidChangeContainers();
      return true;
    }
    return false;
  }

  /**
   * Get container by ID
   * @param {string} id
   * @returns {ViewContainer|undefined}
   */
  getContainer(id) {
    return this._containers.get(id);
  }

  /**
   * Get all containers
   * @returns {ViewContainer[]}
   */
  getContainers() {
    return Array.from(this._containers.values())
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Register a view in a container
   * @param {string} containerId - Container ID
   * @param {object} viewOptions - View options
   * @returns {Disposable}
   */
  registerView(containerId, viewOptions) {
    let container = this._containers.get(containerId);
    if (!container) {
      console.warn(`ViewContainer ${containerId} not found, creating it`);
      // Create container if not exists
      const disposable = this.registerContainer({
        id: containerId,
        title: viewOptions.name || containerId,
        icon: viewOptions.icon,
        order: viewOptions.order || 100
      });
      container = this._containers.get(containerId);
    }

    container.addView(viewOptions);
    this._fireDidChangeContainers();

    return new Disposable(() => {
      container.removeView(viewOptions.id);
      this._fireDidChangeContainers();
    });
  }

  /**
   * Get views in a container
   * @param {string} containerId
   * @returns {object[]}
   */
  getViews(containerId) {
    const container = this._containers.get(containerId);
    return container ? container.getViews() : [];
  }

  /**
   * Check if container exists
   * @param {string} id
   * @returns {boolean}
   */
  hasContainer(id) {
    return this._containers.has(id);
  }

  /**
   * Set container visibility
   * @param {string} id
   * @param {boolean} visible
   */
  setContainerVisibility(id, visible) {
    const container = this._containers.get(id);
    if (container) {
      container.visible = visible;
      this._fireDidChangeContainers();
    }
  }

  /**
   * Event: Containers changed
   */
  get onDidChangeContainers() {
    return this._onDidChangeContainers.event;
  }

  /**
   * Fire change event
   * @private
   */
  _fireDidChangeContainers() {
    this._onDidChangeContainers.fire();
  }

  /**
   * Clear all containers
   */
  clear() {
    for (const container of this._containers.values()) {
      container.dispose();
    }
    this._containers.clear();
    this._fireDidChangeContainers();
  }

  /**
   * Dispose the registry
   */
  dispose() {
    this.clear();
    this._onDidChangeContainers.dispose();
  }
}

// Export singleton instance
export const ViewContainerRegistry = new ViewContainerRegistryClass();

export default ViewContainerRegistry;