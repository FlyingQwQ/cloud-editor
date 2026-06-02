/**
 * Core Types for Extension API
 * Following VSCode's type definitions for consistency
 */

/**
 * Position class - Represents a line and character position in a document
 */
export class Position {
  constructor(line, character) {
    if (typeof line !== 'number' || typeof character !== 'number') {
      throw new Error('Position requires line and character as numbers');
    }
    this.line = Math.max(0, line);
    this.character = Math.max(0, character);
  }

  /**
   * Check if this position is before another position
   */
  isBefore(other) {
    if (this.line < other.line) return true;
    if (this.line === other.line) return this.character < other.character;
    return false;
  }

  /**
   * Check if this position is before or equal to another position
   */
  isBeforeOrEqual(other) {
    if (this.line < other.line) return true;
    if (this.line === other.line) return this.character <= other.character;
    return false;
  }

  /**
   * Check if this position is after another position
   */
  isAfter(other) {
    return !this.isBeforeOrEqual(other);
  }

  /**
   * Check if this position is after or equal to another position
   */
  isAfterOrEqual(other) {
    return !this.isBefore(other);
  }

  /**
   * Check if this position equals another position
   */
  isEqual(other) {
    return this.line === other.line && this.character === other.character;
  }

  /**
   * Compare to another position
   * Returns: -1 if this < other, 0 if equal, 1 if this > other
   */
  compareTo(other) {
    if (this.line < other.line) return -1;
    if (this.line > other.line) return 1;
    if (this.character < other.character) return -1;
    if (this.character > other.character) return 1;
    return 0;
  }

  /**
   * Create a new position with offset
   */
  translate(lineDelta = 0, characterDelta = 0) {
    return new Position(
      Math.max(0, this.line + lineDelta),
      Math.max(0, this.character + characterDelta)
    );
  }

  /**
   * Create a new position with specific line/character
   */
  with(line = this.line, character = this.character) {
    if (line === this.line && character === this.character) {
      return this;
    }
    return new Position(line, character);
  }

  /**
   * Convert to Monaco position
   */
  toMonaco() {
    return {
      lineNumber: this.line + 1,
      column: this.character + 1
    };
  }

  /**
   * Create from Monaco position
   */
  static fromMonaco(monacoPosition) {
    return new Position(
      monacoPosition.lineNumber - 1,
      monacoPosition.column - 1
    );
  }

  toString() {
    return `(${this.line},${this.character})`;
  }

  toJSON() {
    return { line: this.line, character: this.character };
  }
}

/**
 * Range class - Represents a range in a document
 */
export class Range {
  constructor(startLine, startCharacter, endLine, endCharacter) {
    if (startLine instanceof Position && (startCharacter instanceof Position || endLine === undefined)) {
      // Range(start: Position, end: Position)
      this.start = startLine;
      this.end = startCharacter || startLine;
    } else if (startLine instanceof Position && typeof startCharacter === 'number') {
      // Range(start: Position, endLine: number, endCharacter: number)
      this.start = startLine;
      this.end = new Position(startCharacter, endLine);
    } else {
      // Range(startLine: number, startCharacter: number, endLine: number, endCharacter: number)
      this.start = new Position(startLine, startCharacter);
      this.end = new Position(endLine, endCharacter);
    }
  }

  /**
   * Check if range is empty (start equals end)
   */
  get isEmpty() {
    return this.start.isEqual(this.end);
  }

  /**
   * Check if range is on a single line
   */
  get isSingleLine() {
    return this.start.line === this.end.line;
  }

  /**
   * Check if this range contains a position or range
   */
  contains(positionOrRange) {
    if (positionOrRange instanceof Position) {
      return this.start.isBeforeOrEqual(positionOrRange) &&
             this.end.isAfterOrEqual(positionOrRange);
    }
    if (positionOrRange instanceof Range) {
      return this.contains(positionOrRange.start) &&
             this.contains(positionOrRange.end);
    }
    return false;
  }

  /**
   * Check if this range intersects another range
   */
  intersects(other) {
    return this.start.isBefore(other.end) && this.end.isAfter(other.start);
  }

