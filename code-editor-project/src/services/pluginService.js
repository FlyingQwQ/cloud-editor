import api from './api';

/**
 * Plugin service - communicates with the backend plugin management API.
 */

const PLUGIN_API_BASE = '/plugins';

/**
 * Fetch all available plugins from the backend.
 * @returns {Promise<Array>} List of plugin info objects
 */
export async function getPlugins() {
  try {
    const result = await api.get(PLUGIN_API_BASE);
    return result || [];
  } catch (e) {
    console.error('Failed to fetch plugins:', e);
    return [];
  }
}

/**
 * Get details of a specific plugin.
 * @param {string} pluginId Plugin identifier
 * @returns {Promise<Object|null>} Plugin info object
 */
export async function getPlugin(pluginId) {
  try {
    return await api.get(`${PLUGIN_API_BASE}/${pluginId}`);
  } catch (e) {
    console.error(`Failed to fetch plugin ${pluginId}:`, e);
    return null;
  }
}

/**
 * Start a plugin. Requires admin role.
 * @param {string} pluginId Plugin identifier
 * @returns {Promise<Object>} Result with success flag
 */
export async function startPlugin(pluginId) {
  try {
    return await api.post(`${PLUGIN_API_BASE}/${pluginId}/start`);
  } catch (e) {
    console.error(`Failed to start plugin ${pluginId}:`, e);
    return { success: false, error: e.message };
  }
}

/**
 * Stop a plugin. Requires admin role.
 * @param {string} pluginId Plugin identifier
 * @returns {Promise<Object>} Result with success flag
 */
export async function stopPlugin(pluginId) {
  try {
    return await api.post(`${PLUGIN_API_BASE}/${pluginId}/stop`);
  } catch (e) {
    console.error(`Failed to stop plugin ${pluginId}:`, e);
    return { success: false, error: e.message };
  }
}

/**
 * Unload and remove a plugin. Requires admin role.
 * @param {string} pluginId Plugin identifier
 * @returns {Promise<Object>} Result with success flag
 */
export async function deletePlugin(pluginId) {
  try {
    return await api.delete(`${PLUGIN_API_BASE}/${pluginId}`);
  } catch (e) {
    console.error(`Failed to delete plugin ${pluginId}:`, e);
    return { success: false, error: e.message };
  }
}

/**
 * Get the frontend manifest.json from a plugin.
 * @param {string} pluginId Plugin identifier
 * @returns {Promise<Object|null>} Manifest object
 */
export async function getPluginManifest(pluginId) {
  try {
    return await api.get(`${PLUGIN_API_BASE}/${pluginId}/manifest`);
  } catch (e) {
    console.error(`Failed to fetch manifest for plugin ${pluginId}:`, e);
    return null;
  }
}

/**
 * Strip the "plugin." prefix from a frontend extension ID
 * to get the raw backend plugin ID.
 * Frontend uses "plugin.ai-agent" but backend expects "ai-agent".
 */
function toRawPluginId(pluginId) {
  return pluginId.startsWith('plugin.') ? pluginId.substring(7) : pluginId;
}

/**
 * Get the URL for a plugin's frontend asset.
 * @param {string} pluginId Plugin identifier (may be prefixed with "plugin.")
 * @param {string} assetPath Relative path within web/ directory
 * @returns {string} Full URL to the asset
 */
export function getPluginAssetUrl(pluginId, assetPath) {
  const rawId = toRawPluginId(pluginId);
  return `${api.defaults.baseURL}${PLUGIN_API_BASE}/${rawId}/web/${assetPath}`;
}

/**
 * Fetch a plugin's frontend entry JavaScript module.
 * @param {string} pluginId Plugin identifier (may be prefixed with "plugin.")
 * @returns {Promise<string>} JavaScript source code
 */
export async function fetchPluginEntry(pluginId) {
  try {
    const url = getPluginAssetUrl(pluginId, 'index.js');
    const response = await fetch(url, {
      headers: {
        'Authorization': localStorage.getItem('authToken') || ''
      }
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.text();
  } catch (e) {
    console.error(`Failed to fetch entry JS for plugin ${pluginId}:`, e);
    throw e;
  }
}

export default {
  getPlugins,
  getPlugin,
  startPlugin,
  stopPlugin,
  deletePlugin,
  getPluginManifest,
  getPluginAssetUrl,
  fetchPluginEntry
};