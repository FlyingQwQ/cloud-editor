/**
 * MenuRegistry - Manages menu contributions
 * Supports context menus, menu bar items, and custom menus
 */

import { Disposable } from '../core/Disposable';

/**
 * Menu locations
 */
export const MenuLocations = {
  EDITOR_CONTEXT: 'editor/context',
  EDITOR_TAB_CONTEXT: 'editor/tab/context',
  EDITOR_TITLE: 'editor/title',
  EDITOR_TITLE_CONTEXT: 'editor/title/context',
  EXPLORER_CONTEXT: 'explorer/context',
  EXPLORER_ITEM_CONTEXT: 'explorer/item/context',
  MENU_BAR_FILE: 'menu/bar/file',
  MENU_BAR_EDIT: 'menu/bar/edit',
  MENU_BAR_VIEW: 'menu/bar/view',
  MENU_BAR_HELP: 'menu/bar/help',
  SIDEBAR_TITLE: 'sidebar/title',
  STATUS_BAR: 'status/bar',
  PANEL_TITLE: 'panel/title',
  TOUCH_BAR: 'touchBar'
};

/**
 * Menu item structure
 */
export class MenuItem {
  constructor(options) {
    this.id = options.id || `menu-item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.command = options.command || null;
    this.label = options.label || '';
    this.icon = options.icon || null;
    this.group = options.group || 'navigation';
    this.order = options.order || 0;
    this.when = options.when || null;
    this.enabled = options.enabled !== false;
    this.visible = options.visible !== false;
    this.alt = options.alt || null;
    this.submenu = options.submenu || null;
    this.type = options.type || 'normal'; // normal, separator, submenu, checkbox
    this.checked = options.checked || false;
  }
}

/**
 * MenuRegistry - Singleton managing all menus
 */
class MenuRegistryClass {
  constructor() {
    this._menus = new Map();
    this._onDidChangeMenu = [];
  }

  /**
   * Register menu items at a location
   */
  registerMenuItems(location, items) {
    if (!this._menus.has(location)) {
      this._menus.set(location, []);
    }

    const menuItems = this._menus.get(location);
    const addedItems = [];

    for (const item of items) {
      const menuItem = item instanceof MenuItem ? item : new MenuItem(item);

      // Deduplicate: skip if an item with the same command already exists
      if (menuItem.command && menuItems.some(existing => existing.command === menuItem.command)) {
        console.warn(`Menu item with command '${menuItem.command}' already exists at '${location}', skipping`);
        continue;
      }

      menuItems.push(menuItem);
      addedItems.push(menuItem);
    }

    if (addedItems.length > 0) {
      this._fireDidChangeMenu(location);
    }

    return new Disposable(() => {
      const currentItems = this._menus.get(location);
      if (currentItems) {
        for (const added of addedItems) {
          const index = currentItems.indexOf(added);
          if (index > -1) {
            currentItems.splice(index, 1);
          }
        }
        this._fireDidChangeMenu(location);
      }
    });
  }

  /**
   * Register a single menu item
   */
  registerMenuItem(location, item) {
    return this.registerMenuItems(location, [item]);
  }

  /**
   * Get menu items for a location
   */
  getMenuItems(location) {
    const items = this._menus.get(location) || [];
    return this._sortMenuItems([...items]);
  }

  /**
   * Get all menu locations
   */
  getMenuLocations() {
    return Array.from(this._menus.keys());
  }

  /**
   * Check if location has menu
   */
  hasMenu(location) {
    return this._menus.has(location) && this._menus.get(location).length > 0;
  }

  /**
   * Clear menu items at location
   */
  clearMenu(location) {
    this._menus.delete(location);
    this._fireDidChangeMenu(location);
  }

  /**
   * Clear all menus
   */
  clear() {
    this._menus.clear();
  }

  /**
   * Register change listener
   */
  onDidChangeMenu(callback) {
    this._onDidChangeMenu.push(callback);
    return new Disposable(() => {
      const index = this._onDidChangeMenu.indexOf(callback);
      if (index > -1) {
        this._onDidChangeMenu.splice(index, 1);
      }
    });
  }

  /**
   * Sort menu items by group and order
   */
  _sortMenuItems(items) {
    const groupOrder = {
      'navigation': 1,
      '1_modification': 2,
      '2_cutcopypaste': 3,
      '3_compare': 4,
      '4_search': 5,
      '5_collapse': 6,
      '6_others': 7,
      '7_copy': 8,
      '8_delete': 9,
      '9_properties': 10
    };

    return items.sort((a, b) => {
      const groupA = groupOrder[a.group] || 99;
      const groupB = groupOrder[b.group] || 99;

      if (groupA !== groupB) {
        return groupA - groupB;
      }

      return a.order - b.order;
    });
  }

  _fireDidChangeMenu(location) {
    for (const callback of this._onDidChangeMenu) {
      try {
        callback(location);
      } catch (e) {
        console.error('Error in onDidChangeMenu callback:', e);
      }
    }
  }
}

// Export singleton instance
export const MenuRegistry = new MenuRegistryClass();

export default MenuRegistry;
