/**
 * PanelRegistry - Manages bottom panel views
 * Extensions can register custom panels in the terminal area
 */

import { Disposable } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';

/**
 * Panel location
 */
export const PanelLocation = {
  BOTTOM: 'bottom',
  RIGHT: 'right',
  EDITOR: 'editor'  // Editor area panels (shown in tabs bar)
};

/**
 * Panel class
 */
export class Panel {
  constructor(options) {
    this.id = options.id;
    this.title = options.title || options.id;
    this.icon = options.icon || null;        // SVG string for Activity Bar icon
    this.component = options.component || null; // Vue component
    this.location = options.location || PanelLocation.BOTTOM;
    this.order = options.order || 0;
    this.visible = options.visible !== false;
    this.active = options.active || false;
    this.pinned = options.pinned || false;   // 常驻面板，显示在 Activity Bar
    this.canMaximize = options.canMaximize !== false;
    this.props = options.props || null;      // Props to pass to the component
    this._disposed = false;
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
  }
}

/**
 * PanelRegistry - Singleton managing all panels
 */
class PanelRegistryClass {
  constructor() {
    this._panels = new Map();
    this._activePanelId = null;
    this._onDidChangePanels = new EventEmitter();
    this._onDidChangeActivePanel = new EventEmitter();
  }

  /**
   * Register a panel
   * @param {object} options - Panel options
   * @returns {Disposable}
   */
  registerPanel(options) {
    if (this._panels.has(options.id)) {
      console.warn(`Panel ${options.id} already registered, replacing`);
      this._panels.get(options.id).dispose();
    }

    const panel = new Panel(options);
    this._panels.set(panel.id, panel);
    this._fireDidChangePanels();

    return new Disposable(() => {
      this.unregisterPanel(panel.id);
    });
  }

  /**
   * Unregister a panel
   * @param {string} panelId
   * @returns {boolean}
   */
  unregisterPanel(panelId) {
    const panel = this._panels.get(panelId);
    if (panel) {
      panel.dispose();
      this._panels.delete(panelId);
      if (this._activePanelId === panelId) {
        this._activePanelId = null;
      }
      this._fireDidChangePanels();
      return true;
    }
    return false;
  }

  /**
   * Get panel by ID
   * @param {string} id
   * @returns {Panel|undefined}
   */
  getPanel(id) {
    return this._panels.get(id);
  }

  /**
   * Get all panels
   * @returns {Panel[]}
   */
  getPanels() {
    return Array.from(this._panels.values());
  }

  /**
   * Get panels by location
   * @param {string} location
   * @returns {Panel[]}
   */
  getPanelsByLocation(location) {
    return this.getPanels()
      .filter(panel => panel.location === location)
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Get pinned panels by location
   * @param {string} location
   * @returns {Panel[]}
   */
  getPinnedPanelsByLocation(location) {
    return this.getPanelsByLocation(location).filter(panel => panel.pinned);
  }

  /**
   * Get temporary (non-pinned) panels by location
   * @param {string} location
   * @returns {Panel[]}
   */
  getTemporaryPanelsByLocation(location) {
    return this.getPanelsByLocation(location).filter(panel => !panel.pinned);
  }

  /**
   * Get bottom panels
   * @returns {Panel[]}
   */
  getBottomPanels() {
    return this.getPanelsByLocation(PanelLocation.BOTTOM);
  }

  /**
   * Set active panel
   * @param {string|null} id
   */
  setActivePanel(id) {
    // Allow null to deactivate all panels
    if (id === null) {
      if (this._activePanelId !== null) {
        this._activePanelId = null;
        // Mark all panels as inactive
        for (const panel of this._panels.values()) {
          panel.active = false;
        }
        this._fireDidChangeActivePanel(null);
      }
      return;
    }

    if (this._activePanelId !== id && this._panels.has(id)) {
      this._activePanelId = id;
      // Mark panel as active
      for (const panel of this._panels.values()) {
        panel.active = panel.id === id;
      }
      this._fireDidChangeActivePanel(id);
    }
  }

  /**
   * Get active panel ID
   * @returns {string|null}
   */
  get activePanelId() {
    return this._activePanelId;
  }

  /**
   * Get active panel
   * @returns {Panel|null}
   */
  getActivePanel() {
    return this._activePanelId ? this._panels.get(this._activePanelId) : null;
  }

  /**
   * Toggle panel visibility
   * @param {string} id
   * @returns {boolean} New visibility state
   */
  togglePanel(id) {
    const panel = this._panels.get(id);
    if (panel) {
      panel.visible = !panel.visible;
      this._fireDidChangePanels();
      return panel.visible;
    }
    return false;
  }

  /**
   * Show panel and activate it
   * @param {string} id
   */
  showPanel(id) {
    const panel = this._panels.get(id);
    if (panel) {
      if (!panel.visible) {
        panel.visible = true;
      }
      // 自动激活该面板
      this._activePanelId = id;
      for (const p of this._panels.values()) {
        p.active = p.id === id;
      }
      this._fireDidChangePanels();
      this._fireDidChangeActivePanel(id);
    }
  }

  /**
   * Hide panel
   * @param {string} id
   */
  hidePanel(id) {
    const panel = this._panels.get(id);
    if (panel && panel.visible) {
      panel.visible = false;
      panel.active = false;

      // If this was the active panel, clear active state and try to activate next visible panel
      if (this._activePanelId === id) {
        this._activePanelId = null;

        // Try to find next visible panel in the same location
        const locationPanels = this.getPanelsByLocation(panel.location);
        const nextVisible = locationPanels.find(p => p.visible);
        if (nextVisible) {
          this.setActivePanel(nextVisible.id);
        } else {
          this._fireDidChangeActivePanel(null);
        }
      }

      this._fireDidChangePanels();
    }
  }

  /**
   * Check if panel exists
   * @param {string} id
   * @returns {boolean}
   */
  hasPanel(id) {
    return this._panels.has(id);
  }

  /**
   * Event: Panels changed
   */
  get onDidChangePanels() {
    return this._onDidChangePanels.event;
  }

  /**
   * Event: Active panel changed
   */
  get onDidChangeActivePanel() {
    return this._onDidChangeActivePanel.event;
  }

  /**
   * Fire panels change event
   * @private
   */
  _fireDidChangePanels() {
    this._onDidChangePanels.fire();
  }

  /**
   * Fire active panel change event
   * @private
   */
  _fireDidChangeActivePanel(id) {
    this._onDidChangeActivePanel.fire(id);
  }

  /**
   * Clear all panels
   */
  clear() {
    for (const panel of this._panels.values()) {
      panel.dispose();
    }
    this._panels.clear();
    this._activePanelId = null;
    this._fireDidChangePanels();
  }

  /**
   * Dispose the registry
   */
  dispose() {
    this.clear();
    this._onDidChangePanels.dispose();
    this._onDidChangeActivePanel.dispose();
  }
}

// Export singleton instance
export const PanelRegistry = new PanelRegistryClass();

export default PanelRegistry;