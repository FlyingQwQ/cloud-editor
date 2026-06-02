/**
 * CancellationToken - Pattern for cancelling async operations
 * Following VSCode's CancellationToken pattern
 */

import { Disposable } from './Disposable';
import { EventEmitter } from './EventEmitter';

/**
 * CancellationToken - Represents a cancellation token
 */
export class CancellationToken {
  constructor() {
    this._isCancellationRequested = false;
    this._onCancellationRequested = new EventEmitter();
  }

  /**
   * Check if cancellation has been requested
   */
  get isCancellationRequested() {
    return this._isCancellationRequested;
  }

  /**
   * Event that fires when cancellation is requested
   */
  get onCancellationRequested() {
    return this._onCancellationRequested.event;
  }

  /**
   * Request cancellation
   * @private
   */
  _cancel() {
    if (!this._isCancellationRequested) {
      this._isCancellationRequested = true;
      this._onCancellationRequested.fire(this);
    }
  }

  /**
   * Dispose the token
   * @private
   */
  _dispose() {
    this._onCancellationRequested.dispose();
  }

  /**
   * Get a token that is never cancelled
   */
  static get None() {
    return new NoneCancellationToken();
  }

  /**
   * Create a cancelled token
   */
  static cancelled() {
    const token = new CancellationToken();
    token._isCancellationRequested = true;
    return token;
  }
}

/**
 * NoneCancellationToken - A token that can never be cancelled
 */
class NoneCancellationToken extends CancellationToken {
  constructor() {
    super();
    this._isCancellationRequested = false;
  }

  get onCancellationRequested() {
    // Return an event that never fires
    return () => Disposable.empty();
  }

  _cancel() {
    // Do nothing - this token cannot be cancelled
  }
}

// Singleton for None token
const noneToken = new NoneCancellationToken();

/**
 * CancellationTokenSource - Creates and controls cancellation tokens
 */
export class CancellationTokenSource {
  constructor(parent) {
    this._token = new CancellationToken();
    this._parentListener = undefined;
    this._disposed = false;

    // Link to parent token if provided
    if (parent) {
      this._parentListener = parent.onCancellationRequested(() => {
        this.cancel();
      });
    }
  }

  /**
   * Get the token
   */
  get token() {
    return this._token;
  }

  /**
   * Request cancellation
   */
  cancel() {
    if (!this._disposed) {
      this._token._cancel();
    }
  }

  /**
   * Dispose the source and token
   */
  dispose() {
    if (!this._disposed) {
      this._disposed = true;
      if (this._parentListener) {
        this._parentListener.dispose();
        this._parentListener = undefined;
      }
      this._token._dispose();
    }
  }
}

/**
 * CancelError - Error thrown when an operation is cancelled
 */
export class CancelError extends Error {
  constructor(message = 'Operation was cancelled') {
    super(message);
    this.name = 'CancelError';
  }
}

/**
 * Utility to check if an error is a cancellation error
 */
export function isCancelError(error) {
  return error instanceof CancelError ||
         error?.name === 'CancelError' ||
         error?.name === 'AbortError';
}

/**
 * Create a promise that can be cancelled
 * @param {function(CancellationToken): Promise<T>} executor
 * @returns {{ promise: Promise<T>, cancel: function() }}
 */
export function cancellablePromise(executor) {
  const source = new CancellationTokenSource();

  const promise = executor(source.token).finally(() => {
    source.dispose();
  });

  return {
    promise,
    cancel: () => source.cancel()
  };
}

/**
 * Race a promise against cancellation
 * @param {Promise<T>} promise
 * @param {CancellationToken} token
 * @returns {Promise<T>}
 */
export async function raceCancellation(promise, token) {
  if (!token || !token.isCancellationRequested === false) {
    return promise;
  }

  return new Promise((resolve, reject) => {
    const disposable = token.onCancellationRequested(() => {
      disposable.dispose();
      reject(new CancelError());
    });

    promise
      .then((result) => {
        disposable.dispose();
        resolve(result);
      })
      .catch((error) => {
        disposable.dispose();
        reject(error);
      });
  });
}

/**
 * Timeout with cancellation support
 * @param {number} ms - Timeout in milliseconds
 * @param {CancellationToken} [token] - Optional cancellation token
 * @returns {Promise<void>}
 */
export async function timeout(ms, token) {
  return new Promise((resolve, reject) => {
    const handle = setTimeout(() => {
      disposable.dispose();
      resolve();
    }, ms);

    let disposable;
    if (token) {
      disposable = token.onCancellationRequested(() => {
        clearTimeout(handle);
        reject(new CancelError());
      });
    } else {
      disposable = Disposable.empty();
    }
  });
}

export default {
  CancellationToken,
  CancellationTokenSource,
  CancelError,
  isCancelError,
  cancellablePromise,
  raceCancellation,
  timeout
};
