/**
 * Extension System Entry Point
 * Vue plugin that installs the extension system
 */

import { ExtensionRegistry, ExtensionState } from './core/ExtensionRegistry';
import { ExtensionHost } from './core/ExtensionHost';
import { CommandRegistry } from './registries/CommandRegistry';
import { MenuRegistry } from './registries/MenuRegistry';
import { ViewRegistry } from './registries/ViewRegistry';
import { KeybindingRegistry, KeybindingWeight } from './registries/KeybindingRegistry';
import { ComponentRegistry } from './registries/ComponentRegistry';
import { PanelRegistry, PanelLocation } from './registries/PanelRegistry';
import { NotificationRegistry, NotificationSeverity } from './registries/NotificationRegistry';
import { ViewContainerRegistry } from './registries/ViewContainerRegistry';
import { ProgressRegistry, ProgressLocation } from './registries/ProgressRegistry';
import { WebviewRegistry } from './registries/WebviewRegistry';
import { createExtensionAPI } from './api/ExtensionAPI';
import { Disposable } from './core/Disposable';
import pluginService from '../services/pluginService';

// Import built-in components
import ExtensionDetail from '../components/ExtensionDetail.vue';
import WebviewPanelContent from '../components/WebviewPanelContent.vue';

let installed = false;
let api = null;

/**
 * Install the extension system into Vue
 */
