/**
 * Languages API - Monaco Editor Language Services Integration
 * Provides completion, hover, definition, and other language features
 */

import { Disposable, DisposableStore } from '../core/Disposable';
import {
  Position,
  Range,
  CompletionItem,
  CompletionItemKind,
  Hover,
  SymbolKind,
  SymbolInformation,
  DocumentSymbol,
  Diagnostic,
  DiagnosticSeverity,
  Location,
  CodeAction,
  CodeActionKind
} from './Types';

/**
 * Language selector - determines which documents a provider applies to
 * Can be: string, string[], or { language?, scheme?, pattern?, notebookType? }
 */
function matchesSelector(selector, document) {
  if (!selector || !document) return false;

  // String selector - match by language
  if (typeof selector === 'string') {
    return document.languageId === selector;
  }

  // Array selector - match any
  if (Array.isArray(selector)) {
    return selector.some(s => matchesSelector(s, document));
  }

  // Object selector
  if (typeof selector === 'object') {
    if (selector.language && document.languageId !== selector.language) {
      return false;
    }
    if (selector.scheme && document.uri?.scheme !== selector.scheme) {
      return false;
    }
    if (selector.pattern) {
      // Simple glob matching
      const pattern = selector.pattern.replace(/\*/g, '.*');
      const regex = new RegExp(pattern);
      if (!regex.test(document.uri?.fsPath || '')) {
        return false;
      }
    }
    return true;
  }

  return false;
}

/**
 * CompletionItemKind mapping between VSCode and Monaco
 */
const completionItemKindMap = {
  [CompletionItemKind.Text]: 1,
  [CompletionItemKind.Method]: 2,
  [CompletionItemKind.Function]: 3,
  [CompletionItemKind.Constructor]: 4,
  [CompletionItemKind.Field]: 5,
  [CompletionItemKind.Variable]: 6,
  [CompletionItemKind.Class]: 7,
  [CompletionItemKind.Interface]: 8,
  [CompletionItemKind.Module]: 9,
  [CompletionItemKind.Property]: 10,
  [CompletionItemKind.Unit]: 11,
  [CompletionItemKind.Value]: 12,
  [CompletionItemKind.Enum]: 13,
  [CompletionItemKind.Keyword]: 14,
  [CompletionItemKind.Snippet]: 15,
  [CompletionItemKind.Color]: 16,
  [CompletionItemKind.File]: 17,
  [CompletionItemKind.Reference]: 18,
  [CompletionItemKind.Folder]: 19,
  [CompletionItemKind.EnumMember]: 20,
  [CompletionItemKind.Constant]: 21,
  [CompletionItemKind.Struct]: 22,
  [CompletionItemKind.Event]: 23,
  [CompletionItemKind.Operator]: 24,
  [CompletionItemKind.TypeParameter]: 25
};

/**
 * SymbolKind mapping between VSCode and Monaco
 */
const symbolKindMap = {
  [SymbolKind.File]: 0,
  [SymbolKind.Module]: 1,
  [SymbolKind.Namespace]: 2,
  [SymbolKind.Package]: 3,
  [SymbolKind.Class]: 4,
  [SymbolKind.Method]: 5,
  [SymbolKind.Property]: 6,
  [SymbolKind.Field]: 7,
  [SymbolKind.Constructor]: 8,
  [SymbolKind.Enum]: 9,
  [SymbolKind.Interface]: 10,
  [SymbolKind.Function]: 11,
  [SymbolKind.Variable]: 12,
  [SymbolKind.Constant]: 13,
  [SymbolKind.String]: 14,
  [SymbolKind.Number]: 15,
  [SymbolKind.Boolean]: 16,
  [SymbolKind.Array]: 17,
  [SymbolKind.Object]: 18,
  [SymbolKind.Key]: 19,
  [SymbolKind.Null]: 20,
  [SymbolKind.EnumMember]: 21,
  [SymbolKind.Struct]: 22,
  [SymbolKind.Event]: 23,
  [SymbolKind.Operator]: 24,
  [SymbolKind.TypeParameter]: 25
};

/**
 * LanguagesAPI class
 */
class LanguagesAPI {
  constructor() {
    this._providers = new Map();
    this._monaco = null;
    this._disposables = new DisposableStore();
  }

  /**
   * Initialize with Monaco Editor
   */
  initialize(monaco) {
    this._monaco = monaco;
  }

  /**
   * Get Monaco instance
   */
  getMonaco() {
    return this._monaco;
  }