  /**
   * Get the union of this range with another
   */
  union(other) {
    const start = this.start.isBefore(other.start) ? this.start : other.start;
    const end = this.end.isAfter(other.end) ? this.end : other.end;
    return new Range(start, end);
  }

  /**
   * Get the intersection of this range with another
   */
  intersection(other) {
    if (!this.intersects(other)) return null;
    const start = this.start.isAfter(other.start) ? this.start : other.start;
    const end = this.end.isBefore(other.end) ? this.end : other.end;
    return new Range(start, end);
  }

  /**
   * Create a new range with offset
   */
  with(start = this.start, end = this.end) {
    if (start.isEqual(this.start) && end.isEqual(this.end)) {
      return this;
    }
    return new Range(start, end);
  }

  /**
   * Convert to Monaco range
   */
  toMonaco() {
    const start = this.start.toMonaco();
    const end = this.end.toMonaco();
    return {
      startLineNumber: start.lineNumber,
      startColumn: start.column,
      endLineNumber: end.lineNumber,
      endColumn: end.column
    };
  }

  /**
   * Create from Monaco range
   */
  static fromMonaco(monacoRange) {
    return new Range(
      monacoRange.startLineNumber - 1,
      monacoRange.startColumn - 1,
      monacoRange.endLineNumber - 1,
      monacoRange.endColumn - 1
    );
  }

  toString() {
    return `[${this.start}..${this.end}]`;
  }

  toJSON() {
    return { start: this.start.toJSON(), end: this.end.toJSON() };
  }
}

/**
 * Selection class - Represents a text selection
 */
export class Selection extends Range {
  constructor(anchorLine, anchorCharacter, activeLine, activeCharacter) {
    let anchor, active;

    if (anchorLine instanceof Position) {
      if (anchorCharacter instanceof Position) {
        anchor = anchorLine;
        active = anchorCharacter;
      } else {
        anchor = anchorLine;
        active = new Position(anchorCharacter, activeLine);
      }
    } else {
      anchor = new Position(anchorLine, anchorCharacter);
      active = new Position(activeLine, activeCharacter);
    }

    const start = anchor.isBefore(active) ? anchor : active;
    const end = anchor.isBefore(active) ? active : anchor;

    super(start, end);

    this.anchor = anchor;
    this.active = active;
  }

  /**
   * Check if selection is reversed (active before anchor)
   */
  get isReversed() {
    return this.active.isBefore(this.anchor);
  }

  /**
   * Create a new selection with different positions
   */
  with(anchor = this.anchor, active = this.active) {
    if (anchor.isEqual(this.anchor) && active.isEqual(this.active)) {
      return this;
    }
    return new Selection(anchor, active);
  }

  toMonaco() {
    return {
      selectionStartLineNumber: this.anchor.line + 1,
      selectionStartColumn: this.anchor.character + 1,
      positionLineNumber: this.active.line + 1,
      positionColumn: this.active.character + 1
    };
  }

  static fromMonaco(monacoSelection) {
    return new Selection(
      monacoSelection.selectionStartLineNumber - 1,
      monacoSelection.selectionStartColumn - 1,
      monacoSelection.positionLineNumber - 1,
      monacoSelection.positionColumn - 1
    );
  }
}

/**
 * Uri class - Represents a Uniform Resource Identifier
 */
export class Uri {
  constructor(scheme, authority, path, query, fragment) {
    this.scheme = scheme || 'file';
    this.authority = authority || '';
    this.path = path || '';
    this.query = query || '';
    this.fragment = fragment || '';
  }

  /**
   * Get the file system path
   */
  get fsPath() {
    if (this.scheme !== 'file') {
      return this.path;
    }
    // Convert URI path to file system path
    let path = this.path;
    if (this.authority && path.startsWith('/')) {
      path = `//${this.authority}${path}`;
    } else if (path.startsWith('/')) {
      // On Windows, remove leading slash if path looks like a drive letter
      if (path.length > 2 && path.charAt(2) === ':') {
        path = path.substring(1);
      }
    }
    return decodeURIComponent(path);
  }

