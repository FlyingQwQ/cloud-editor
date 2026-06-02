/**
 * ExtensionAPI - Facade for extension developers
 * Provides stable API surface for extensions to interact with the editor
 */

import { CommandRegistry } from '../registries/CommandRegistry';
import { MenuRegistry, MenuLocations } from '../registries/MenuRegistry';
import { ViewRegistry } from '../registries/ViewRegistry';
import { ComponentRegistry } from '../registries/ComponentRegistry';
import { StatusBarRegistry, StatusBarAlignment } from '../registries/StatusBarRegistry';
import { KeybindingRegistry, KeybindingWeight } from '../registries/KeybindingRegistry';
import { PanelRegistry, PanelLocation } from '../registries/PanelRegistry';
import { NotificationRegistry, NotificationSeverity } from '../registries/NotificationRegistry';
import { ViewContainerRegistry } from '../registries/ViewContainerRegistry';
import { ProgressRegistry, ProgressLocation } from '../registries/ProgressRegistry';
import { WebviewRegistry } from '../registries/WebviewRegistry';
import { Disposable } from '../core/Disposable';
import { ExtensionHost } from '../core/ExtensionHost';
import { languagesAPI } from './LanguagesAPI';
import { configurationService, ConfigurationTarget } from './ConfigurationAPI';
import { OutputChannelRegistry } from './OutputChannelAPI';
import { diagnosticsAPI } from './DiagnosticsAPI';
import { ThemeRegistry, ColorThemeType } from './ThemeAPI';
import authService from '../../services/authService';
import httpApi from '../../services/api';
import { terminalBridge } from '../../services/terminalBridge';
import {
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
} from './Types';
import { CancellationToken, CancellationTokenSource, CancelError } from '../core/CancellationToken';
import { EventEmitter, once, debounce, filter, map, any } from '../core/EventEmitter';

/**
 * Create the extension API
 */
