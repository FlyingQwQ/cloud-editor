/**
 * Diagnostics API - Provides diagnostic collection for extensions
 * Used for linting, error reporting, and code analysis
 */

import { Disposable, DisposableStore } from '../core/Disposable';
import { EventEmitter } from '../core/EventEmitter';
import { Diagnostic, DiagnosticSeverity, Range } from './Types';

/**
 * DiagnosticCollection class - Manages diagnostics for a source
 */
export class DiagnosticCollection {
  constructor(name) {
    this._name = name;
    this._diagnostics = new Map(); // uri -> Diagnostic[]
    this._onDidChange = new EventEmitter();
    this._disposed = false;
    this._monaco = null;
  }

  /**
   * Collection name
   */
  get name() {
    return this._name;
  }

  /**
   * Set Monaco instance
   */
  setMonaco(monaco) {
    this._monaco = monaco;
  }

  /**
   * Set diagnostics for a URI
   * @param {string|Uri} uri - Document URI
   * @param {Diagnostic[]} diagnostics - Array of diagnostics
   */
  set(uri, diagnostics) {
    if (this._disposed) return;

    const uriString = typeof uri === 'string' ? uri : uri.toString();
    this._diagnostics.set(uriString, diagnostics);

    // Update Monaco markers
    this._updateMonacoMarkers(uriString, diagnostics);

    this._fireDidChange();
  }

  /**
   * Get diagnostics for a URI
   * @param {string|Uri} uri - Document URI
   * @returns {Diagnostic[]|undefined}
   */
  get(uri) {
    const uriString = typeof uri === 'string' ? uri : uri.toString();
    return this._diagnostics.get(uriString);
  }

  /**
   * Check if URI has diagnostics
   * @param {string|Uri} uri - Document URI
   * @returns {boolean}
   */
  has(uri) {
    const uriString = typeof uri === 'string' ? uri : uri.toString();
    return this._diagnostics.has(uriString);
  }

  /**
   * Delete diagnostics for a URI
   * @param {string|Uri} uri - Document URI
   */
  delete(uri) {
    if (this._disposed) return;

    const uriString = typeof uri === 'string' ? uri : uri.toString();
    this._diagnostics.delete(uriString);

    // Clear Monaco markers
    this._clearMonacoMarkers(uriString);

    this._fireDidChange();
  }

  /**
   * Clear all diagnostics
   */
  clear() {
    if (this._disposed) return;

    // Clear all Monaco markers
    for (const uri of this._diagnostics.keys()) {
      this._clearMonacoMarkers(uri);
    }

    this._diagnostics.clear();
    this._fireDidChange();
  }

  /**
   * Iterate over all diagnostics
   * @param {function} callback - Callback(uri, diagnostics)
   */
  forEach(callback) {
    for (const [uri, diagnostics] of this._diagnostics) {
      callback(uri, diagnostics);
    }
  }

  /**
   * Get all URIs with diagnostics
   * @returns {string[]}
   */
  uris() {
    return Array.from(this._diagnostics.keys());
  }

  /**
   * Get number of URIs with diagnostics
   */
  get size() {
    return this._diagnostics.size;
  }

  /**
   * Get all diagnostics across all URIs
   * @returns {Array<{uri: string, diagnostics: Diagnostic[]}>}
   */
  getAll() {
    const result = [];
    for (const [uri, diagnostics] of this._diagnostics) {
      result.push({ uri, diagnostics });
    }
    return result;
  }

  /**
   * Event: Diagnostics changed
   */
  get onDidChange() {
    return this._onDidChange.event;
  }

  /**
   * Dispose the collection
   */
  dispose() {
    if (this._disposed) return;

    this._disposed = true;
    this.clear();
    this._onDidChange.dispose();
  }

  /**
   * Update Monaco markers
   * @private
   */
  _updateMonacoMarkers(uriString, diagnostics) {
    if (!this._monaco) return;

    try {
      const uri = this._monaco.Uri.parse(uriString);
      const model = this._monaco.editor.getModel(uri);

      if (model) {
        const markers = diagnostics.map(d => this._diagnosticToMonaco(d));
        this._monaco.editor.setModelMarkers(model, this._name, markers);
      }
    } catch (e) {
      console.error('Error updating Monaco markers:', e);
    }
  }

  /**
   * Clear Monaco markers for a URI
   * @private
   */
  _clearMonacoMarkers(uriString) {
    if (!this._monaco) return;

    try {
      const uri = this._monaco.Uri.parse(uriString);
      const model = this._monaco.editor.getModel(uri);

      if (model) {
        this._monaco.editor.setModelMarkers(model, this._name, []);
      }
    } catch (e) {
      console.error('Error clearing Monaco markers:', e);
    }
  }