  /**
   * Convert to string representation
   */
  toString(skipEncoding = false) {
    let result = this.scheme + ':';
    if (this.authority) {
      result += '//' + this.authority;
    }
    result += this.path;
    if (this.query) {
      result += '?' + (skipEncoding ? this.query : encodeURIComponent(this.query));
    }
    if (this.fragment) {
      result += '#' + (skipEncoding ? this.fragment : encodeURIComponent(this.fragment));
    }
    return result;
  }

  /**
   * Convert to JSON
   */
  toJSON() {
    return this.toString();
  }

  /**
   * Create a file URI from a file system path
   */
  static file(path) {
    // Normalize path separators
    let normalizedPath = path.replace(/\\/g, '/');
    if (!normalizedPath.startsWith('/')) {
      normalizedPath = '/' + normalizedPath;
    }
    return new Uri('file', '', normalizedPath);
  }

  /**
   * Parse a URI string
   */
  static parse(value) {
    if (!value) {
      return new Uri();
    }

    // Simple URI parsing - match scheme, authority, path, query, fragment
    // Format: scheme://authority/path?query#fragment
    let scheme = 'file';
    let authority = '';
    let path = '';
    let query = '';
    let fragment = '';

    // Extract fragment
    const fragmentIndex = value.indexOf('#');
    if (fragmentIndex !== -1) {
      fragment = value.substring(fragmentIndex + 1);
      value = value.substring(0, fragmentIndex);
    }

    // Extract query
    const queryIndex = value.indexOf('?');
    if (queryIndex !== -1) {
      query = value.substring(queryIndex + 1);
      value = value.substring(0, queryIndex);
    }

    // Extract scheme
    const schemeIndex = value.indexOf(':');
    if (schemeIndex !== -1) {
      scheme = value.substring(0, schemeIndex);
      value = value.substring(schemeIndex + 1);
    }

    // Extract authority
    if (value.startsWith('//')) {
      value = value.substring(2);
      const pathIndex = value.indexOf('/');
      if (pathIndex !== -1) {
        authority = value.substring(0, pathIndex);
        path = value.substring(pathIndex);
      } else {
        authority = value;
        path = '';
      }
    } else {
      path = value;
    }

    return new Uri(scheme, authority, path, query, fragment);
  }

  /**
   * Join paths
   */
  static joinPath(base, ...pathSegments) {
    const baseUri = typeof base === 'string' ? Uri.parse(base) : base;
    let newPath = baseUri.path;

    for (const segment of pathSegments) {
      if (!newPath.endsWith('/')) {
        newPath += '/';
      }
      newPath += segment;
    }

    return new Uri(baseUri.scheme, baseUri.authority, newPath, baseUri.query, baseUri.fragment);
  }
}

/**
 * Location class - Represents a location inside a resource
 */
export class Location {
  constructor(uri, rangeOrPosition) {
    this.uri = typeof uri === 'string' ? Uri.parse(uri) : uri;
    if (rangeOrPosition instanceof Position) {
      this.range = new Range(rangeOrPosition, rangeOrPosition);
    } else {
      this.range = rangeOrPosition;
    }
  }
}

/**
 * DiagnosticSeverity enum
 */
export const DiagnosticSeverity = {
  Error: 0,
  Warning: 1,
  Information: 2,
  Hint: 3
};

/**
 * Diagnostic class - Represents a diagnostic message
 */
export class Diagnostic {
  constructor(range, message, severity = DiagnosticSeverity.Error) {
    this.range = range;
    this.message = message;
    this.severity = severity;
    this.source = null;
    this.code = null;
    this.relatedInformation = [];
    this.tags = [];
    this.data = null;
  }
}

/**
 * DiagnosticRelatedInformation class
 */
export class DiagnosticRelatedInformation {
  constructor(location, message) {
    this.location = location;
    this.message = message;
  }
}

/**
 * CompletionItemKind enum
 */
export const CompletionItemKind = {
  Text: 0,
  Method: 1,
  Function: 2,
  Constructor: 3,
  Field: 4,
  Variable: 5,
  Class: 6,
  Interface: 7,
  Module: 8,
  Property: 9,
  Unit: 10,
  Value: 11,
  Enum: 12,
  Keyword: 13,
  Snippet: 14,
  Color: 15,
  File: 16,
  Reference: 17,
  Folder: 18,
  EnumMember: 19,
  Constant: 20,
  Struct: 21,
  Event: 22,
  Operator: 23,
  TypeParameter: 24
};

