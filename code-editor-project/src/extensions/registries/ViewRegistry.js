/**
 * ViewRegistry - Manages sidebar panel views
 * Extensions can register custom views in the sidebar
 */

import { Disposable } from '../core/Disposable';

/**
 * View structure
 */
export class View {
  constructor(options) {
    this.id = options.id;
    this.title = options.title || options.id;
    this.icon = options.icon || null;        // SVG string or render function
    this.component = options.component || null; // Component object or string ID
    this.order = options.order || 0;
    this.when = options.when || null;
    this.visible = options.visible !== false;
    this.collapsed = options.collapsed || false;
    this.location = options.location || 'sidebar';
  }
}

/**
 * ViewRegistry - Singleton managing all views
 */
class ViewRegistryClass {
  constructor() {
    this._views = new Map();
    this._onDidChangeViews = [];
    this._onDidChangeViewVisibility = [];
  }

  /**
   * Register a view
   */
  registerView(options) {
    if (this._views.has(options.id)) {
      console.warn(`View ${options.id} already registered, replacing`);
    }

    const view = new View(options);
    this._views.set(view.id, view);
    console.log('ViewRegistry: registered view', view.id, view);
    this._fireDidChangeViews();

    return new Disposable(() => {
      this.unregisterView(view.id);
    });
  }

  /**
   * Unregister a view
   */
  unregisterView(viewId) {
    if (this._views.has(viewId)) {
      this._views.delete(viewId);
      this._fireDidChangeViews();
      return true;
    }
    return false;
  }

  /**
   * Get view by ID
   */
  getView(viewId) {
    return this._views.get(viewId);
  }

  /**
   * Get all views
   */
  getViews() {
    return Array.from(this._views.values());
  }

  /**
   * Get views by location
   */
  getViewsByLocation(location) {
    return this.getViews()
      .filter(view => view.location === location)
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Get sidebar views
   */
  getSidebarViews() {
    return this.getViewsByLocation('sidebar');
  }

  /**
   * Set view visibility
   */
  setViewVisibility(viewId, visible) {
    const view = this._views.get(viewId);
    if (view) {
      view.visible = visible;
      this._fireDidChangeViewVisibility(view);
      return true;
    }
    return false;
  }

  /**
   * Toggle view visibility
   */
  toggleView(viewId) {
    const view = this._views.get(viewId);
    if (view) {
      view.visible = !view.visible;
      this._fireDidChangeViewVisibility(view);
      return view.visible;
    }
    return false;
  }

  /**
   * Set view collapsed state
   */
  setViewCollapsed(viewId, collapsed) {
    const view = this._views.get(viewId);
    if (view) {
      view.collapsed = collapsed;
      return true;
    }
    return false;
  }

  /**
   * Check if view exists
   */
  hasView(viewId) {
    return this._views.has(viewId);
  }

  /**
   * Register change listeners
   */
  onDidChangeViews(callback) {
    this._onDidChangeViews.push(callback);
    return new Disposable(() => {
      const index = this._onDidChangeViews.indexOf(callback);
      if (index > -1) {
        this._onDidChangeViews.splice(index, 1);
      }
    });
  }

  onDidChangeViewVisibility(callback) {
    this._onDidChangeViewVisibility.push(callback);
    return new Disposable(() => {
      const index = this._onDidChangeViewVisibility.indexOf(callback);
      if (index > -1) {
        this._onDidChangeViewVisibility.splice(index, 1);
      }
    });
  }

  _fireDidChangeViews() {
    for (const callback of this._onDidChangeViews) {
      try {
        callback();
      } catch (e) {
        console.error('Error in onDidChangeViews callback:', e);
      }
    }
  }

  _fireDidChangeViewVisibility(view) {
    for (const callback of this._onDidChangeViewVisibility) {
      try {
        callback(view);
      } catch (e) {
        console.error('Error in onDidChangeViewVisibility callback:', e);
      }
    }
  }

  /**
   * Clear all views
   */
  clear() {
    this._views.clear();
    this._fireDidChangeViews();
  }
}

// Export singleton instance
export const ViewRegistry = new ViewRegistryClass();

export default ViewRegistry;