  /**
   * Convert diagnostic to Monaco marker
   * @private
   */
  _diagnosticToMonaco(diagnostic) {
    const severityMap = {
      [DiagnosticSeverity.Error]: 8,      // MarkerSeverity.Error
      [DiagnosticSeverity.Warning]: 4,    // MarkerSeverity.Warning
      [DiagnosticSeverity.Information]: 2, // MarkerSeverity.Info
      [DiagnosticSeverity.Hint]: 1        // MarkerSeverity.Hint
    };

    return {
      severity: severityMap[diagnostic.severity] || 8,
      message: diagnostic.message,
      startLineNumber: diagnostic.range.start.line + 1,
      startColumn: diagnostic.range.start.character + 1,
      endLineNumber: diagnostic.range.end.line + 1,
      endColumn: diagnostic.range.end.character + 1,
      source: diagnostic.source || this._name,
      code: diagnostic.code?.toString(),
      relatedInformation: diagnostic.relatedInformation?.map(ri => ({
        resource: this._monaco?.Uri.parse(ri.location.uri.toString()),
        message: ri.message,
        startLineNumber: ri.location.range.start.line + 1,
        startColumn: ri.location.range.start.character + 1,
        endLineNumber: ri.location.range.end.line + 1,
        endColumn: ri.location.range.end.character + 1
      })),
      tags: diagnostic.tags
    };
  }

  /**
   * Fire change event
   * @private
   */
  _fireDidChange() {
    this._onDidChange.fire(this);
  }
}

/**
 * DiagnosticsAPI - Manages diagnostic collections
 */
class DiagnosticsAPI {
  constructor() {
    this._collections = new Map();
    this._monaco = null;
    this._onDidChangeDiagnostics = new EventEmitter();
  }

  /**
   * Initialize with Monaco
   */
  initialize(monaco) {
    this._monaco = monaco;
  }

  /**
   * Create a diagnostic collection
   * @param {string} name - Collection name
   * @returns {DiagnosticCollection}
   */
  createDiagnosticCollection(name) {
    const collection = new DiagnosticCollection(name);
    collection.setMonaco(this._monaco);

    this._collections.set(name, collection);

    // Forward change events
    const disposable = collection.onDidChange(() => {
      this._fireDidChangeDiagnostics(collection);
    });

    // Return a wrapped collection that removes itself on dispose
    const wrappedCollection = new Proxy(collection, {
      get(target, prop) {
        if (prop === 'dispose') {
          return () => {
            disposable.dispose();
            target.dispose();
            this._collections.delete(name);
          };
        }
        return target[prop];
      }
    });

    return wrappedCollection;
  }

  /**
   * Get a diagnostic collection by name
   * @param {string} name
   * @returns {DiagnosticCollection|undefined}
   */
  getCollection(name) {
    return this._collections.get(name);
  }

  /**
   * Get all collections
   * @returns {DiagnosticCollection[]}
   */
  getCollections() {
    return Array.from(this._collections.values());
  }

  /**
   * Get all diagnostics for a URI across all collections
   * @param {string|Uri} uri
   * @returns {Diagnostic[]}
   */
  getDiagnostics(uri) {
    const uriString = typeof uri === 'string' ? uri : uri.toString();
    const diagnostics = [];

    for (const collection of this._collections.values()) {
      const diags = collection.get(uriString);
      if (diags) {
        diagnostics.push(...diags);
      }
    }

    return diagnostics;
  }

  /**
   * Get all diagnostics across all URIs and collections
   * @returns {Array<{uri: string, diagnostics: Diagnostic[]}>}
   */
  getAllDiagnostics() {
    const result = new Map();

    for (const collection of this._collections.values()) {
      for (const { uri, diagnostics } of collection.getAll()) {
        if (!result.has(uri)) {
          result.set(uri, []);
        }
        result.get(uri).push(...diagnostics);
      }
    }

    return Array.from(result.entries()).map(([uri, diagnostics]) => ({
      uri,
      diagnostics
    }));
  }

  /**
   * Event: Diagnostics changed
   */
  get onDidChangeDiagnostics() {
    return this._onDidChangeDiagnostics.event;
  }

  /**
   * Fire diagnostics change event
   * @private
   */
  _fireDidChangeDiagnostics(collection) {
    this._onDidChangeDiagnostics.fire({
      collection,
      uris: collection.uris()
    });
  }

  /**
   * Dispose all collections
   */
  dispose() {
    for (const collection of this._collections.values()) {
      collection.dispose();
    }
    this._collections.clear();
    this._onDidChangeDiagnostics.dispose();
  }
}

// Export singleton instance
export const diagnosticsAPI = new DiagnosticsAPI();

export default DiagnosticsAPI;
