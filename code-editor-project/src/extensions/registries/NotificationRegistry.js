/**
 * NotificationRegistry - Manages notifications
 * Extensions can show notifications to users
 */

import { Disposable } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';

/**
 * Notification severity
 */
export const NotificationSeverity = {
  Info: 'info',
  Warning: 'warning',
  Error: 'error',
  Progress: 'progress'
};

/**
 * Notification class
 */
export class Notification {
  constructor(options) {
    this.id = options.id || `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.message = options.message || '';
    this.severity = options.severity || NotificationSeverity.Info;
    this.source = options.source || null;
    this.actions = options.actions || [];
    this.progress = options.progress || null;
    this.closable = options.closable !== false;
    this.timeout = options.timeout || 0;  // 0 = no auto-close
    this.timestamp = Date.now();
    this._disposed = false;
    this._onDidClose = new EventEmitter();
  }

  /**
   * Close the notification
   */
  close() {
    if (this._disposed) return;
    this._disposed = true;
    this._onDidClose.fire(this);
  }

  /**
   * Update notification content
   * @param {string} message - New message
   * @param {number} progress - Progress value (0-100)
   */
  update(message, progress) {
    this.message = message;
    if (progress !== undefined) {
      this.progress = progress;
    }
  }

  /**
   * Check if disposed
   */
  get disposed() {
    return this._disposed;
  }

  /**
   * Event: Notification closed
   */
  get onDidClose() {
    return this._onDidClose.event;
  }

  /**
   * Dispose
   */
  dispose() {
    this.close();
    this._onDidClose.dispose();
  }
}

/**
 * NotificationRegistry - Singleton managing all notifications
 */
class NotificationRegistryClass {
  constructor() {
    this._notifications = [];
    this._maxNotifications = 5;
    this._onDidAddNotification = new EventEmitter();
    this._onDidRemoveNotification = new EventEmitter();
  }

  /**
   * Show a notification
   * @param {object} options - Notification options
   * @returns {Notification}
   */
  show(options) {
    const notification = new Notification(options);

    // Add to list
    this._notifications.push(notification);

    // Limit max notifications
    while (this._notifications.length > this._maxNotifications) {
      const oldest = this._notifications[0];
      this.close(oldest.id);
    }

    this._fireDidAddNotification(notification);

    // Auto-close after timeout
    if (notification.timeout > 0) {
      setTimeout(() => {
        if (!notification.disposed) {
          this.close(notification.id);
        }
      }, notification.timeout);
    }

    // Listen for close event
    notification.onDidClose((n) => {
      this._removeNotification(n);
    });

    return notification;
  }

  /**
   * Show info notification
   * @param {string} message
   * @param {object} options
   * @returns {Notification}
   */
  info(message, options = {}) {
    return this.show({ ...options, message, severity: NotificationSeverity.Info });
  }

  /**
   * Show warning notification
   * @param {string} message
   * @param {object} options
   * @returns {Notification}
   */
  warning(message, options = {}) {
    return this.show({ ...options, message, severity: NotificationSeverity.Warning });
  }

  /**
   * Show error notification
   * @param {string} message
   * @param {object} options
   * @returns {Notification}
   */
  error(message, options = {}) {
    return this.show({ ...options, message, severity: NotificationSeverity.Error });
  }

  /**
   * Show progress notification
   * @param {string} message
   * @param {object} options
   * @returns {Notification}
   */
  progress(message, options = {}) {
    return this.show({
      ...options,
      message,
      severity: NotificationSeverity.Progress,
      timeout: 0,
      closable: false
    });
  }

  /**
   * Close a notification by ID
   * @param {string} id
   */
  close(id) {
    const notification = this._notifications.find(n => n.id === id);
    if (notification) {
      notification.close();
    }
  }

  /**
   * Remove notification from list (internal)
   * @private
   */
  _removeNotification(notification) {
    const index = this._notifications.indexOf(notification);
    if (index > -1) {
      this._notifications.splice(index, 1);
      this._fireDidRemoveNotification(notification);
    }
  }

  /**
   * Get all notifications
   * @returns {Notification[]}
   */
  getNotifications() {
    return [...this._notifications];
  }

  /**
   * Get notifications by severity
   * @param {string} severity
   * @returns {Notification[]}
   */
  getNotificationsBySeverity(severity) {
    return this._notifications.filter(n => n.severity === severity);
  }

  /**
   * Clear all notifications
   */
  clear() {
    for (const notification of this._notifications) {
      notification.close();
    }
    this._notifications = [];
  }

  /**
   * Event: Notification added
   */
  get onDidAddNotification() {
    return this._onDidAddNotification.event;
  }

  /**
   * Event: Notification removed
   */
  get onDidRemoveNotification() {
    return this._onDidRemoveNotification.event;
  }

  /**
   * Fire add event
   * @private
   */
  _fireDidAddNotification(notification) {
    this._onDidAddNotification.fire(notification);
  }

  /**
   * Fire remove event
   * @private
   */
  _fireDidRemoveNotification(notification) {
    this._onDidRemoveNotification.fire(notification);
  }

  /**
   * Dispose the registry
   */
  dispose() {
    this.clear();
    this._onDidAddNotification.dispose();
    this._onDidRemoveNotification.dispose();
  }
}

// Export singleton instance
export const NotificationRegistry = new NotificationRegistryClass();

export default NotificationRegistry;