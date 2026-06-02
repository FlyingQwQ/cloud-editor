/**
 * ContributionProcessor - Processes extension contributions
 * Automatically registers commands, menus, keybindings, etc. from extension manifest
 */

import { Disposable, DisposableStore } from '../core/Disposable';
import { CommandRegistry } from '../registries/CommandRegistry';
import { MenuRegistry } from '../registries/MenuRegistry';
import { ViewRegistry } from '../registries/ViewRegistry';
import { ViewContainerRegistry } from '../registries/ViewContainerRegistry';
import { PanelRegistry } from '../registries/PanelRegistry';

/**
 * ContributionProcessor class
 */
export class ContributionProcessor {
  constructor(extension, api) {
    this._extension = extension;
    this._api = api;
    this._disposables = new DisposableStore();
    this._commands = new Map(); // command id -> handler
  }

  /**
   * Process all contributions from the extension
   */
  process() {
    const contributes = this._extension.contributes;
    if (!contributes) return;

    // Process each contribution type
    if (contributes.commands) {
      this._processCommands(contributes.commands);
    }

    if (contributes.menus) {
      this._processMenus(contributes.menus);
    }

    if (contributes.keybindings) {
      this._processKeybindings(contributes.keybindings);
    }

    if (contributes.views) {
      this._processViews(contributes.views);
    }

    if (contributes.viewsContainers) {
      this._processViewsContainers(contributes.viewsContainers);
    }

    if (contributes.panels) {
      this._processPanels(contributes.panels);
    }

    if (contributes.configuration) {
      this._processConfiguration(contributes.configuration);
    }

    if (contributes.languages) {
      this._processLanguages(contributes.languages);
    }

    if (contributes.themes) {
      this._processThemes(contributes.themes);
    }

    if (contributes.snippets) {
      this._processSnippets(contributes.snippets);
    }
  }

  /**
   * Register a command handler
   * @param {string} commandId - Command ID
   * @param {function} handler - Command handler
   */
  registerCommandHandler(commandId, handler) {
    this._commands.set(commandId, handler);
  }

  /**
   * Process commands contribution
   * @private
   */
  _processCommands(commands) {
    for (const cmd of commands) {
      try {
        // Support both VS Code format (cmd.id) and internal format (cmd.command)
        const commandId = cmd.command || cmd.id;
        if (!commandId) {
          console.warn(`Command contribution missing command/id field:`, cmd);
          continue;
        }

        // If command already registered by activate(), skip registration
        // but update title/category metadata if the existing command lacks them
        const existing = CommandRegistry.getCommand(commandId);
        if (existing) {
          if (!existing.title || existing.title === commandId) {
            existing.title = cmd.title;
          }
          if (!existing.category) {
            existing.category = cmd.category || this._extension.name;
          }
          continue;
        }

        // Register placeholder handler for commands not registered by activate()
        const handler = (...args) => {
          const customHandler = this._commands.get(commandId);
          if (customHandler) {
            return customHandler(...args);
          }
          console.log(`Command ${commandId} executed with args:`, args);
          return undefined;
        };

        const disposable = CommandRegistry.registerCommand(
          commandId,
          handler,
          {
            title: cmd.title,
            category: cmd.category || this._extension.name,
            icon: cmd.icon
          }
        );

        this._disposables.add(disposable);
      } catch (e) {
        const commandId = cmd.command || cmd.id;
        console.error(`Error registering command ${commandId}:`, e);
      }
    }
  }

  /**
   * Process menus contribution
   * @private
   */
  _processMenus(menus) {
    for (const [location, items] of Object.entries(menus)) {
      try {
        const menuItems = items.map(item => {
          // Preserve the label field from manifest/contributes
          let label = item.label;

          // If no explicit label, resolve from the command's title in CommandRegistry
          if (!label && item.command) {
            const command = CommandRegistry.getCommand(item.command);
            if (command && command.title) {
              label = command.category ? `${command.category}: ${command.title}` : command.title;
            }
          }

          return {
            command: item.command,
            label: label || item.command,
            group: item.group || 'navigation',
            order: item.order || 0,
            when: item.when,
            alt: item.alt
          };
        });

        const disposable = MenuRegistry.registerMenuItems(location, menuItems);
        this._disposables.add(disposable);
      } catch (e) {
        console.error(`Error registering menu ${location}:`, e);
      }
    }
  }

  /**
   * Process keybindings contribution
   * @private
   */
  _processKeybindings(keybindings) {
    // Keybindings need to be registered with the shortcut manager
    // For now, emit an event that can be handled by the main app
    if (this._api._eventBus) {
      this._api._eventBus.$emit('extension-keybindings', {
        extensionId: this._extension.id,
        keybindings
      });
    }

    // Store keybindings for later registration
    this._extension._keybindings = keybindings;
  }

