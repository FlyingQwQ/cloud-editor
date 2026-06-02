/**
 * Disposable - Resource cleanup utility
 * Implements the Disposable pattern for proper resource management
 */

export class Disposable {
  constructor(callback) {
    this._callback = callback;
    this._disposed = false;
  }

  /**
   * Dispose the resource
   */
  dispose() {
    if (this._disposed) {
      return;
    }
    this._disposed = true;
    if (this._callback) {
      this._callback();
    }
  }

  /**
   * Check if already disposed
   */
  get isDisposed() {
    return this._disposed;
  }

  /**
   * Create a disposable from multiple disposables
   * Returns a composite disposable that disposes all when disposed
   */
  static from(...disposables) {
    return new Disposable(() => {
      for (const disposable of disposables) {
        if (disposable && typeof disposable.dispose === 'function') {
          disposable.dispose();
        }
      }
    });
  }

  /**
   * Create a no-op disposable
   */
  static empty() {
    return new Disposable(() => {});
  }
}

/**
 * DisposableStore - Collect disposables and dispose all at once
 */
export class DisposableStore {
  constructor() {
    this._disposables = [];
    this._disposed = false;
  }

  /**
   * Add a disposable to the store
   * Returns the disposable for chaining
   */
  add(disposable) {
    if (this._disposed) {
      disposable.dispose();
    } else {
      this._disposables.push(disposable);
    }
    return disposable;
  }

  /**
   * Add a callback as a disposable
   */
  addCallback(callback) {
    return this.add(new Disposable(callback));
  }

  /**
   * Dispose all disposables
   */
  dispose() {
    if (this._disposed) {
      return;
    }
    this._disposed = true;
    const disposables = this._disposables;
    this._disposables = [];
    for (const disposable of disposables) {
      disposable.dispose();
    }
  }

  /**
   * Check if disposed
   */
  get isDisposed() {
    return this._disposed;
  }

  /**
   * Get count of disposables
   */
  get size() {
    return this._disposables.length;
  }
}

export default Disposable;
