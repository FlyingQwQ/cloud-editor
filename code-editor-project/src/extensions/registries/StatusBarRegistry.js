/**
 * StatusBarRegistry - Manages status bar items
 * Extensions can register custom status bar items
 */

import { Disposable } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';

/**
 * StatusBarItem alignment
 */
export const StatusBarAlignment = {
  Left: 'left',
  Right: 'right'
};

/**
 * StatusBarItem class - Represents an item in the status bar
 */
export class StatusBarItem {
  constructor(options = {}) {
    this._id = options.id || `status-item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this._name = options.name || '';
    this._text = options.text || '';
    this._tooltip = options.tooltip || '';
    this._command = options.command || null;
    this._arguments = options.arguments || null;
    this._priority = options.priority || 0;
    this._alignment = options.alignment || StatusBarAlignment.Right;
    this._color = options.color || null;
    this._backgroundColor = options.backgroundColor || null;
    this._visible = options.visible !== false;
    this._enabled = options.enabled !== false;
    this._registry = options.registry || null;
    this._disposed = false;
  }

  /**
   * Unique identifier
   */
  get id() {
    return this._id;
  }

  /**
   * Name of the item (for accessibility)
   */
  get name() {
    return this._name;
  }
  set name(value) {
    this._name = value;
    this._fireChange();
  }

  /**
   * Text to display (supports $(icon) syntax)
   */
  get text() {
    return this._text;
  }
  set text(value) {
    this._text = value;
    this._fireChange();
  }

  /**
   * Tooltip text
   */
  get tooltip() {
    return this._tooltip;
  }
  set tooltip(value) {
    this._tooltip = value;
    this._fireChange();
  }

  /**
   * Command to execute on click
   */
  get command() {
    return this._command;
  }
  set command(value) {
    this._command = value;
    this._fireChange();
  }

  /**
   * Arguments for the command
   */
  get arguments() {
    return this._arguments;
  }
  set arguments(value) {
    this._arguments = value;
    this._fireChange();
  }

  /**
   * Priority (higher = more to the left/right)
   */
  get priority() {
    return this._priority;
  }
  set priority(value) {
    this._priority = value;
    this._fireChange();
  }

  /**
   * Alignment (left or right)
   */
  get alignment() {
    return this._alignment;
  }

  /**
   * Foreground color
   */
  get color() {
    return this._color;
  }
  set color(value) {
    this._color = value;
    this._fireChange();
  }

  /**
   * Background color
   */
  get backgroundColor() {
    return this._backgroundColor;
  }
  set backgroundColor(value) {
    this._backgroundColor = value;
    this._fireChange();
  }

  /**
   * Whether the item is visible
   */
  get visible() {
    return this._visible;
  }

  /**
   * Whether the item is enabled
   */
  get enabled() {
    return this._enabled;
  }
  set enabled(value) {
    this._enabled = value;
    this._fireChange();
  }

  /**
   * Show the item
   */
  show() {
    if (!this._visible) {
      this._visible = true;
      this._fireChange();
    }
  }

  /**
   * Hide the item
   */
  hide() {
    if (this._visible) {
      this._visible = false;
      this._fireChange();
    }
  }

  /**
   * Update multiple properties at once
   */
  update(properties) {
    let changed = false;

    if (properties.text !== undefined && properties.text !== this._text) {
      this._text = properties.text;
      changed = true;
    }
    if (properties.tooltip !== undefined && properties.tooltip !== this._tooltip) {
      this._tooltip = properties.tooltip;
      changed = true;
    }
    if (properties.command !== undefined && properties.command !== this._command) {
      this._command = properties.command;
      changed = true;
    }
    if (properties.color !== undefined && properties.color !== this._color) {
      this._color = properties.color;
      changed = true;
    }
    if (properties.backgroundColor !== undefined && properties.backgroundColor !== this._backgroundColor) {
      this._backgroundColor = properties.backgroundColor;
      changed = true;
    }

    if (changed) {
      this._fireChange();
    }
  }

  /**
   * Dispose the item
   */
  dispose() {
    if (this._disposed) return;

    this._disposed = true;
    this._visible = false;

    if (this._registry) {
      this._registry._removeItem(this._id);
    }
  }

  /**
   * Fire change event
   * @private
   */
  _fireChange() {
    if (this._registry) {
      this._registry._fireDidChange(this);
    }
  }

  /**
   * Convert to JSON for rendering
   */
  toJSON() {
    return {
      id: this._id,
      name: this._name,
      text: this._text,
      tooltip: this._tooltip,
      command: this._command,
      arguments: this._arguments,
      priority: this._priority,
      alignment: this._alignment,
      color: this._color,
      backgroundColor: this._backgroundColor,
      visible: this._visible,
      enabled: this._enabled
    };
  }
}

/**
 * StatusBarRegistry - Singleton managing all status bar items
 */
class StatusBarRegistryClass {
  constructor() {
    this._items = new Map();
    this._onDidChange = new EventEmitter();
    this._onDidAddItem = new EventEmitter();
    this._onDidRemoveItem = new EventEmitter();
  }

  /**
   * Create a status bar item
   * @param {string} [id] - Optional unique identifier
   * @param {string} [alignment] - Left or Right
   * @param {number} [priority] - Priority for ordering
   * @returns {StatusBarItem}
   */
  createStatusBarItem(id, alignment = StatusBarAlignment.Right, priority = 0) {
    const item = new StatusBarItem({
      id,
      alignment,
      priority,
      registry: this
    });

    this._items.set(item.id, item);
    this._fireDidAddItem(item);

    return item;
  }

  /**
   * Get item by ID
   * @param {string} id
   * @returns {StatusBarItem|undefined}
   */
  getItem(id) {
    return this._items.get(id);
  }

  /**
   * Get all items
   * @returns {StatusBarItem[]}
   */
  getItems() {
    return Array.from(this._items.values());
  }

  /**
   * Get visible items
   * @param {string} [alignment] - Filter by alignment
   * @returns {StatusBarItem[]}
   */
  getVisibleItems(alignment) {
    let items = this._items.values();

    if (alignment) {
      items = Array.from(items).filter(item =>
        item.alignment === alignment && item.visible
      );
    } else {
      items = Array.from(items).filter(item => item.visible);
    }

    // Sort by priority (higher priority = more to the edge)
    return items.sort((a, b) => b.priority - a.priority);
  }

  /**
   * Get left-aligned items
   * @returns {StatusBarItem[]}
   */
  getLeftItems() {
    return this.getVisibleItems(StatusBarAlignment.Left);
  }

  /**
   * Get right-aligned items
   * @returns {StatusBarItem[]}
   */
  getRightItems() {
    return this.getVisibleItems(StatusBarAlignment.Right);
  }

  /**
   * Remove item by ID
   * @param {string} id
   * @returns {boolean}
   */
  removeItem(id) {
    const item = this._items.get(id);
    if (item) {
      item.dispose();
      return true;
    }
    return false;
  }

  /**
   * Remove item (internal)
   * @private
   */
  _removeItem(id) {
    if (this._items.has(id)) {
      const item = this._items.get(id);
      this._items.delete(id);
      this._fireDidRemoveItem(item);
    }
  }

  /**
   * Clear all items
   */
  clear() {
    for (const item of this._items.values()) {
      item.dispose();
    }
    this._items.clear();
  }

  /**
   * Event: Item changed
   */
  get onDidChange() {
    return this._onDidChange.event;
  }

  /**
   * Event: Item added
   */
  get onDidAddItem() {
    return this._onDidAddItem.event;
  }

  /**
   * Event: Item removed
   */
  get onDidRemoveItem() {
    return this._onDidRemoveItem.event;
  }

  /**
   * Fire change event
   * @private
   */
  _fireDidChange(item) {
    this._onDidChange.fire(item);
  }

  /**
   * Fire add event
   * @private
   */
  _fireDidAddItem(item) {
    this._onDidAddItem.fire(item);
  }

  /**
   * Fire remove event
   * @private
   */
  _fireDidRemoveItem(item) {
    this._onDidRemoveItem.fire(item);
  }

  /**
   * Dispose the registry
   */
  dispose() {
    this.clear();
    this._onDidChange.dispose();
    this._onDidAddItem.dispose();
    this._onDidRemoveItem.dispose();
  }
}

// Export singleton instance
export const StatusBarRegistry = new StatusBarRegistryClass();

export default StatusBarRegistry;
