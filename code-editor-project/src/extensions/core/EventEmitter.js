/**
 * EventEmitter - A simple event emitter for the extension system
 * Following VSCode's Event pattern
 */

import { Disposable } from './Disposable';

/**
 * EventEmitter - Allows emitting events that listeners can subscribe to
 * @template T
 */
export class EventEmitter {
  constructor() {
    this._listeners = [];
    this._disposed = false;
  }

  /**
   * Get the event object for subscribing
   * The event is a function that can be called to subscribe
   * @returns {Function}
   */
  get event() {
    const self = this;

    /**
     * Subscribe to the event
     * @param {Function} listener - The listener function
     * @param {any} [thisArgs] - Optional this context for the listener
     * @param {Disposable[]} [disposables] - Optional array to add the disposable to
     * @returns {Disposable}
     */
    const eventFn = function(listener, thisArgs, disposables) {
      if (self._disposed) {
        return Disposable.empty();
      }

      const wrappedListener = thisArgs ? listener.bind(thisArgs) : listener;
      self._listeners.push(wrappedListener);

      const disposable = new Disposable(() => {
        const index = self._listeners.indexOf(wrappedListener);
        if (index > -1) {
          self._listeners.splice(index, 1);
        }
      });

      if (disposables && Array.isArray(disposables)) {
        disposables.push(disposable);
      }

      return disposable;
    };

    return eventFn;
  }

  /**
   * Fire the event with data
   * @param {T} data - The event data
   */
  fire(data) {
    if (this._disposed) {
      return;
    }

    // Create a copy of listeners to prevent issues if listeners modify the array
    const listeners = this._listeners.slice();

    for (const listener of listeners) {
      try {
        listener(data);
      } catch (error) {
        console.error('Error in event listener:', error);
      }
    }
  }

  /**
   * Fire the event asynchronously
   * @param {T} data - The event data
   * @returns {Promise<void>}
   */
  async fireAsync(data) {
    if (this._disposed) {
      return;
    }

    const listeners = this._listeners.slice();

    for (const listener of listeners) {
      try {
        await listener(data);
      } catch (error) {
        console.error('Error in async event listener:', error);
      }
    }
  }

  /**
   * Check if there are any listeners
   * @returns {boolean}
   */
  hasListeners() {
    return this._listeners.length > 0;
  }

  /**
   * Get the number of listeners
   * @returns {number}
   */
  get listenerCount() {
    return this._listeners.length;
  }

  /**
   * Dispose the emitter and clear all listeners
   */
  dispose() {
    if (this._disposed) {
      return;
    }

    this._disposed = true;
    this._listeners = [];
  }
}

/**
 * Creates an Event that only fires once
 * @template T
 * @param {Function} event - The source event
 * @returns {Function}
 */
export function once(event) {
  return function(listener, thisArgs, disposables) {
    let didFire = false;
    let result = undefined;

    const disposable = event(function(e) {
      if (didFire) {
        return;
      }
      didFire = true;
      disposable.dispose();
      result = listener.call(thisArgs, e);
    });

    if (disposables && Array.isArray(disposables)) {
      disposables.push(disposable);
    }

    return disposable;
  };
}

/**
 * Creates an Event that debounces firing
 * @template T
 * @param {Function} event - The source event
 * @param {number} delay - The debounce delay in milliseconds
 * @param {boolean} [leading] - Whether to fire on the leading edge
 * @returns {Function}
 */
export function debounce(event, delay, leading = false) {
  return function(listener, thisArgs, disposables) {
    let lastEvent = undefined;
    let timeout = null;
    let hasFired = false;

    const fire = () => {
      timeout = null;
      if (hasFired) {
        listener.call(thisArgs, lastEvent);
      }
    };

    const disposable = event(function(e) {
      lastEvent = e;
      hasFired = true;

      if (leading && !timeout) {
        listener.call(thisArgs, e);
        hasFired = false;
      }

      if (timeout) {
        clearTimeout(timeout);
      }
      timeout = setTimeout(fire, delay);
    });

    if (disposables && Array.isArray(disposables)) {
      disposables.push(disposable);
    }

    return disposable;
  };
}

/**
 * Creates an Event that only fires when the filter returns true
 * @template T
 * @param {Function} event - The source event
 * @param {Function} filterFn - The filter function
 * @returns {Function}
 */
export function filter(event, filterFn) {
  return function(listener, thisArgs, disposables) {
    return event(function(e) {
      if (filterFn(e)) {
        listener.call(thisArgs, e);
      }
    }, undefined, disposables);
  };
}

/**
 * Creates an Event that maps the data
 * @template T, R
 * @param {Function} event - The source event
 * @param {Function} mapFn - The map function
 * @returns {Function}
 */
export function map(event, mapFn) {
  return function(listener, thisArgs, disposables) {
    return event(function(e) {
      listener.call(thisArgs, mapFn(e));
    }, undefined, disposables);
  };
}

/**
 * Creates an Event that combines multiple events
 * @template T
 * @param {...Function} events - The events to combine
 * @returns {Function}
 */
export function any(...events) {
  return function(listener, thisArgs, disposables) {
    const disposables_ = [];

    for (const evt of events) {
      disposables_.push(evt(function(e) {
        listener.call(thisArgs, e);
      }));
    }

    const result = new Disposable(function() {
      for (const d of disposables_) {
        d.dispose();
      }
    });

    if (disposables && Array.isArray(disposables)) {
      disposables.push(result);
    }

    return result;
  };
}

export default EventEmitter;