export function install(Vue, options = {}) {
  if (installed) {
    console.warn('Extension system already installed');
    return;
  }

  installed = true;

  const { store, router, eventBus } = options;

  // Create the extension API
  api = createExtensionAPI({ store, router, eventBus });

  // Provide API globally
  Vue.prototype.$extension = api;
  Vue.prototype.$commands = api.commands;
  Vue.prototype.$window = api.window;
  Vue.prototype.$workspace = api.workspace;
  Vue.prototype.$editor = api.editor;

  // Create Vuex module for extensions
  if (store) {
    const extensionsModule = {
      namespaced: true,
      state: {
        extensions: [],
        activeExtensions: [],
        commands: [],
        views: []
      },
      getters: {
        extensions: state => state.extensions,
        activeExtensions: state => state.activeExtensions,
        commands: state => state.commands,
        views: state => state.views,
        getExtension: state => id => state.extensions.find(e => e.id === id),
        isExtensionActive: state => id => state.activeExtensions.includes(id)
      },
      mutations: {
        SET_EXTENSIONS(state, extensions) {
          state.extensions = extensions;
        },
        SET_ACTIVE_EXTENSIONS(state, activeExtensions) {
          state.activeExtensions = activeExtensions;
        },
        SET_COMMANDS(state, commands) {
          state.commands = commands;
        },
        SET_VIEWS(state, views) {
          state.views = views;
        },
        ADD_ACTIVE_EXTENSION(state, extensionId) {
          if (!state.activeExtensions.includes(extensionId)) {
            state.activeExtensions.push(extensionId);
          }
        },
        REMOVE_ACTIVE_EXTENSION(state, extensionId) {
          const index = state.activeExtensions.indexOf(extensionId);
          if (index > -1) {
            state.activeExtensions.splice(index, 1);
          }
        }
      },
      actions: {
        async loadExtension({ commit }, manifest) {
          const extension = ExtensionRegistry.registerExtension(manifest);
          commit('SET_EXTENSIONS', ExtensionRegistry.getExtensions());
          return extension;
        },

        async unloadExtension({ commit }, extensionId) {
          await ExtensionHost.deactivateExtension(extensionId);
          ExtensionRegistry.unregisterExtension(extensionId);
          commit('SET_EXTENSIONS', ExtensionRegistry.getExtensions());
          commit('REMOVE_ACTIVE_EXTENSION', extensionId);
        },

        async activateExtension({ commit }, extensionId) {
          // First enable the extension if disabled
          ExtensionRegistry.enableExtension(extensionId);
          // Then activate it
          await ExtensionHost.activateExtension(extensionId);
          commit('ADD_ACTIVE_EXTENSION', extensionId);
          commit('SET_EXTENSIONS', ExtensionRegistry.getExtensions());
        },

        async deactivateExtension({ commit }, extensionId) {
          await ExtensionHost.deactivateExtension(extensionId);
          commit('REMOVE_ACTIVE_EXTENSION', extensionId);
          commit('SET_EXTENSIONS', ExtensionRegistry.getExtensions());
        },

        async enableExtension({ commit }, extensionId) {
          const extension = ExtensionRegistry.getExtension(extensionId);
          if (!extension) {
            console.warn(`Extension not found: ${extensionId}`);
            return;
          }

          ExtensionRegistry.enableExtension(extensionId);
          commit('SET_EXTENSIONS', ExtensionRegistry.getExtensions());

          // 只在扩展处于 INACTIVE 状态且有启动激活事件时才激活
          if (extension.activationEvents.includes('*')) {
            const currentExt = ExtensionRegistry.getExtension(extensionId);
            if (currentExt && currentExt.state === ExtensionState.INACTIVE) {
              await ExtensionHost.activateExtension(extensionId);
              commit('ADD_ACTIVE_EXTENSION', extensionId);
            }
          }
        },

        async disableExtension({ commit }, extensionId) {
          // First deactivate if active
          await ExtensionHost.deactivateExtension(extensionId);
          ExtensionRegistry.disableExtension(extensionId);
          commit('REMOVE_ACTIVE_EXTENSION', extensionId);
          commit('SET_EXTENSIONS', ExtensionRegistry.getExtensions());
        },

        async registerCommand({ commit }, { id, handler, options }) {
          const disposable = CommandRegistry.registerCommand(id, handler, options);
          commit('SET_COMMANDS', CommandRegistry.getCommands());
          return disposable;
        },

        async executeCommand(context, { id, args }) {
          return CommandRegistry.executeCommand(id, ...args);
        },

        async registerView({ commit }, options) {
          const disposable = ViewRegistry.registerView(options);
          commit('SET_VIEWS', ViewRegistry.getViews());
          return disposable;
        }
      }
    };

    // Register module
    if (!store._modulesNamespaceMap['extensions/']) {
      store.registerModule('extensions', extensionsModule);
    }
  }

  // Sync registry state with Vuex
  ExtensionRegistry.onDidChangeExtensions(() => {
    if (store) {
      store.commit('extensions/SET_EXTENSIONS', ExtensionRegistry.getExtensions());
    }
  });

  ExtensionRegistry.onDidChangeExtensionState((extension, oldState, newState) => {
    if (store) {
      if (newState === ExtensionState.ACTIVE) {
        store.commit('extensions/ADD_ACTIVE_EXTENSION', extension.id);
      } else if (oldState === ExtensionState.ACTIVE) {
        store.commit('extensions/REMOVE_ACTIVE_EXTENSION', extension.id);
      }
    }
  });

  CommandRegistry.onDidRegisterCommand(() => {
    if (store) {
      store.commit('extensions/SET_COMMANDS', CommandRegistry.getCommands());
    }
  });

  ViewRegistry.onDidChangeViews(() => {
    if (store) {
      store.commit('extensions/SET_VIEWS', ViewRegistry.getViews());
    }
  });

  console.log('Extension system installed');
}

/**
 * Get the extension API
 */
export function getAPI() {
  return api;
}

/**
 * Register and activate an extension (used for both plugins and extensions).
 */
export async function registerBuiltinExtension(manifest) {
  const extension = ExtensionRegistry.registerExtension(manifest);
  await ExtensionHost.activateExtension(extension.id);
  return extension;
}

/**
 * Initialize the extension system.
 * Registers built-in commands, keybindings, and components,
 * then loads plugins from the backend.
 */