  /**
   * Register a completion item provider
   * @param {string|string[]|object} selector - Language selector
   * @param {object} provider - Provider with provideCompletionItems method
   * @param {object} [options] - Optional trigger characters
   * @returns {Disposable}
   */
  registerCompletionItemProvider(selector, provider, options = {}) {
    if (!this._monaco) {
      console.warn('Monaco not initialized, completion provider not registered');
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          triggerCharacters: options.triggerCharacters || [],

          provideCompletionItems: async (model, position, context, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) {
                return { suggestions: [] };
              }

              const pos = Position.fromMonaco(position);
              const result = await provider.provideCompletionItems(document, pos, token, context);

              if (!result) return { suggestions: [] };

              const items = Array.isArray(result) ? result : result.items;
              const suggestions = items.map(item => this._completionItemToMonaco(item, model));

              return {
                suggestions,
                incomplete: result.isIncomplete || false
              };
            } catch (error) {
              console.error('Error in completion provider:', error);
              return { suggestions: [] };
            }
          },

          resolveCompletionItem: provider.resolveCompletionItem
            ? async (item, token) => {
                try {
                  const completionItem = this._monacoToCompletionItem(item);
                  const resolved = await provider.resolveCompletionItem(completionItem, token);
                  return this._completionItemToMonaco(resolved, model);
                } catch (error) {
                  console.error('Error resolving completion item:', error);
                  return item;
                }
              }
            : undefined
        };

        const disposable = this._monaco.languages.registerCompletionItemProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering completion provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a hover provider
   * @param {string|string[]|object} selector - Language selector
   * @param {object} provider - Provider with provideHover method
   * @returns {Disposable}
   */
  registerHoverProvider(selector, provider) {
    if (!this._monaco) {
      console.warn('Monaco not initialized, hover provider not registered');
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideHover: async (model, position, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) {
                return null;
              }

              const pos = Position.fromMonaco(position);
              const result = await provider.provideHover(document, pos, token);

              if (!result) return null;

              return {
                contents: Array.isArray(result.contents)
                  ? result.contents.map(c => typeof c === 'string' ? { value: c } : c)
                  : [{ value: result.contents }],
                range: result.range ? result.range.toMonaco() : undefined
              };
            } catch (error) {
              console.error('Error in hover provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerHoverProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering hover provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a definition provider
   * @param {string|string[]|object} selector - Language selector
   * @param {object} provider - Provider with provideDefinition method
   * @returns {Disposable}
   */
  registerDefinitionProvider(selector, provider) {
    if (!this._monaco) {
      console.warn('Monaco not initialized, definition provider not registered');
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideDefinition: async (model, position, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) {
                return null;
              }

              const pos = Position.fromMonaco(position);
              const result = await provider.provideDefinition(document, pos, token);

              if (!result) return null;

              // Handle single location or array of locations
              const locations = Array.isArray(result) ? result : [result];
              return locations.map(loc => ({
                uri: this._monaco.Uri.parse(loc.uri.toString()),
                range: loc.range.toMonaco()
              }));
            } catch (error) {
              console.error('Error in definition provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerDefinitionProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering definition provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a document highlight provider
   * @param {string|string[]|object} selector - Language selector
   * @param {object} provider - Provider with provideDocumentHighlights method
   * @returns {Disposable}
   */
  registerDocumentHighlightProvider(selector, provider) {
    if (!this._monaco) {
      console.warn('Monaco not initialized, document highlight provider not registered');
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideDocumentHighlights: async (model, position, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) {
                return null;
              }

              const pos = Position.fromMonaco(position);
              const result = await provider.provideDocumentHighlights(document, pos, token);

              if (!result) return null;

              return result.map(h => ({
                range: h.range.toMonaco(),
                kind: h.kind || 0 // Text, Read, Write
              }));
            } catch (error) {
              console.error('Error in document highlight provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerDocumentHighlightProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering document highlight provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a reference provider
   * @param {string|string[]|object} selector - Language selector
   * @param {object} provider - Provider with provideReferences method
   * @returns {Disposable}
   */
  registerReferenceProvider(selector, provider) {
    if (!this._monaco) {
      console.warn('Monaco not initialized, reference provider not registered');
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideReferences: async (model, position, context, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) {
                return null;
              }

              const pos = Position.fromMonaco(position);
              const result = await provider.provideReferences(document, pos, context, token);

              if (!result) return null;

              return result.map(loc => ({
                uri: this._monaco.Uri.parse(loc.uri.toString()),
                range: loc.range.toMonaco()
              }));
            } catch (error) {
              console.error('Error in reference provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerReferenceProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering reference provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a code action provider
   * @param {string|string[]|object} selector - Language selector
   * @param {object} provider - Provider with provideCodeActions method
   * @returns {Disposable}
   */
  registerCodeActionProvider(selector, provider, metadata) {
    if (!this._monaco) {
      console.warn('Monaco not initialized, code action provider not registered');
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideCodeActions: async (model, range, context, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) {
                return null;
              }

              const r = Range.fromMonaco(range);
              const result = await provider.provideCodeActions(document, r, context, token);

              if (!result) return null;

              const actions = result.map(action => ({
                title: action.title,
                kind: action.kind,
                diagnostics: action.diagnostics?.map(d => ({
                  severity: d.severity,
                  message: d.message,
                  startLineNumber: d.range.start.line + 1,
                  startColumn: d.range.start.character + 1,
                  endLineNumber: d.range.end.line + 1,
                  endColumn: d.range.end.character + 1
                })),
                edit: action.edit ? this._workspaceEditToMonaco(action.edit) : undefined,
                command: action.command ? {
                  id: action.command.command,
                  title: action.command.title,
                  arguments: action.command.arguments
                } : undefined,
                isPreferred: action.isPreferred || false
              }));

              return { actions, dispose: () => {} };
            } catch (error) {
              console.error('Error in code action provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerCodeActionProvider(language, monacoProvider, metadata);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering code action provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a document symbol provider
   * @param {string|string[]|object} selector - Language selector
   * @param {object} provider - Provider with provideDocumentSymbols method
   * @returns {Disposable}
   */
  registerDocumentSymbolProvider(selector, provider) {
    if (!this._monaco) {
      console.warn('Monaco not initialized, document symbol provider not registered');
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideDocumentSymbols: async (model, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) {
                return null;
              }

              const result = await provider.provideDocumentSymbols(document, token);

              if (!result) return null;

              return result.map(symbol => this._symbolToMonaco(symbol));
            } catch (error) {
              console.error('Error in document symbol provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerDocumentSymbolProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering document symbol provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a signature help provider
   * @param {string|string[]|object} selector - Language selector
   * @param {object} provider - Provider with provideSignatureHelp method
   * @returns {Disposable}
   */
  registerSignatureHelpProvider(selector, provider, options = {}) {
    if (!this._monaco) {
      console.warn('Monaco not initialized, signature help provider not registered');
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          signatureHelpTriggerCharacters: options.triggerCharacters || ['(', ','],

          provideSignatureHelp: async (model, position, token, context) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) {
                return null;
              }

              const pos = Position.fromMonaco(position);
              const result = await provider.provideSignatureHelp(document, pos, token, context);

              if (!result) return null;

              return {
                signatures: result.signatures.map(sig => ({
                  label: sig.label,
                  documentation: sig.documentation,
                  parameters: sig.parameters?.map(p => ({
                    label: p.label,
                    documentation: p.documentation
                  }))
                })),
                activeSignature: result.activeSignature || 0,
                activeParameter: result.activeParameter || 0
              };
            } catch (error) {
              console.error('Error in signature help provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerSignatureHelpProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering signature help provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a type definition provider
   */
  registerTypeDefinitionProvider(selector, provider) {
    if (!this._monaco) {
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideTypeDefinition: async (model, position, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) return null;

              const pos = Position.fromMonaco(position);
              const result = await provider.provideTypeDefinition(document, pos, token);

              if (!result) return null;

              const locations = Array.isArray(result) ? result : [result];
              return locations.map(loc => ({
                uri: this._monaco.Uri.parse(loc.uri.toString()),
                range: loc.range.toMonaco()
              }));
            } catch (error) {
              console.error('Error in type definition provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerTypeDefinitionProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering type definition provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register an implementation provider
   */
  registerImplementationProvider(selector, provider) {
    if (!this._monaco) {
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideImplementation: async (model, position, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) return null;

              const pos = Position.fromMonaco(position);
              const result = await provider.provideImplementation(document, pos, token);

              if (!result) return null;

              const locations = Array.isArray(result) ? result : [result];
              return locations.map(loc => ({
                uri: this._monaco.Uri.parse(loc.uri.toString()),
                range: loc.range.toMonaco()
              }));
            } catch (error) {
              console.error('Error in implementation provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerImplementationProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering implementation provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a folding range provider
   */
  registerFoldingRangeProvider(selector, provider) {
    if (!this._monaco) {
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideFoldingRanges: async (model, context, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) return null;

              const result = await provider.provideFoldingRanges(document, context, token);

              if (!result) return null;

              return result.map(range => ({
                start: range.start.line + 1,
                end: range.end.line + 1,
                kind: range.kind
              }));
            } catch (error) {
              console.error('Error in folding range provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerFoldingRangeProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering folding range provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Register a link provider
   */
  registerLinkProvider(selector, provider) {
    if (!this._monaco) {
      return Disposable.empty();
    }

    const languages = this._getLanguagesFromSelector(selector);
    const disposables = new DisposableStore();

    for (const language of languages) {
      try {
        const monacoProvider = {
          provideLinks: async (model, token) => {
            try {
              const document = this._modelToDocument(model);
              if (!matchesSelector(selector, document)) return null;

              const result = await provider.provideLinks(document, token);

              if (!result) return null;

              return result.links.map(link => ({
                range: link.range.toMonaco(),
                url: link.target.toString()
              }));
            } catch (error) {
              console.error('Error in link provider:', error);
              return null;
            }
          }
        };

        const disposable = this._monaco.languages.registerLinkProvider(language, monacoProvider);
        disposables.add(disposable);
      } catch (error) {
        console.error(`Error registering link provider for ${language}:`, error);
      }
    }

    return disposables;
  }

  /**
   * Get supported languages
   */
  getLanguages() {
    return [
      'javascript', 'typescript', 'vue', 'html', 'css', 'json',
      'markdown', 'python', 'java', 'c', 'cpp', 'csharp',
      'go', 'rust', 'php', 'ruby', 'yaml', 'xml', 'sql'
    ];
  }

  /**
   * Helper: Get languages from selector
   * @private
   */
  _getLanguagesFromSelector(selector) {
    if (typeof selector === 'string') {
      return [selector];
    }
    if (Array.isArray(selector)) {
      return selector.filter(s => typeof s === 'string');
    }
    if (typeof selector === 'object' && selector.language) {
      return [selector.language];
    }
    // Return all languages if selector is generic
    return this.getLanguages();
  }

  /**
   * Helper: Convert Monaco model to document
   * @private
   */
  _modelToDocument(model) {
    const uri = model.uri?.toString() || '';
    const path = model.uri?.fsPath || uri;
    return {
      uri: { toString: () => uri, fsPath: path, scheme: model.uri?.scheme || 'file' },
      fileName: path,
      languageId: model.getLanguageId(),
      getText: () => model.getValue(),
      lineCount: model.getLineCount(),
      positionAt: (offset) => Position.fromMonaco(model.getPositionAt(offset)),
      offsetAt: (position) => model.getOffsetAt(position.toMonaco())
    };
  }

  /**
   * Helper: Convert completion item to Monaco format
   * @private
   */
  _completionItemToMonaco(item, model) {
    const insertText = item.insertText || item.label;

    return {
      label: item.label,
      kind: completionItemKindMap[item.kind] || 1,
      detail: item.detail,
      documentation: item.documentation,
      insertText: insertText,
      insertTextRules: item.insertTextRules,
      range: item.range ? item.range.toMonaco() : undefined,
      sortText: item.sortText || item.label,
      filterText: item.filterText || item.label,
      commitCharacters: item.commitCharacters,
      additionalTextEdits: item.additionalTextEdits,
      command: item.command ? {
        id: item.command.command,
        title: item.command.title,
        arguments: item.command.arguments
      } : undefined,
      data: item.data
    };
  }

  /**
   * Helper: Convert Monaco completion to VSCode format
   * @private
   */
  _monacoToCompletionItem(monacoItem) {
    const item = new CompletionItem(monacoItem.label);
    item.kind = Object.keys(completionItemKindMap).find(
      k => completionItemKindMap[k] === monacoItem.kind
    ) || CompletionItemKind.Text;
    item.detail = monacoItem.detail;
    item.documentation = monacoItem.documentation;
    item.insertText = monacoItem.insertText;
    item.sortText = monacoItem.sortText;
    item.filterText = monacoItem.filterText;
    item.data = monacoItem.data;
    return item;
  }

  /**
   * Helper: Convert symbol to Monaco format
   * @private
   */
  _symbolToMonaco(symbol) {
    if (symbol instanceof DocumentSymbol) {
      return {
        name: symbol.name,
        detail: symbol.detail,
        kind: symbolKindMap[symbol.kind] || 0,
        range: symbol.range.toMonaco(),
        selectionRange: symbol.selectionRange.toMonaco(),
        children: symbol.children?.map(child => this._symbolToMonaco(child))
      };
    } else {
      return {
        name: symbol.name,
        containerName: symbol.containerName,
        kind: symbolKindMap[symbol.kind] || 0,
        location: {
          uri: this._monaco?.Uri.parse(symbol.location.uri.toString()),
          range: symbol.location.range.toMonaco()
        }
      };
    }
  }

  /**
   * Helper: Convert workspace edit to Monaco format
   * @private
   */
  _workspaceEditToMonaco(edit) {
    if (!edit || !this._monaco) return undefined;

    const edits = [];
    for (const entry of edit.entries()) {
      const uri = this._monaco.Uri.parse(entry.uri.toString());
      for (const textEdit of entry.edits) {
        edits.push({
          resource: uri,
          edit: {
            range: textEdit.range.toMonaco(),
            text: textEdit.newText
          }
        });
      }
    }
    return { edits };
  }

  /**
   * Dispose all providers
   */
  dispose() {
    this._disposables.dispose();
  }
}

// Export singleton instance
export const languagesAPI = new LanguagesAPI();

export default LanguagesAPI;