/**
 * CompletionItem class
 */
export class CompletionItem {
  constructor(label, kind = CompletionItemKind.Text) {
    this.label = label;
    this.kind = kind;
    this.detail = null;
    this.documentation = null;
    this.sortText = null;
    this.filterText = null;
    this.insertText = null;
    this.insertTextRules = null;
    this.range = null;
    this.commitCharacters = null;
    this.command = null;
    this.data = null;
  }
}

/**
 * Hover class
 */
export class Hover {
  constructor(contents, range) {
    this.contents = Array.isArray(contents) ? contents : [contents];
    this.range = range;
  }
}

/**
 * SymbolKind enum
 */
export const SymbolKind = {
  File: 0,
  Module: 1,
  Namespace: 2,
  Package: 3,
  Class: 4,
  Method: 5,
  Property: 6,
  Field: 7,
  Constructor: 8,
  Enum: 9,
  Interface: 10,
  Function: 11,
  Variable: 12,
  Constant: 13,
  String: 14,
  Number: 15,
  Boolean: 16,
  Array: 17,
  Object: 18,
  Key: 19,
  Null: 20,
  EnumMember: 21,
  Struct: 22,
  Event: 23,
  Operator: 24,
  TypeParameter: 25
};

/**
 * SymbolInformation class
 */
export class SymbolInformation {
  constructor(name, kind, range, uri, containerName) {
    this.name = name;
    this.kind = kind;
    this.location = new Location(uri, range);
    this.containerName = containerName || '';
  }
}

/**
 * DocumentSymbol class - Hierarchical symbol representation
 */
export class DocumentSymbol {
  constructor(name, detail, kind, range, selectionRange) {
    this.name = name;
    this.detail = detail || '';
    this.kind = kind;
    this.range = range;
    this.selectionRange = selectionRange;
    this.children = [];
  }
}

/**
 * TextEdit class
 */
export class TextEdit {
  constructor(range, newText) {
    this.range = range;
    this.newText = newText;
  }

  static insert(position, newText) {
    return new TextEdit(new Range(position, position), newText);
  }

  static delete(range) {
    return new TextEdit(range, '');
  }

  static replace(range, newText) {
    return new TextEdit(range, newText);
  }
}

/**
 * WorkspaceEdit class
 */
export class WorkspaceEdit {
  constructor() {
    this._edits = new Map();
  }

  set(uri, edits) {
    this._edits.set(uri.toString(), { uri, edits });
  }

  get(uri) {
    const entry = this._edits.get(uri.toString());
    return entry ? entry.edits : undefined;
  }

  delete(uri) {
    this._edits.delete(uri.toString());
  }

  has(uri) {
    return this._edits.has(uri.toString());
  }

  get size() {
    return this._edits.size;
  }

  entries() {
    return Array.from(this._edits.values());
  }
}

/**
 * CodeActionKind enum
 */
export const CodeActionKind = {
  Empty: '',
  QuickFix: 'quickfix',
  Refactor: 'refactor',
  RefactorExtract: 'refactor.extract',
  RefactorInline: 'refactor.inline',
  RefactorRewrite: 'refactor.rewrite',
  Source: 'source',
  SourceOrganizeImports: 'source.organizeImports',
  SourceFixAll: 'source.fixAll'
};

/**
 * CodeAction class
 */
export class CodeAction {
  constructor(title, kind) {
    this.title = title;
    this.kind = kind;
    this.diagnostics = [];
    this.edit = null;
    this.command = null;
    this.isPreferred = false;
  }
}

export default {
  Position,
  Range,
  Selection,
  Uri,
  Location,
  Diagnostic,
  DiagnosticSeverity,
  DiagnosticRelatedInformation,
  CompletionItem,
  CompletionItemKind,
  Hover,
  SymbolKind,
  SymbolInformation,
  DocumentSymbol,
  TextEdit,
  WorkspaceEdit,
  CodeAction,
  CodeActionKind
};