export async function initializeBuiltins() {
  // Register built-in commands first
  registerBuiltinCommands();

  // Register default keybindings
  registerDefaultKeybindings();

  // Register built-in components
  ComponentRegistry.register('ExtensionDetail', ExtensionDetail);
  ComponentRegistry.register('WebviewPanelContent', WebviewPanelContent);

  // Activate startup extensions (those with activationEvents: ['*'])
  await ExtensionHost.activateStartupExtensions();
}

/**
 * Initialize plugins from the backend plugin system.
 * Fetches the plugin list from the backend, registers and activates
 * any plugins that are in ACTIVE state.
 */
export async function initializePlugins() {
  try {
    const plugins = await pluginService.getPlugins();

    for (const plugin of plugins) {
      if (plugin.state === 'ACTIVE') {
        try {
          const manifest = await pluginService.getPluginManifest(plugin.id);
          if (manifest) {
            // Prefix plugin ID with "plugin." for consistent identification
            const extensionId = manifest.id.startsWith('plugin.') ? manifest.id : `plugin.${manifest.id}`;
            manifest.id = extensionId;

            await registerBuiltinExtension(manifest);
            console.log(`Plugin extension registered: ${extensionId}`);
          }
        } catch (e) {
          console.error(`Failed to register plugin ${plugin.id}:`, e);
        }
      }
    }

    console.log('Plugins initialized');
  } catch (e) {
    console.error('Failed to initialize plugins:', e);
  }
}

/**
 * Register built-in commands for the editor
 */
function registerBuiltinCommands() {
  // File commands
  CommandRegistry.registerCommand('workbench.action.files.openFolder', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('open-folder-dialog');
    }
  }, { title: 'Open Folder', category: 'File' });

  CommandRegistry.registerCommand('workbench.action.files.newFile', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('create-new-file');
    }
  }, { title: 'New File', category: 'File' });

  CommandRegistry.registerCommand('workbench.action.files.save', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('save-current-file');
    }
  }, { title: 'Save File', category: 'File' });

  CommandRegistry.registerCommand('workbench.action.files.saveAll', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('save-all-files');
    }
  }, { title: 'Save All', category: 'File' });

  // View commands
  CommandRegistry.registerCommand('workbench.action.toggleSidebar', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('toggle-sidebar');
    }
  }, { title: 'Toggle Sidebar', category: 'View' });

  CommandRegistry.registerCommand('workbench.action.toggleRightPanel', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('toggle-right-panel');
    }
  }, { title: 'Toggle Right Panel', category: 'View' });

  CommandRegistry.registerCommand('workbench.action.toggleTerminal', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('toggle-terminal');
    }
  }, { title: 'Toggle Terminal', category: 'View' });

  CommandRegistry.registerCommand('workbench.action.showExplorer', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('switch-panel', 'explorer');
    }
  }, { title: 'Show Explorer', category: 'View' });

  CommandRegistry.registerCommand('workbench.action.showSearch', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('switch-panel', 'search');
    }
  }, { title: 'Show Search', category: 'View' });

  CommandRegistry.registerCommand('workbench.action.showExtensions', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('switch-panel', 'plugin-manager');
    }
  }, { title: 'Show Extensions', category: 'View' });

  // Settings commands
  CommandRegistry.registerCommand('workbench.action.openSettings', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('open-settings-tab');
    }
  }, { title: 'Open Settings', category: 'Preferences' });

  CommandRegistry.registerCommand('workbench.action.openKeyboardShortcuts', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('open-shortcuts-tab');
    }
  }, { title: 'Open Keyboard Shortcuts', category: 'Preferences' });

  CommandRegistry.registerCommand('workbench.action.selectColorTheme', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('open-themes-picker');
    }
  }, { title: 'Color Theme', category: 'Preferences' });

  // Editor commands
  CommandRegistry.registerCommand('workbench.action.formatDocument', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('format-document');
    }
  }, { title: 'Format Document', category: 'Editor' });

  CommandRegistry.registerCommand('workbench.action.toggleWordWrap', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('toggle-word-wrap');
    }
  }, { title: 'Toggle Word Wrap', category: 'Editor' });

  CommandRegistry.registerCommand('workbench.action.toggleMinimap', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('toggle-minimap');
    }
  }, { title: 'Toggle Minimap', category: 'Editor' });

  // Navigation commands
  CommandRegistry.registerCommand('workbench.action.showCommands', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('show-command-palette');
    }
  }, { title: 'Show All Commands', category: 'Navigation' });

  CommandRegistry.registerCommand('workbench.action.quickOpen', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('show-quick-open');
    }
  }, { title: 'Quick Open', category: 'Navigation' });

  CommandRegistry.registerCommand('workbench.action.gotoLine', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('goto-line');
    }
  }, { title: 'Go to Line...', category: 'Navigation' });

  // Tab navigation commands
  CommandRegistry.registerCommand('workbench.action.nextEditor', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('next-tab');
    }
  }, { title: 'Next Editor', category: 'Navigation' });

  CommandRegistry.registerCommand('workbench.action.previousEditor', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('prev-tab');
    }
  }, { title: 'Previous Editor', category: 'Navigation' });

  CommandRegistry.registerCommand('workbench.action.closeActiveEditor', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('close-current-tab');
    }
  }, { title: 'Close Editor', category: 'File' });

  // Help commands
  CommandRegistry.registerCommand('workbench.action.openAbout', () => {
    if (api && api._eventBus) {
      api._eventBus.$emit('open-about-tab');
    }
  }, { title: 'About', category: 'Help' });

  console.log('Built-in commands registered');
}

