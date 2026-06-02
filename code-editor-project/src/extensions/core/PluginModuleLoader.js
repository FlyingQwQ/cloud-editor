/**
 * PluginModuleLoader - Dynamically loads and executes plugin JavaScript modules
 * fetched from the backend plugin API.
 *
 * Supports two module formats:
 * 1. IIFE bundles (from Vite/rollup build) - The bundle uses window.Vue as global,
 *    assigns exports to window.__pluginExports, and reads host dependencies from
 *    window.__pluginSandbox.
 * 2. CJS-style modules - Simple modules using exports/module.exports,
 *    executed via Function constructor with injected parameters.
 *
 * CSS handling: If a plugin's web/ directory contains style.css, it is fetched
 * and injected into the document as a <style> element.
 */

import Vue from 'vue/dist/vue.esm.js';
import Vuex from 'vuex';
import { fetchPluginEntry, getPluginAssetUrl } from '../../services/pluginService';
import { ExtensionHost } from './ExtensionHost';

// Cache loaded modules to avoid re-fetching
const moduleCache = new Map();

// Track injected <style> elements for cleanup
const styleElements = new Map();

class PluginModuleLoader {

  /**
   * Load a plugin's frontend module from the backend.
   *
   * @param {string} pluginId Plugin identifier (e.g., "plugin.ai-agent")
   * @param {Object} extensionApi ExtensionAPI object passed to activate()
   * @returns {Promise<Object>} Module exports with activate/deactivate functions
   */
  async loadModule(pluginId, extensionApi) {
    // Check cache first
    if (moduleCache.has(pluginId)) {
      return moduleCache.get(pluginId);
    }

    try {
      // 1. Fetch the entry JS source code from backend
      const jsSource = await fetchPluginEntry(pluginId);

      if (!jsSource || jsSource.trim().length === 0) {
        console.warn(`Plugin ${pluginId} has empty entry JS`);
        return { activate: null, deactivate: null };
      }

      // 2. Get the Vuex store from ExtensionHost
      const store = ExtensionHost.getStore();

      // 3. Load and inject CSS if available
      await this._loadCSS(pluginId);

      // 4. Detect module format and execute accordingly
      const result = this._executeModule(jsSource, pluginId, extensionApi, store);

      moduleCache.set(pluginId, result);
      console.log(`Plugin module loaded: ${pluginId}`);
      return result;

    } catch (e) {
      console.error(`Failed to load plugin module ${pluginId}:`, e);
      moduleCache.delete(pluginId);
      throw e;
    }
  }

  /**
   * Execute a plugin module, detecting its format.
   */
  _executeModule(jsSource, pluginId, extensionApi, store) {
    const isIIFE = this._detectIIFE(jsSource);

    if (isIIFE) {
      return this._executeIIFE(jsSource, pluginId, extensionApi, store);
    } else {
      return this._executeCJS(jsSource, pluginId, extensionApi, store);
    }
  }

  /**
   * Detect if the JS source is an IIFE bundle.
   */
  _detectIIFE(jsSource) {
    const trimmed = jsSource.trim();
    return trimmed.startsWith('var ') ||
           trimmed.startsWith('let ') ||
           trimmed.startsWith('const ') ||
           trimmed.startsWith('(function') ||
           (trimmed.includes('window.') && !trimmed.includes('module.exports'));
  }

  /**
   * Execute an IIFE-format module bundle.
   *
   * The sandbox (window.__pluginSandbox) is NOT cleaned up after IIFE execution
   * because the IIFE only DEFINES activate/deactivate — it doesn't call them.
   * When ExtensionHost calls activate() later, the plugin reads
   * store/eventBus/api from window.__pluginSandbox.
   *
   * Since store and eventBus are shared across all plugins, and api is passed
   * as a parameter to activate(), keeping the sandbox is safe even when
   * multiple plugins load sequentially.
   */
  _executeIIFE(jsSource, pluginId, extensionApi, store) {
    const eventBus = extensionApi._eventBus || null;

    // Inject host dependencies
    window.__pluginSandbox = {
      api: extensionApi,
      store: store,
      eventBus: eventBus,
      httpApi: extensionApi._httpApi || null
    };

    // Vue and Vuex are listed as externals in plugin Vite configs
    // Always set to full build (with compiler) for template string support
    window.Vue = Vue;
    window.Vuex = Vuex;

    // Save previous __pluginExports
    const prevPluginExports = window.__pluginExports;
    window.__pluginExports = {};

    try {
      // Execute the IIFE bundle
      const fn = new Function(jsSource);
      fn();

      // Read exports from window.__pluginExports
      const result = window.__pluginExports;

      // Restore __pluginExports only (NOT __pluginSandbox — plugins need it during activate())
      window.__pluginExports = prevPluginExports;

      return result || {};

    } catch (e) {
      window.__pluginExports = prevPluginExports;
      console.error(`Failed to execute IIFE module for ${pluginId}:`, e);
      throw e;
    }
  }