export function createExtensionAPI(options = {}) {
  const { store, router, eventBus } = options;

  const api = {
    // Store event bus for extensions
    _eventBus: eventBus,

    // HTTP API client for backend communication (used by plugins)
    _httpApi: httpApi,

    /**
     * Commands API
     */
    commands: {
      registerCommand(id, handler, options = {}) {
        return CommandRegistry.registerCommand(id, handler, options);
      },

      executeCommand(id, ...args) {
        return CommandRegistry.executeCommand(id, ...args);
      },

      executeCommandAsync(id, ...args) {
        return CommandRegistry.executeCommandAsync(id, ...args);
      },

      getCommands() {
        return CommandRegistry.getCommands();
      },

      getCommand(id) {
        return CommandRegistry.getCommand(id);
      }
    },

    /**
     * Window API
     */
    window: {
      showInformationMessage(message, ...items) {
        console.log('[Info]', message);
        if (eventBus) {
          eventBus.$emit('show-message', { type: 'info', message, items });
        }
        return Promise.resolve(items[0]);
      },

      showWarningMessage(message, ...items) {
        console.warn('[Warning]', message);
        if (eventBus) {
          eventBus.$emit('show-message', { type: 'warning', message, items });
        }
        return Promise.resolve(items[0]);
      },

      showErrorMessage(message, ...items) {
        console.error('[Error]', message);
        if (eventBus) {
          eventBus.$emit('show-message', { type: 'error', message, items });
        }
        return Promise.resolve(items[0]);
      },

      showInputBox(options = {}) {
        return new Promise((resolve, reject) => {
          if (eventBus) {
            eventBus.$emit('show-input', {
              ...options,
              onAccept: resolve,
              onCancel: () => reject(new Error('User cancelled'))
            });
          } else {
            const result = prompt(options.prompt || options.placeHolder || '', options.value || '');
            if (result !== null) {
              resolve(result);
            } else {
              reject(new Error('User cancelled'));
            }
          }
        });
      },

      showQuickPick(items, options = {}) {
        return new Promise((resolve) => {
          if (eventBus) {
            eventBus.$emit('show-quick-pick', {
              items,
              ...options,
              onAccept: resolve,
              onCancel: () => resolve(undefined)
            });
          } else {
            resolve(items[0]);
          }
        });
      },

      createStatusBarItem(id, alignment = StatusBarAlignment.Right, priority = 0) {
        return StatusBarRegistry.createStatusBarItem(id, alignment, priority);
      },

      setStatusBarMessage(message, timeout) {
        if (eventBus) {
          eventBus.$emit('status-message', { message, timeout });
        }
      },

      get activeTextEditor() {
        return store ? store.getters.activeTabPath : null;
      },

      createOutputChannel(name, options = {}) {
        return OutputChannelRegistry.createOutputChannel(name, options);
      },

      onDidChangeActiveTextEditor(callback) {
        if (eventBus) {
          eventBus.$on('active-editor-change', callback);
          return new Disposable(() => {
            eventBus.$off('active-editor-change', callback);
          });
        }
        return Disposable.empty();
      },

      onDidChangeVisibleTextEditors(callback) {
        if (eventBus) {
          eventBus.$on('visible-editors-change', callback);
          return new Disposable(() => {
            eventBus.$off('visible-editors-change', callback);
          });
        }
        return Disposable.empty();
      },

      onDidChangeTextEditorSelection(callback) {
        if (eventBus) {
          eventBus.$on('editor-selection-change', callback);
          return new Disposable(() => {
            eventBus.$off('editor-selection-change', callback);
          });
        }
        return Disposable.empty();
      },

      showTextDocument(document, options = {}) {
        if (store && document) {
          const path = typeof document === 'string' ? document : document.uri?.fsPath || document.path;
          return store.dispatch('openFile', path);
        }
        return Promise.resolve();
      }
    },

    /**
     * Workspace API
     */
    workspace: {
      getWorkspaceFolder() {
        return store ? store.getters.rootName : null;
      },

      get hasOpenFolder() {
        return store ? store.getters.hasOpenFolder : false;
      },

      get fileTree() {
        return store ? store.getters.fileTree : [];
      },

      get rootPath() {
        return store ? store.getters.rootPath : null;
      },

      async openTextDocument(path) {
        if (store) {
          await store.dispatch('openFile', path);
          return { path, content: store.getters.activeFileContent };
        }
        return null;
      },

      async saveAll() {
        if (store) {
          const tabs = store.getters.openTabs;
          for (const tab of tabs) {
            await store.dispatch('saveFile', tab.path);
          }
        }
      },

      getConfiguration(section) {
        return configurationService.getConfiguration(section);
      },

      onDidChangeConfiguration(callback) {
        return configurationService.onDidChangeConfiguration(callback);
      },

      onDidChangeFiles(callback) {
        if (eventBus) {
          eventBus.$on('file-change', callback);
          return new Disposable(() => {
            eventBus.$off('file-change', callback);
          });
        }
        return Disposable.empty();
      },

      createFileSystemWatcher(globPattern, ignoreCreate, ignoreChange, ignoreDelete) {
        // Return a simple watcher that uses the event bus
        const watcher = {
          onDidChange: null,
          onDidCreate: null,
          onDidDelete: null,
          dispose: () => {}
        };

        if (eventBus) {
          const disposables = [];

          if (!ignoreChange) {
            const handler = (data) => {
              if (watcher.onDidChange) {
                watcher.onDidChange(data);
              }
            };
            eventBus.$on('file-change', handler);
            disposables.push(() => eventBus.$off('file-change', handler));
          }

          watcher.dispose = () => {
            disposables.forEach(d => d());
          };
        }

        return watcher;
      },

      onDidOpenTextDocument(callback) {
        if (eventBus) {
          eventBus.$on('document-open', callback);
          return new Disposable(() => {
            eventBus.$off('document-open', callback);
          });
        }
        return Disposable.empty();
      },

      onDidCloseTextDocument(callback) {
        if (eventBus) {
          eventBus.$on('document-close', callback);
          return new Disposable(() => {
            eventBus.$off('document-close', callback);
          });
        }
        return Disposable.empty();
      },

      onDidChangeTextDocument(callback) {
        if (eventBus) {
          eventBus.$on('document-change', callback);
          return new Disposable(() => {
            eventBus.$off('document-change', callback);
          });
        }
        return Disposable.empty();
      },

      onDidSaveTextDocument(callback) {
        if (eventBus) {
          eventBus.$on('document-save', callback);
          return new Disposable(() => {
            eventBus.$off('document-save', callback);
          });
        }
        return Disposable.empty();
      },

      textDocuments: [],

      get workspaceFolders() {
        const rootPath = store?.getters.rootPath;
        const rootName = store?.getters.rootName;
        if (rootPath) {
          return [{ uri: Uri.file(rootPath), name: rootName, index: 0 }];
        }
        return [];
      }
    },

    /**
     * Editor API
     */
    editor: {
      getActiveEditor() {
        return {
          document: {
            path: store ? store.getters.activeTabPath : null,
            content: store ? store.getters.activeFileContent : '',
            language: store ? store.getters.activeTabPath?.split('.').pop() : null
          }
        };
      },

      openEditor(path) {
        if (store) {
          store.dispatch('openFile', path);
        }
      },

      closeEditor(path) {
        if (store) {
          store.dispatch('closeTab', path);
        }
      },

      getVisibleEditors() {
        return store ? store.getters.openTabs : [];
      },

      onDidChangeActiveEditor(callback) {
        if (eventBus) {
          eventBus.$on('active-editor-change', callback);
          return new Disposable(() => {
            eventBus.$off('active-editor-change', callback);
          });
        }
        return Disposable.empty();
      },

      onDidChangeTextDocument(callback) {
        if (eventBus) {
          eventBus.$on('document-change', callback);
          return new Disposable(() => {
            eventBus.$off('document-change', callback);
          });
        }
        return Disposable.empty();
      }
    },

    /**
     * Languages API
     */
    languages: {
      registerCompletionItemProvider(selector, provider, options = {}) {
        return languagesAPI.registerCompletionItemProvider(selector, provider, options);
      },

      registerHoverProvider(selector, provider) {
        return languagesAPI.registerHoverProvider(selector, provider);
      },

      registerDefinitionProvider(selector, provider) {
        return languagesAPI.registerDefinitionProvider(selector, provider);
      },

      registerDocumentHighlightProvider(selector, provider) {
        return languagesAPI.registerDocumentHighlightProvider(selector, provider);
      },

      registerReferenceProvider(selector, provider) {
        return languagesAPI.registerReferenceProvider(selector, provider);
      },

      registerCodeActionProvider(selector, provider, metadata) {
        return languagesAPI.registerCodeActionProvider(selector, provider, metadata);
      },

      registerDocumentSymbolProvider(selector, provider) {
        return languagesAPI.registerDocumentSymbolProvider(selector, provider);
      },

      registerSignatureHelpProvider(selector, provider, options = {}) {
        return languagesAPI.registerSignatureHelpProvider(selector, provider, options);
      },

      registerTypeDefinitionProvider(selector, provider) {
        return languagesAPI.registerTypeDefinitionProvider(selector, provider);
      },

      registerImplementationProvider(selector, provider) {
        return languagesAPI.registerImplementationProvider(selector, provider);
      },

      registerFoldingRangeProvider(selector, provider) {
        return languagesAPI.registerFoldingRangeProvider(selector, provider);
      },

      registerLinkProvider(selector, provider) {
        return languagesAPI.registerLinkProvider(selector, provider);
      },

      getLanguages() {
        return languagesAPI.getLanguages();
      },

      createDiagnosticCollection(name) {
        return diagnosticsAPI.createDiagnosticCollection(name);
      },

      getDiagnostics(uri) {
        return diagnosticsAPI.getDiagnostics(uri);
      }
    },

    /**
     * Menus API
     */
    menus: {
      registerMenuItems(location, items) {
        return MenuRegistry.registerMenuItems(location, items);
      },

      registerMenuItem(location, item) {
        return MenuRegistry.registerMenuItem(location, item);
      },

      getMenuItems(location) {
        return MenuRegistry.getMenuItems(location);
      },

      MenuLocations
    },

    /**
     * Views API
     */
    views: {
      registerView(options) {
        return ViewRegistry.registerView(options);
      },

      getViews() {
        return ViewRegistry.getViews();
      },

      getSidebarViews() {
        return ViewRegistry.getSidebarViews();
      }
    },

    /**
     * Components API
     */
    components: {
      register(id, component) {
        return ComponentRegistry.register(id, component);
      },

      get(id) {
        return ComponentRegistry.get(id);
      },

      has(id) {
        return ComponentRegistry.has(id);
      }
    },

    /**
     * Keybindings API
     */
    keybindings: {
      registerKeybinding(options) {
        return KeybindingRegistry.registerKeybinding(options);
      },

      registerKeybindings(keybindings) {
        return KeybindingRegistry.registerKeybindings(keybindings);
      },

      getKeybindings() {
        return KeybindingRegistry.getKeybindings();
      },

      getKeybindingsForCommand(command) {
        return KeybindingRegistry.getKeybindingsForCommand(command);
      },

      setContext(key, value) {
        KeybindingRegistry.setContext(key, value);
      },

      KeybindingWeight
    },

    /**
     * Themes API
     */
    themes: {
      registerColorTheme(options) {
        return ThemeRegistry.registerColorTheme(options);
      },

      getThemes() {
        return ThemeRegistry.getThemes();
      },

      getActiveTheme() {
        return ThemeRegistry.getActiveTheme();
      },

      setActiveTheme(id) {
        return ThemeRegistry.setActiveTheme(id);
      },

      onDidChangeActiveTheme(callback) {
        return ThemeRegistry.onDidChangeActiveTheme(callback);
      },

      ColorThemeType
    },

    /**
     * Terminal API
     */
    terminal: {
      onDidOpenTerminal(callback) {
        if (eventBus) {
          eventBus.$on('terminal-open', callback);
          return new Disposable(() => {
            eventBus.$off('terminal-open', callback);
          });
        }
        return Disposable.empty();
      },

      onDidCloseTerminal(callback) {
        if (eventBus) {
          eventBus.$on('terminal-close', callback);
          return new Disposable(() => {
            eventBus.$off('terminal-close', callback);
          });
        }
        return Disposable.empty();
      },

      onDidChangeActiveTerminal(callback) {
        if (eventBus) {
          eventBus.$on('terminal-active-change', callback);
          return new Disposable(() => {
            eventBus.$off('terminal-active-change', callback);
          });
        }
        return Disposable.empty();
      },

      getTerminals() {
        return terminalBridge.getTerminals();
      },

      getTerminalLogs(terminalId) {
        return terminalBridge.getTerminalLogs(terminalId);
      },

      onTerminalOutput(terminalId, callback) {
        const dispose = terminalBridge.onTerminalOutput(terminalId, callback);
        return new Disposable(dispose);
      },

      sendCommand(terminalId, command) {
        terminalBridge.sendCommand(terminalId, command);
      }
    },

    /**
     * Panels API - Bottom panel views
     */
    panels: {
      registerPanel(options) {
        return PanelRegistry.registerPanel(options);
      },

      getPanel(id) {
        return PanelRegistry.getPanel(id);
      },

      getPanels(location) {
        return location ? PanelRegistry.getPanelsByLocation(location) : PanelRegistry.getPanels();
      },

      getBottomPanels() {
        return PanelRegistry.getBottomPanels();
      },

      setActivePanel(id) {
        PanelRegistry.setActivePanel(id);
      },

      showPanel(id) {
        PanelRegistry.showPanel(id);
      },

      hidePanel(id) {
        PanelRegistry.hidePanel(id);
      },

      togglePanel(id) {
        return PanelRegistry.togglePanel(id);
      },

      PanelLocation
    },

    /**
     * Notifications API
     */
    notifications: {
      show(options) {
        return NotificationRegistry.show(options);
      },

      info(message, options = {}) {
        return NotificationRegistry.info(message, options);
      },

      warning(message, options = {}) {
        return NotificationRegistry.warning(message, options);
      },

      error(message, options = {}) {
        return NotificationRegistry.error(message, options);
      },

      progress(message, options = {}) {
        return NotificationRegistry.progress(message, options);
      },

      close(id) {
        NotificationRegistry.close(id);
      },

      clear() {
        NotificationRegistry.clear();
      },

      NotificationSeverity
    },

    /**
     * View Containers API - Custom sidebar icons
     */
    viewContainers: {
      registerContainer(options) {
        return ViewContainerRegistry.registerContainer(options);
      },

      registerView(containerId, viewOptions) {
        return ViewContainerRegistry.registerView(containerId, viewOptions);
      },

      getContainer(id) {
        return ViewContainerRegistry.getContainer(id);
      },

      getContainers() {
        return ViewContainerRegistry.getContainers();
      },

      getViews(containerId) {
        return ViewContainerRegistry.getViews(containerId);
      },

      setContainerVisibility(id, visible) {
        ViewContainerRegistry.setContainerVisibility(id, visible);
      }
    },

    /**
     * Progress API
     */
    progress: {
      withProgress(options, task) {
        return ProgressRegistry.withProgress(options, task);
      },

      createProgress(options) {
        return ProgressRegistry.createProgress(options);
      },

      getProgressItems(location) {
        return ProgressRegistry.getProgressItems(location);
      },

      cancelAll() {
        ProgressRegistry.cancelAll();
      },

      ProgressLocation
    },

    /**
     * Webviews API
     */
    webviews: {
      createWebviewPanel(viewType, title, options = {}) {
        WebviewRegistry.setEventBus(eventBus);
        return WebviewRegistry.createWebviewPanel(viewType, title, options);
      },

      registerWebviewViewProvider(viewType, provider) {
        return WebviewRegistry.registerWebviewViewProvider(viewType, provider);
      },

      getPanel(id) {
        return WebviewRegistry.getPanel(id);
      },

      getPanelsByViewType(viewType) {
        return WebviewRegistry.getPanelsByViewType(viewType);
      }
    },

    /**
     * Authentication API
     */
    auth: {
      /**
       * 获取当前登录用户信息
       * @returns {Promise<Object|null>} 用户信息对象
       */
      async getCurrentUser() {
        try {
          return await authService.getCurrentUser();
        } catch (e) {
          console.error('Failed to get current user:', e);
          return null;
        }
      },

      /**
       * 检查用户是否已登录
       * @returns {Promise<boolean>}
       */
      async isLoggedIn() {
        try {
          const user = await authService.getCurrentUser();
          return user !== null;
        } catch (e) {
          return false;
        }
      },

      /**
       * 检查当前用户是否有指定权限
       * @param {string} permission 权限代码 (如 'file:read', 'terminal:access')
       * @returns {Promise<boolean>}
       */
      async hasPermission(permission) {
        try {
          return await authService.hasPermission(permission);
        } catch (e) {
          console.error('Failed to check permission:', e);
          return false;
        }
      },

      /**
       * 检查当前用户是否有指定角色
       * @param {string} role 角色代码 (如 'ROLE_ADMIN', 'ROLE_USER')
       * @returns {Promise<boolean>}
       */
      async hasRole(role) {
        try {
          return await authService.hasRole(role);
        } catch (e) {
          console.error('Failed to check role:', e);
          return false;
        }
      },

      /**
       * 检查当前用户是否可以访问指定目录
       * @param {string} path 目录路径
       * @param {string} accessType 访问类型: 'read', 'write', 'full'
       * @returns {Promise<boolean>}
       */
      async canAccessDirectory(path, accessType = 'read') {
        try {
          return await authService.canAccessDirectory(path, accessType);
        } catch (e) {
          console.error('Failed to check directory access:', e);
          return false;
        }
      },

      /**
       * 获取当前用户的所有权限
       * @returns {Promise<string[]>} 权限代码数组
       */
      async getPermissions() {
        try {
          const user = await authService.getCurrentUser();
          return user?.permissions || [];
        } catch (e) {
          console.error('Failed to get permissions:', e);
          return [];
        }
      },

      /**
       * 获取当前用户的所有角色
       * @returns {Promise<string[]>} 角色代码数组
       */
      async getRoles() {
        try {
          const user = await authService.getCurrentUser();
          return user?.roles || [];
        } catch (e) {
          console.error('Failed to get roles:', e);
          return [];
        }
      },

      /**
       * 获取当前用户可访问的目录列表
       * @returns {Promise<Array<{path: string, permissionType: string}>>}
       */
      async getAllowedDirectories() {
        try {
          const user = await authService.getCurrentUser();
          return user?.allowedDirectories || [];
        } catch (e) {
          console.error('Failed to get allowed directories:', e);
          return [];
        }
      },

      /**
       * 监听登录状态变化
       * @param {Function} callback 回调函数
       * @returns {Disposable}
       */
      onDidChangeLoginState(callback) {
        if (eventBus) {
          const handler = (data) => callback(data);
          eventBus.$on('auth-state-change', handler);
          return new Disposable(() => {
            eventBus.$off('auth-state-change', handler);
          });
        }
        return Disposable.empty();
      },

      /**
       * 监听用户信息变化
       * @param {Function} callback 回调函数
       * @returns {Disposable}
       */
      onDidChangeUser(callback) {
        if (eventBus) {
          const handler = (user) => callback(user);
          eventBus.$on('user-info-change', handler);
          return new Disposable(() => {
            eventBus.$off('user-info-change', handler);
          });
        }
        return Disposable.empty();
      }
    },

    /**
     * Utilities
     */
    Disposable,
    CancellationToken,
    CancellationTokenSource,
    CancelError,
    EventEmitter,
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
    CodeActionKind,
    ConfigurationTarget,

    /**
     * Version info
     */
    version: '2.0.0'
  };

  // Set API to ExtensionHost
  ExtensionHost.setAPI(api);
  ExtensionHost.setStore(store);

  // Initialize Monaco-dependent APIs when Monaco is available
  if (typeof window !== 'undefined') {
    const initMonaco = () => {
      if (window.monaco) {
        languagesAPI.initialize(window.monaco);
        diagnosticsAPI.initialize(window.monaco);
        ThemeRegistry.initialize(window.monaco);
        // Set store to ThemeRegistry for syncing theme settings
        if (store) {
          ThemeRegistry.setStore(store);
        }
      }
    };

    // Try to initialize immediately
    initMonaco();

    // Also try after a delay in case Monaco loads later
    setTimeout(initMonaco, 1000);
  }

  return api;
}

export default createExtensionAPI;
