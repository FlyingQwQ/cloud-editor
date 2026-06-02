/**
 * ProgressRegistry - Manages progress indicators
 * Extensions can show progress for long-running operations
 */

import { Disposable } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';
import { CancellationToken, CancellationTokenSource } from '../core/CancellationToken';

/**
 * Progress location
 */
export const ProgressLocation = {
  WINDOW: 'window',        // Global window progress
  VIEW: 'view',           // Specific view progress
  PANEL: 'panel',         // Panel area progress
  STATUS_BAR: 'statusBar' // Status bar progress
};

/**
 * Progress class
 */
export class Progress {
  constructor(options) {
    this.id = `progress-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.location = options.location || ProgressLocation.WINDOW;
    this.title = options.title || '';
    this.cancellable = options.cancellable || false;
    this._progress = 0;
    this._message = '';
    this._total = options.total || 100;
    this._disposed = false;
    this._onDidChange = new EventEmitter();
    this._onDidCancel = new EventEmitter();
    this._cancellationTokenSource = new CancellationTokenSource();
  }

  /**
   * Report progress
   * @param {object|number} value - Progress value or object with increment/message
   */
  report(value) {
    if (typeof value === 'object') {
      if (value.increment !== undefined) {
        this._progress = Math.min(this._total, this._progress + value.increment);
      }
      if (value.message !== undefined) {
        this._message = value.message;
      }
    } else {
      this._progress = Math.min(this._total, Math.max(0, value));
    }
    this._fireDidChange();
  }

  /**
   * Cancel the progress
   */
  cancel() {
    if (this.cancellable && !this._cancellationTokenSource.token.isCancellationRequested) {
      this._cancellationTokenSource.cancel();
      this._fireDidCancel();
    }
  }

  /**
   * Get current progress value
   */
  get progress() {
    return this._progress;
  }

  /**
   * Get progress percentage (0-100)
   */
  get percentage() {
    return Math.round((this._progress / this._total) * 100);
  }

  /**
   * Get current message
   */
  get message() {
    return this._message;
  }

  /**
   * Get cancellation token
   */
  get token() {
    return this._cancellationTokenSource.token;
  }

  /**
   * Check if cancelled
   */
  get cancelled() {
    return this._cancellationTokenSource.token.isCancellationRequested;
  }

  /**
   * Complete the progress
   */
  complete() {
    this._progress = this._total;
    this._fireDidChange();
  }

  /**
   * Dispose the progress
   */
  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this._cancellationTokenSource.dispose();
    this._onDidChange.dispose();
    this._onDidCancel.dispose();
  }

  /**
   * Event: Progress changed
   */
  get onDidChange() {
    return this._onDidChange.event;
  }

  /**
   * Event: Progress cancelled
   */
  get onDidCancel() {
    return this._onDidCancel.event;
  }

  /**
   * Fire change event
   * @private
   */
  _fireDidChange() {
    this._onDidChange.fire({
      progress: this._progress,
      percentage: this.percentage,
      message: this._message
    });
  }

  /**
   * Fire cancel event
   * @private
   */
  _fireDidCancel() {
    this._onDidCancel.fire();
  }
}

/**
 * ProgressRegistry - Singleton managing all progress indicators
 */
class ProgressRegistryClass {
  constructor() {
    this._progressItems = new Map();
    this._onDidAddProgress = new EventEmitter();
    this._onDidRemoveProgress = new EventEmitter();
  }

  /**
   * Run a task with progress
   * @param {object} options - Progress options
   * @param {function} task - Task function (progress, token) => Promise
   * @returns {Promise}
   */
  async withProgress(options, task) {
    const progress = new Progress(options);
    this._progressItems.set(progress.id, progress);
    this._fireDidAddProgress(progress);

    try {
      const result = await task(progress, progress.token);
      return result;
    } catch (error) {
      if (error instanceof Error && error.name === 'CancelError') {
        // Task was cancelled
        console.log('Progress task cancelled:', progress.title);
      } else {
        throw error;
      }
    } finally {
      this._progressItems.delete(progress.id);
      progress.dispose();
      this._fireDidRemoveProgress(progress);
    }
  }

  /**
   * Create a progress indicator (without task)
   * @param {object} options - Progress options
   * @returns {Progress}
   */
  createProgress(options) {
    const progress = new Progress(options);
    this._progressItems.set(progress.id, progress);
    this._fireDidAddProgress(progress);

    // Auto-cleanup when disposed
    progress.onDidChange(() => {
      if (progress.progress >= progress._total) {
        setTimeout(() => {
          this._progressItems.delete(progress.id);
          progress.dispose();
          this._fireDidRemoveProgress(progress);
        }, 500);
      }
    });

    return progress;
  }

  /**
   * Get progress items
   * @param {string} location - Filter by location
   * @returns {Progress[]}
   */
  getProgressItems(location) {
    const items = Array.from(this._progressItems.values());
    if (location) {
      return items.filter(p => p.location === location);
    }
    return items;
  }

  /**
   * Get window progress items
   * @returns {Progress[]}
   */
  getWindowProgress() {
    return this.getProgressItems(ProgressLocation.WINDOW);
  }

  /**
   * Get status bar progress items
   * @returns {Progress[]}
   */
  getStatusBarProgress() {
    return this.getProgressItems(ProgressLocation.STATUS_BAR);
  }

  /**
   * Cancel all progress items
   */
  cancelAll() {
    for (const progress of this._progressItems.values()) {
      if (progress.cancellable) {
        progress.cancel();
      }
    }
  }

  /**
   * Event: Progress added
   */
  get onDidAddProgress() {
    return this._onDidAddProgress.event;
  }

  /**
   * Event: Progress removed
   */
  get onDidRemoveProgress() {
    return this._onDidRemoveProgress.event;
  }

  /**
   * Fire add event
   * @private
   */
  _fireDidAddProgress(progress) {
    this._onDidAddProgress.fire(progress);
  }

  /**
   * Fire remove event
   * @private
   */
  _fireDidRemoveProgress(progress) {
    this._onDidRemoveProgress.fire(progress);
  }

  /**
   * Clear all progress items
   */
  clear() {
    for (const progress of this._progressItems.values()) {
      progress.dispose();
    }
    this._progressItems.clear();
  }

  /**
   * Dispose the registry
   */
  dispose() {
    this.clear();
    this._onDidAddProgress.dispose();
    this._onDidRemoveProgress.dispose();
  }
}

// Export singleton instance
export const ProgressRegistry = new ProgressRegistryClass();

export default ProgressRegistry;