  /**
   * Process views contribution
   * @private
   */
  _processViews(views) {
    for (const [location, viewList] of Object.entries(views)) {
      for (const view of viewList) {
        try {
          // Views need a component, which should be provided by the extension
          // For now, create a placeholder
          const viewOptions = {
            id: view.id,
            title: view.name,
            when: view.when,
            order: view.order || 0,
            location: location === 'explorer' ? 'sidebar' : location
          };

          // Don't register if no component - extension should register views manually
          console.log(`View contribution: ${view.id} for ${location}`, viewOptions);
        } catch (e) {
          console.error(`Error processing view ${view.id}:`, e);
        }
      }
    }
  }

  /**
   * Process viewsContainers contribution
   * @private
   */
  _processViewsContainers(containers) {
    for (const [location, containerList] of Object.entries(containers)) {
      for (const container of containerList) {
        try {
          const disposable = ViewContainerRegistry.registerContainer({
            id: container.id,
            title: container.title,
            icon: container.icon,
            order: container.order || 100
          });
          this._disposables.add(disposable);

          // Register views in this container if specified
          if (container.views) {
            for (const view of container.views) {
              const viewDisposable = ViewContainerRegistry.registerView(container.id, {
                id: view.id,
                name: view.name,
                component: view.component,
                order: view.order || 0,
                when: view.when
              });
              this._disposables.add(viewDisposable);
            }
          }

          console.log(`ViewsContainer registered: ${container.id} for ${location}`);
        } catch (e) {
          console.error(`Error processing viewsContainer ${container.id}:`, e);
        }
      }
    }
  }

  /**
   * Process panels contribution
   * @private
   */
  _processPanels(panels) {
    for (const panel of panels) {
      try {
        const panelOptions = {
          id: panel.id,
          title: panel.title,
          icon: panel.icon,
          location: panel.location || 'bottom',
          order: panel.order || 0,
          visible: panel.visible !== false
        };

        // Component should be registered by extension manually
        // Just log the panel contribution
        console.log(`Panel contribution: ${panel.id}`, panelOptions);

        // Emit event for panel registration
        if (this._api._eventBus) {
          this._api._eventBus.$emit('extension-panel', {
            extensionId: this._extension.id,
            panel: panelOptions
          });
        }
      } catch (e) {
        console.error(`Error processing panel ${panel.id}:`, e);
      }
    }
  }

  /**
   * Process configuration contribution
   * @private
   */
  _processConfiguration(configuration) {
    if (Array.isArray(configuration)) {
      for (const config of configuration) {
        this._registerConfiguration(config);
      }
    } else {
      this._registerConfiguration(configuration);
    }
  }

  /**
   * Register a configuration schema
   * @private
   */
  _registerConfiguration(config) {
    if (!config.title || !config.properties) return;

    // Store configuration schema for the settings page
    const configKey = this._extension.id;

    if (this._api._eventBus) {
      this._api._eventBus.$emit('extension-configuration', {
        extensionId: this._extension.id,
        configuration: config
      });
    }

    console.log(`Configuration contribution from ${configKey}:`, config);
  }

  /**
   * Process languages contribution
   * @private
   */
  _processLanguages(languages) {
    for (const lang of languages) {
      try {
        console.log(`Language contribution: ${lang.id}`, lang);

        // Register language with Monaco if available
        if (this._api.languages && this._api.languages._registerLanguage) {
          this._api.languages._registerLanguage(lang);
        }
      } catch (e) {
        console.error(`Error processing language ${lang.id}:`, e);
      }
    }
  }

  /**
   * Process themes contribution
   * @private
   */
  _processThemes(themes) {
    for (const theme of themes) {
      try {
        console.log(`Theme contribution: ${theme.id || theme.label}`, theme);

        // Emit event for theme registration
        if (this._api._eventBus) {
          this._api._eventBus.$emit('extension-theme', {
            extensionId: this._extension.id,
            theme
          });
        }
      } catch (e) {
        console.error(`Error processing theme:`, e);
      }
    }
  }

  /**
   * Process snippets contribution
   * @private
   */
  _processSnippets(snippets) {
    for (const snippet of snippets) {
      try {
        console.log(`Snippet contribution: ${snippet.language}`, snippet);

        // Emit event for snippet registration
        if (this._api._eventBus) {
          this._api._eventBus.$emit('extension-snippets', {
            extensionId: this._extension.id,
            snippets: snippet
          });
        }
      } catch (e) {
        console.error(`Error processing snippets:`, e);
      }
    }
  }

  /**
   * Get all registered commands
   * @returns {string[]}
   */
  getCommands() {
    return Array.from(this._commands.keys());
  }

  /**
   * Execute a contributed command
   * @param {string} commandId
   * @param {...any} args
   * @returns {any}
   */
  executeCommand(commandId, ...args) {
    const handler = this._commands.get(commandId);
    if (handler) {
      return handler(...args);
    }
    return undefined;
  }

  /**
   * Dispose all contributions
   */
  dispose() {
    this._disposables.dispose();
    this._commands.clear();
  }
}

/**
 * Process extension contributions
 * @param {object} extension - Extension object
 * @param {object} api - Extension API
 * @returns {ContributionProcessor}
 */
export function processContributions(extension, api) {
  const processor = new ContributionProcessor(extension, api);
  processor.process();
  return processor;
}

export default ContributionProcessor;