/**
 * Register default keybindings
 *
 * Keybinding Strategy:
 * 1. Global commands (F1, Alt+P, etc.) - Handled by app at document level
 * 2. Editor commands (Ctrl+F, Alt+/, etc.) - Bridged to Monaco's built-in actions
 *
 * Editor commands are mapped to workbench.action.xxx which MonacoCommandBridge
 * translates to Monaco's internal actions (e.g., editor.action.commentLine)
 */
function registerDefaultKeybindings() {
  KeybindingRegistry.registerKeybindings([
    // ===== Global Commands (handled at app level) =====

    // Command Palette
    { key: 'f1', command: 'workbench.action.showCommands', weight: KeybindingWeight.Builtin },
    { key: 'alt+p', command: 'workbench.action.showCommands', weight: KeybindingWeight.Builtin },

    // Quick Open
    { key: 'alt+o', command: 'workbench.action.quickOpen', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+p', command: 'workbench.action.quickOpen', weight: KeybindingWeight.Builtin },

    // File Operations
    { key: 'alt+s', command: 'workbench.action.files.save', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+s', command: 'workbench.action.files.save', weight: KeybindingWeight.Builtin },
    { key: 'alt+shift+o', command: 'workbench.action.files.openFolder', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+o', command: 'workbench.action.files.openFolder', weight: KeybindingWeight.Builtin },

    // View Operations
    { key: 'alt+b', command: 'workbench.action.toggleSidebar', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+b', command: 'workbench.action.toggleSidebar', weight: KeybindingWeight.Builtin },
    { key: 'alt+shift+b', command: 'workbench.action.toggleRightPanel', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+shift+b', command: 'workbench.action.toggleRightPanel', weight: KeybindingWeight.Builtin },
    { key: 'alt+`', command: 'workbench.action.toggleTerminal', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+`', command: 'workbench.action.toggleTerminal', weight: KeybindingWeight.Builtin },

    // Panel Switching
    { key: 'alt+1', command: 'workbench.action.showExplorer', weight: KeybindingWeight.Builtin },
    { key: 'alt+2', command: 'workbench.action.showSearch', weight: KeybindingWeight.Builtin },
    { key: 'alt+3', command: 'workbench.action.showExtensions', weight: KeybindingWeight.Builtin },

    // Navigation
    { key: 'alt+g', command: 'workbench.action.gotoLine', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+g', command: 'workbench.action.gotoLine', weight: KeybindingWeight.Builtin },
    { key: 'alt+right', command: 'workbench.action.nextEditor', weight: KeybindingWeight.Builtin },
    { key: 'alt+left', command: 'workbench.action.previousEditor', weight: KeybindingWeight.Builtin },

    // Settings
    { key: 'alt+,', command: 'workbench.action.openSettings', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+,', command: 'workbench.action.openSettings', weight: KeybindingWeight.Builtin },

    // ===== Editor Commands (bridged to Monaco) =====

    // Comment - bridges to editor.action.commentLine
    { key: 'alt+/', command: 'workbench.action.toggleComment', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+/', command: 'workbench.action.toggleComment', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+shift+/', command: 'workbench.action.blockComment', weight: KeybindingWeight.Builtin },

    // Format - bridges to editor.action.formatDocument
    { key: 'alt+shift+f', command: 'workbench.action.formatDocument', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+shift+f', command: 'workbench.action.formatDocument', weight: KeybindingWeight.Builtin },

    // Line operations - bridges to Monaco actions
    { key: 'alt+up', command: 'workbench.action.moveLinesUpAction', weight: KeybindingWeight.Builtin },
    { key: 'alt+down', command: 'workbench.action.moveLinesDownAction', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+shift+up', command: 'workbench.action.copyLinesUpAction', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+shift+down', command: 'workbench.action.copyLinesDownAction', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+shift+k', command: 'workbench.action.deleteLines', weight: KeybindingWeight.Builtin },

    // Indent
    { key: 'ctrl+[', command: 'workbench.action.outdentLines', weight: KeybindingWeight.Builtin },
    { key: 'ctrl+]', command: 'workbench.action.indentLines', weight: KeybindingWeight.Builtin },
  ]);

  console.log('Default keybindings registered');
  console.log('- Global commands: F1, Alt+P, Alt+O, Alt+S, etc.');
  console.log('- Editor commands: Ctrl+/, Alt+/, Alt+Shift+F, etc. (bridged to Monaco)');
}

// Export all components
export { ExtensionRegistry, ExtensionState } from './core/ExtensionRegistry';
export { ExtensionHost } from './core/ExtensionHost';
export { CommandRegistry } from './registries/CommandRegistry';
export { MenuRegistry, MenuLocations } from './registries/MenuRegistry';
export { ViewRegistry } from './registries/ViewRegistry';
export { ComponentRegistry } from './registries/ComponentRegistry';
export { StatusBarRegistry, StatusBarAlignment } from './registries/StatusBarRegistry';
export { KeybindingRegistry, KeybindingWeight } from './registries/KeybindingRegistry';
export { PanelRegistry, PanelLocation } from './registries/PanelRegistry';
export { NotificationRegistry, NotificationSeverity } from './registries/NotificationRegistry';
export { ViewContainerRegistry } from './registries/ViewContainerRegistry';
export { ProgressRegistry, ProgressLocation } from './registries/ProgressRegistry';
export { WebviewRegistry } from './registries/WebviewRegistry';
export { Disposable, DisposableStore } from './core/Disposable';
export { EventEmitter, once, debounce, filter, map, any } from './core/EventEmitter';
export { CancellationToken, CancellationTokenSource, CancelError } from './core/CancellationToken';
export { createExtensionAPI } from './api/ExtensionAPI';
export { languagesAPI } from './api/LanguagesAPI';
export { configurationService, ConfigurationTarget } from './api/ConfigurationAPI';
export { OutputChannelRegistry } from './api/OutputChannelAPI';
export { diagnosticsAPI } from './api/DiagnosticsAPI';
export { ThemeRegistry, ColorThemeType } from './api/ThemeAPI';
export { ContributionProcessor } from './core/ContributionProcessor';
export * from './api/Types';

export default {
  install,
  getAPI,
  registerBuiltinExtension,
  initializeBuiltins,
  initializePlugins
};