  /**
   * Execute a CJS-format module (using exports/module.exports).
   */
  _executeCJS(jsSource, pluginId, extensionApi, store) {
    const moduleExports = {};
    const module = { exports: moduleExports };
    const eventBus = extensionApi._eventBus || null;

    const fn = new Function(
      'exports', 'module', 'Vue', 'api', 'store', 'eventBus',
      jsSource
    );

    fn(
      moduleExports,
      module,
      Vue,
      extensionApi,
      store,
      eventBus
    );

    return module.exports || moduleExports;
  }

  /**
   * Load and inject a plugin's CSS file if it exists.
   * The CSS is injected as a <style> element in document.head.
   */
  async _loadCSS(pluginId) {
    // Remove any previously injected style for this plugin
    const existingStyle = styleElements.get(pluginId);
    if (existingStyle && existingStyle.parentNode) {
      existingStyle.parentNode.removeChild(existingStyle);
    }

    try {
      const url = getPluginAssetUrl(pluginId, 'style.css');
      const response = await fetch(url, {
        headers: {
          'Authorization': localStorage.getItem('authToken') || ''
        }
      });

      if (response.ok) {
        const css = await response.text();
        if (css && css.trim().length > 0) {
          const styleEl = document.createElement('style');
          styleEl.setAttribute('data-plugin', pluginId);
          styleEl.textContent = css;
          document.head.appendChild(styleEl);
          styleElements.set(pluginId, styleEl);
        }
      }
      // 404 is fine — not all plugins have CSS
    } catch (e) {
      // Non-critical — CSS loading failure shouldn't break the plugin
      console.warn(`Could not load CSS for plugin ${pluginId}:`, e.message);
    }
  }

  /**
   * Load a Vue component from a plugin's web/ directory.
   * The component JS must be pre-compiled (not raw .vue files).
   *
   * @param {string} pluginId Plugin identifier
   * @param {string} componentPath Relative path to component JS in web/ directory
   * @param {Object} extensionApi ExtensionAPI object
   * @returns {Promise<Object|null>} Vue component options object
   */
  async loadComponent(pluginId, componentPath, extensionApi) {
    try {
      const url = getPluginAssetUrl(pluginId, componentPath);
      const response = await fetch(url, {
        headers: {
          'Authorization': localStorage.getItem('authToken') || ''
        }
      });

      if (!response.ok) {
        console.error(`Failed to fetch component ${componentPath} from plugin ${pluginId}`);
        return null;
      }

      const jsSource = await response.text();
      const store = ExtensionHost.getStore();
      return this._executeModule(jsSource, `${pluginId}:${componentPath}`, extensionApi, store);

    } catch (e) {
      console.error(`Failed to load component ${componentPath} from plugin ${pluginId}:`, e);
      return null;
    }
  }

  /**
   * Clear the module cache for a specific plugin or all plugins.
   * Also removes injected CSS styles.
   * Used when a plugin is stopped or reloaded.
   *
   * @param {string|null} pluginId Plugin ID to clear, or null to clear all
   */
  clearCache(pluginId) {
    if (pluginId) {
      moduleCache.delete(pluginId);

      // Remove injected CSS
      const styleEl = styleElements.get(pluginId);
      if (styleEl && styleEl.parentNode) {
        styleEl.parentNode.removeChild(styleEl);
      }
      styleElements.delete(pluginId);
    } else {
      moduleCache.clear();

      // Remove all injected plugin styles
      styleElements.forEach((styleEl) => {
        if (styleEl.parentNode) {
          styleEl.parentNode.removeChild(styleEl);
        }
      });
      styleElements.clear();
    }
  }
}

// Export singleton instance
export const pluginModuleLoader = new PluginModuleLoader();
export default pluginModuleLoader;
