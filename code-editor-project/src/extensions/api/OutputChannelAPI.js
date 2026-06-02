/**
 * OutputChannel API - Provides output channels for extension logging
 * Extensions can create channels to display output to users
 */

import { Disposable } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';

/**
 * OutputChannel class - Represents an output channel
 */
export class OutputChannel {
  constructor(name, options = {}) {
    this._name = name;
    this._id = options.id || `output-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this._content = [];
    this._maxLines = options.maxLines || 10000;
    this._visible = false;
    this._registry = options.registry || null;
    this._onDidChange = new EventEmitter();
    this._disposed = false;
  }

  /**
   * Channel name
   */
  get name() {
    return this._name;
  }

  /**
   * Channel ID
   */
  get id() {
    return this._id;
  }

  /**
   * Get current content
   */
  get content() {
    return this._content.join('\n');
  }

  /**
   * Event: Content changed
   */
  get onDidChange() {
    return this._onDidChange.event;
  }

  /**
   * Append text to the channel
   * @param {string} value - Text to append
   */
  append(value) {
    if (this._disposed) return;

    const lines = value.split('\n');
    for (const line of lines) {
      this._content.push(line);
    }

    // Trim if exceeds max lines
    while (this._content.length > this._maxLines) {
      this._content.shift();
    }

    this._fireDidChange();
  }

  /**
   * Append a line to the channel
   * @param {string} value - Line to append
   */
  appendLine(value) {
    if (this._disposed) return;

    this._content.push(value);

    // Trim if exceeds max lines
    while (this._content.length > this._maxLines) {
      this._content.shift();
    }

    this._fireDidChange();
  }

  /**
   * Clear the channel
   */
  clear() {
    if (this._disposed) return;

    this._content = [];
    this._fireDidChange();
  }

  /**
   * Show the channel
   * @param {boolean} [preserveFocus] - Whether to preserve focus
   */
  show(preserveFocus = false) {
    if (this._disposed) return;

    this._visible = true;

    if (this._registry) {
      this._registry._showChannel(this._id, preserveFocus);
    }
  }

  /**
   * Hide the channel
   */
  hide() {
    if (this._disposed) return;

    this._visible = false;
  }

  /**
   * Replace all content
   * @param {string} value - New content
   */
  replace(value) {
    if (this._disposed) return;

    this._content = value.split('\n');
    this._fireDidChange();
  }

  /**
   * Dispose the channel
   */
  dispose() {
    if (this._disposed) return;

    this._disposed = true;
    this._content = [];
    this._onDidChange.dispose();

    if (this._registry) {
      this._registry._removeChannel(this._id);
    }
  }

  /**
   * Fire change event
   * @private
   */
  _fireDidChange() {
    this._onDidChange.fire(this);
    if (this._registry) {
      this._registry._fireDidChange(this);
    }
  }

  /**
   * Convert to JSON
   */
  toJSON() {
    return {
      id: this._id,
      name: this._name,
      content: this.content,
      visible: this._visible
    };
  }
}

/**
 * OutputChannelRegistry - Manages all output channels
 */
class OutputChannelRegistryClass {
  constructor() {
    this._channels = new Map();
    this._activeChannelId = null;
    this._onDidChange = new EventEmitter();
    this._onDidChangeActiveChannel = new EventEmitter();
    this._onDidAddChannel = new EventEmitter();
    this._onDidRemoveChannel = new EventEmitter();
  }

  /**
   * Create an output channel
   * @param {string} name - Channel name
   * @param {object} [options] - Channel options
   * @returns {OutputChannel}
   */
  createOutputChannel(name, options = {}) {
    const channel = new OutputChannel(name, {
      ...options,
      registry: this
    });

    this._channels.set(channel.id, channel);
    this._fireDidAddChannel(channel);

    return channel;
  }

  /**
   * Get channel by ID
   * @param {string} id
   * @returns {OutputChannel|undefined}
   */
  getChannel(id) {
    return this._channels.get(id);
  }

  /**
   * Get channel by name
   * @param {string} name
   * @returns {OutputChannel|undefined}
   */
  getChannelByName(name) {
    for (const channel of this._channels.values()) {
      if (channel.name === name) {
        return channel;
      }
    }
    return undefined;
  }

  /**
   * Get all channels
   * @returns {OutputChannel[]}
   */
  getChannels() {
    return Array.from(this._channels.values());
  }

  /**
   * Get active channel
   * @returns {OutputChannel|null}
   */
  getActiveChannel() {
    return this._activeChannelId ? this._channels.get(this._activeChannelId) : null;
  }

  /**
   * Set active channel
   * @param {string} id
   */
  setActiveChannel(id) {
    if (this._channels.has(id)) {
      this._activeChannelId = id;
      this._fireDidChangeActiveChannel(this._channels.get(id));
    }
  }

  /**
   * Show channel (internal)
   * @private
   */
  _showChannel(id, preserveFocus) {
    if (this._channels.has(id)) {
      this._activeChannelId = id;
      this._fireDidChangeActiveChannel(this._channels.get(id));
    }
  }

  /**
   * Remove channel (internal)
   * @private
   */
  _removeChannel(id) {
    if (this._channels.has(id)) {
      const channel = this._channels.get(id);
      this._channels.delete(id);
      this._fireDidRemoveChannel(channel);

      if (this._activeChannelId === id) {
        this._activeChannelId = null;
        this._fireDidChangeActiveChannel(null);
      }
    }
  }

  /**
   * Clear all channels
   */
  clear() {
    for (const channel of this._channels.values()) {
      channel.dispose();
    }
    this._channels.clear();
    this._activeChannelId = null;
  }

  /**
   * Event: Any channel changed
   */
  get onDidChange() {
    return this._onDidChange.event;
  }

  /**
   * Event: Active channel changed
   */
  get onDidChangeActiveChannel() {
    return this._onDidChangeActiveChannel.event;
  }

  /**
   * Event: Channel added
   */
  get onDidAddChannel() {
    return this._onDidAddChannel.event;
  }

  /**
   * Event: Channel removed
   */
  get onDidRemoveChannel() {
    return this._onDidRemoveChannel.event;
  }

  /**
   * Fire change event
   * @private
   */
  _fireDidChange(channel) {
    this._onDidChange.fire(channel);
  }

  /**
   * Fire active channel change event
   * @private
   */
  _fireDidChangeActiveChannel(channel) {
    this._onDidChangeActiveChannel.fire(channel);
  }

  /**
   * Fire add channel event
   * @private
   */
  _fireDidAddChannel(channel) {
    this._onDidAddChannel.fire(channel);
  }

  /**
   * Fire remove channel event
   * @private
   */
  _fireDidRemoveChannel(channel) {
    this._onDidRemoveChannel.fire(channel);
  }

  /**
   * Dispose
   */
  dispose() {
    this.clear();
    this._onDidChange.dispose();
    this._onDidChangeActiveChannel.dispose();
    this._onDidAddChannel.dispose();
    this._onDidRemoveChannel.dispose();
  }
}

// Export singleton instance
export const OutputChannelRegistry = new OutputChannelRegistryClass();

export default OutputChannelRegistry;
