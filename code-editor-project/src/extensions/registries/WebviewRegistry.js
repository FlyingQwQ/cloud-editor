/**
 * WebviewRegistry - Manages webview panels
 * Extensions can display custom HTML content
 */

import { Disposable } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';

/**
 * WebviewPanel class
 */
export class WebviewPanel {
  constructor(options) {
    this.id = options.id || `webview-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.viewType = options.viewType;
    this.title = options.title || '';
    this._html = '';
    this._options = options.options || {};
    this._visible = true;
    this._active = false;
    this._disposed = false;
    this._onDidDispose = new EventEmitter();
    this._onDidChangeViewState = new EventEmitter();
    this._onDidReceiveMessage = new EventEmitter();
    this._eventBus = options.eventBus || null;
  }

  /**
   * Get webview object
   */
  get webview() {
    const self = this;
    return {
      /**
       * HTML content
       */
      get html() {
        return self._html;
      },
      set html(value) {
        self._html = value;
        if (self._eventBus) {
          self._eventBus.$emit('webview-html-update', { id: self.id, html: value });
        }
      },

      /**
       * Webview options
       */
      get options() {
        return self._options;
      },

      /**
       * Post message to webview
       * @param {any} message
       */
      postMessage(message) {
        if (self._eventBus) {
          self._eventBus.$emit('webview-post-message', { id: self.id, message });
        }
      },

      /**
       * Event: Message received from webview
       */
      onDidReceiveMessage: self._onDidReceiveMessage.event
    };
  }

  /**
   * Panel visibility
   */
  get visible() {
    return this._visible;
  }

  /**
   * Panel active state
   */
  get active() {
    return this._active;
  }

  /**
   * Reveal the panel
   * @param {boolean} preserveFocus - Whether to preserve focus
   */
  reveal(preserveFocus = false) {
    this._active = !preserveFocus;
    this._visible = true;
    this._fireDidChangeViewState();
  }

  /**
   * Hide the panel
   */
  hide() {
    this._visible = false;
    this._active = false;
    this._fireDidChangeViewState();
  }

  /**
   * Dispose the panel
   */
  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this._fireDidDispose();
    this._onDidDispose.dispose();
    this._onDidChangeViewState.dispose();
    this._onDidReceiveMessage.dispose();
  }

  /**
   * Handle message from webview
   * @param {any} message
   */
  _handleMessage(message) {
    this._onDidReceiveMessage.fire(message);
  }

  /**
   * Event: Panel disposed
   */
  get onDidDispose() {
    return this._onDidDispose.event;
  }

  /**
   * Event: View state changed
   */
  get onDidChangeViewState() {
    return this._onDidChangeViewState.event;
  }

  /**
   * Fire dispose event
   * @private
   */
  _fireDidDispose() {
    this._onDidDispose.fire();
  }

  /**
   * Fire view state change event
   * @private
   */
  _fireDidChangeViewState() {
    this._onDidChangeViewState.fire({
      visible: this._visible,
      active: this._active
    });
  }
}

/**
 * WebviewViewProvider class
 */
export class WebviewViewProvider {
  constructor(viewType, options) {
    this.viewType = viewType;
    this._resolveHandler = options.resolveWebviewView || null;
    this._disposed = false;
  }

  /**
   * Resolve webview view
   * @param {WebviewPanel} webviewView
   */
  resolve(webviewView) {
    if (this._resolveHandler) {
      this._resolveHandler(webviewView);
    }
  }

  /**
   * Dispose
   */
  dispose() {
    this._disposed = true;
  }
}

/**
 * WebviewRegistry - Singleton managing all webview panels
 */
class WebviewRegistryClass {
  constructor() {
    this._panels = new Map();
    this._providers = new Map();
    this._onDidCreateWebview = new EventEmitter();
    this._eventBus = null;
  }

  /**
   * Set event bus
   * @param {object} eventBus
   */
  setEventBus(eventBus) {
    this._eventBus = eventBus;
  }

  /**
   * Create a webview panel
   * @param {string} viewType - View type identifier
   * @param {string} title - Panel title
   * @param {object} options - Panel options
   * @returns {WebviewPanel}
   */
  createWebviewPanel(viewType, title, options = {}) {
    const panel = new WebviewPanel({
      viewType,
      title,
      ...options,
      eventBus: this._eventBus
    });

    this._panels.set(panel.id, panel);
    this._fireDidCreateWebview(panel);

    // Cleanup on dispose
    panel.onDidDispose(() => {
      this._panels.delete(panel.id);
    });

    return panel;
  }

  /**
   * Register a webview view provider
   * @param {string} viewType - View type
   * @param {WebviewViewProvider|object} provider - Provider
   * @returns {Disposable}
   */
  registerWebviewViewProvider(viewType, provider) {
    const providerObj = provider instanceof WebviewViewProvider
      ? provider
      : new WebviewViewProvider(viewType, provider);

    this._providers.set(viewType, providerObj);

    return new Disposable(() => {
      this._providers.delete(viewType);
      providerObj.dispose();
    });
  }

  /**
   * Get panel by ID
   * @param {string} id
   * @returns {WebviewPanel|undefined}
   */
  getPanel(id) {
    return this._panels.get(id);
  }

  /**
   * Get panels by view type
   * @param {string} viewType
   * @returns {WebviewPanel[]}
   */
  getPanelsByViewType(viewType) {
    return Array.from(this._panels.values()).filter(p => p.viewType === viewType);
  }

  /**
   * Get provider by view type
   * @param {string} viewType
   * @returns {WebviewViewProvider|undefined}
   */
  getProvider(viewType) {
    return this._providers.get(viewType);
  }

  /**
   * Handle message from webview iframe
   * @param {string} panelId
   * @param {any} message
   */
  handleMessage(panelId, message) {
    const panel = this._panels.get(panelId);
    if (panel) {
      panel._handleMessage(message);
    }
  }

  /**
   * Event: Webview created
   */
  get onDidCreateWebview() {
    return this._onDidCreateWebview.event;
  }

  /**
   * Fire create event
   * @private
   */
  _fireDidCreateWebview(panel) {
    this._onDidCreateWebview.fire(panel);
  }

  /**
   * Clear all panels
   */
  clear() {
    for (const panel of this._panels.values()) {
      panel.dispose();
    }
    this._panels.clear();
  }

  /**
   * Dispose the registry
   */
  dispose() {
    this.clear();
    for (const provider of this._providers.values()) {
      provider.dispose();
    }
    this._providers.clear();
    this._onDidCreateWebview.dispose();
  }
}

// Export singleton instance
export const WebviewRegistry = new WebviewRegistryClass();

export default WebviewRegistry;