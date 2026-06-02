<template>
  <div class="shortcuts-page">
    <div class="shortcuts-header">
      <h1>{{ $t('shortcuts.keyboardShortcuts') }}</h1>
      <div class="search-box">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/>
          <path d="M21 21l-4.35-4.35"/>
        </svg>
        <input
          type="text"
          v-model="searchQuery"
          :placeholder="$t('shortcuts.searchShortcuts')"
          class="search-input"
        />
      </div>
    </div>

    <div class="shortcuts-content">
      <!-- Default Shortcuts -->
      <section class="shortcuts-section" v-for="category in filteredCategories" :key="category.name">
        <div class="section-header">
          <h2>{{ category.name }}</h2>
          <span class="count">{{ category.items.length }}</span>
        </div>

        <div class="shortcuts-list">
          <div
            v-for="shortcut in category.items"
            :key="shortcut.key"
            class="shortcut-item"
            :class="{ conflict: hasConflict(shortcut) }"
          >
            <div class="shortcut-info">
              <span class="shortcut-action">{{ shortcut.action }}</span>
              <span class="shortcut-desc" v-if="shortcut.description">{{ shortcut.description }}</span>
            </div>
            <div class="shortcut-key">
              <kbd v-for="key in formatKeys(shortcut.key)" :key="key" class="key">{{ key }}</kbd>
            </div>
            <div class="shortcut-source">
              <span class="source-badge" :class="shortcut.source || 'default'">
                {{ shortcut.source || $t('shortcuts.default') }}
              </span>
            </div>
            <div class="shortcut-actions">
              <button class="action-btn" @click="editShortcut(shortcut)" title="Edit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button class="action-btn" @click="resetShortcut(shortcut)" title="Reset">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="1 4 1 10 7 10"/>
                  <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Extension Keybindings -->
      <section class="shortcuts-section" v-if="extensionKeybindings.length > 0">
        <div class="section-header">
          <h2>{{ $t('shortcuts.extension') }}</h2>
          <span class="count">{{ extensionKeybindings.length }}</span>
        </div>

        <div class="shortcuts-list">
          <div
            v-for="kb in extensionKeybindings"
            :key="kb.command + kb.key"
            class="shortcut-item"
          >
            <div class="shortcut-info">
              <span class="shortcut-action">{{ getCommandTitle(kb.command) }}</span>
              <span class="shortcut-desc">{{ kb.extensionId || 'Extension' }}</span>
            </div>
            <div class="shortcut-key">
              <kbd v-for="key in formatKeys(kb.key)" :key="key" class="key">{{ key }}</kbd>
            </div>
            <div class="shortcut-source">
              <span class="source-badge extension">{{ $t('shortcuts.extension') }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- No Results -->
      <div class="no-results" v-if="filteredCategories.length === 0 && extensionKeybindings.length === 0">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="11" cy="11" r="8"/>
          <path d="M21 21l-4.35-4.35"/>
        </svg>
        <p>{{ $t('shortcuts.searchShortcuts') }} - {{ $t('common.noData') }}</p>
      </div>
    </div>

    <!-- Edit Shortcut Modal -->
    <div class="modal-overlay" v-if="editingShortcut" @click.self="cancelEdit">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ $t('shortcuts.editShortcut') }}</h3>
          <button class="close-btn" @click="cancelEdit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <div class="edit-info">
            <span class="edit-action">{{ editingShortcut.action }}</span>
          </div>
          <div class="key-input-area">
            <input
              ref="keyInput"
              type="text"
              v-model="newKeyBinding"
              :placeholder="$t('shortcuts.recordShortcut')"
              class="key-input"
              @keydown="recordKey"
            />
            <button class="clear-btn" @click="clearKeyInput">Clear</button>
          </div>
          <div class="conflict-warning" v-if="editConflict">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            <span>{{ $t('shortcuts.conflict') }}: {{ editConflict.action }}</span>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn secondary" @click="cancelEdit">{{ $t('common.cancel') }}</button>
          <button class="btn primary" @click="saveEdit" :disabled="!newKeyBinding">{{ $t('common.confirm') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { shortcuts } from '../utils/shortcuts';
import { KeybindingRegistry } from '../extensions/registries/KeybindingRegistry';
import { CommandRegistry } from '../extensions/registries/CommandRegistry';

export default {
  name: 'ShortcutsPage',

  data() {
    return {
      searchQuery: '',
      editingShortcut: null,
      newKeyBinding: '',
      editConflict: null,
      userKeybindings: {} // User-customized keybindings
    };
  },

  computed: {
    filteredCategories() {
      const query = this.searchQuery.toLowerCase();
      const result = [];

      for (const category of shortcuts) {
        const filteredItems = category.items.filter(item => {
          const actionMatch = item.action.toLowerCase().includes(query);
          const keyMatch = item.key.toLowerCase().includes(query);
          const descMatch = item.description && item.description.toLowerCase().includes(query);
          return actionMatch || keyMatch || descMatch;
        });

        if (filteredItems.length > 0) {
          result.push({
            name: category.category,
            items: filteredItems.map(item => ({
              ...item,
              key: this.userKeybindings[item.action] || item.key,
              source: this.userKeybindings[item.action] ? 'user' : 'default'
            }))
          });
        }
      }

      return result;
    },

    extensionKeybindings() {
      const query = this.searchQuery.toLowerCase();
      const allKeybindings = KeybindingRegistry.getKeybindings();

      return allKeybindings.filter(kb => {
        if (!kb.extensionId) return false;
        const keyMatch = kb.key.toLowerCase().includes(query);
        const commandMatch = kb.command.toLowerCase().includes(query);
        return keyMatch || commandMatch;
      });
    }
  },

  created() {
    // Load user keybindings from localStorage
    const saved = localStorage.getItem('userKeybindings');
    if (saved) {
      try {
        this.userKeybindings = JSON.parse(saved);
      } catch (e) {
        // Ignore parse errors
      }
    }
  },

  methods: {
    formatKeys(keyStr) {
      return keyStr.split('+').map(k => {
        // Format key names
        const keyMap = {
          'ctrl': 'Ctrl',
          'alt': 'Alt',
          'shift': 'Shift',
          'meta': '⌘',
          'cmd': '⌘',
          'escape': 'Esc',
          'enter': 'Enter',
          'tab': 'Tab',
          'backspace': '⌫',
          'delete': 'Del',
          'arrowup': '↑',
          'arrowdown': '↓',
          'arrowleft': '←',
          'arrowright': '→',
          'space': 'Space'
        };
        return keyMap[k.toLowerCase()] || k.toUpperCase();
      });
    },

    hasConflict(shortcut) {
      // Check if this keybinding conflicts with another
      const allShortcuts = shortcuts.flatMap(c => c.items);
      const sameKey = allShortcuts.filter(s => s.key === shortcut.key && s.action !== shortcut.action);
      return sameKey.length > 0;
    },

    getCommandTitle(commandId) {
      const command = CommandRegistry.getCommand(commandId);
      return command?.title || commandId;
    },

    editShortcut(shortcut) {
      this.editingShortcut = shortcut;
      this.newKeyBinding = shortcut.key;
      this.editConflict = null;
    },

    recordKey(event) {
      event.preventDefault();
      event.stopPropagation();

      const parts = [];
      if (event.ctrlKey) parts.push('Ctrl');
      if (event.altKey) parts.push('Alt');
      if (event.shiftKey) parts.push('Shift');
      if (event.metaKey) parts.push('Meta');

      let key = event.key;
      if (key === ' ') key = 'Space';
      if (key.length === 1) key = key.toUpperCase();
      else key = key.charAt(0).toUpperCase() + key.slice(1);

      // Ignore modifier keys themselves
      const modifierKeys = ['Control', 'Alt', 'Shift', 'Meta'];
      if (!modifierKeys.includes(event.key)) {
        parts.push(key);
        this.newKeyBinding = parts.join('+');

        // Check for conflicts
        this.checkConflict(this.newKeyBinding);
      }
    },

    checkConflict(newKey) {
      const allShortcuts = shortcuts.flatMap(c => c.items);
      const conflict = allShortcuts.find(s =>
        s.key === newKey && s.action !== this.editingShortcut.action
      );
      this.editConflict = conflict || null;
    },

    clearKeyInput() {
      this.newKeyBinding = '';
      this.editConflict = null;
    },

    cancelEdit() {
      this.editingShortcut = null;
      this.newKeyBinding = '';
      this.editConflict = null;
    },

    saveEdit() {
      if (!this.newKeyBinding || !this.editingShortcut) return;

      // Save user keybinding
      this.userKeybindings[this.editingShortcut.action] = this.newKeyBinding;
      localStorage.setItem('userKeybindings', JSON.stringify(this.userKeybindings));

      // Update KeybindingRegistry
      // This would need proper implementation with the registry

      this.cancelEdit();
    },

    resetShortcut(shortcut) {
      // Remove user customization
      delete this.userKeybindings[shortcut.action];
      localStorage.setItem('userKeybindings', JSON.stringify(this.userKeybindings));
    }
  }
};
</script>

<style scoped>
.shortcuts-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
}

.shortcuts-header {
  padding: 16px 24px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.shortcuts-header h1 {
  font-size: 18px;
  font-weight: 500;
  color: var(--text-primary);
  margin: 0;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 6px;
  padding: 6px 12px;
  flex: 1;
  max-width: 300px;
}

.search-box svg {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.search-input {
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
  width: 100%;
}

.search-input::placeholder {
  color: var(--text-tertiary);
}

.shortcuts-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.shortcuts-section {
  margin-bottom: 24px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding-left: 4px;
}

.section-header h2 {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.section-header .count {
  font-size: 11px;
  color: var(--text-tertiary);
  background: var(--bg-tertiary);
  padding: 2px 8px;
  border-radius: 10px;
}

.shortcuts-list {
  background: var(--bg-secondary);
  border-radius: 8px;
  border: 1px solid var(--border-primary);
  overflow: hidden;
}

.shortcut-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-primary);
  transition: background 0.15s ease;
}

.shortcut-item:last-child {
  border-bottom: none;
}

.shortcut-item:hover {
  background: var(--bg-tertiary);
}

.shortcut-item.conflict {
  background: rgba(224, 108, 117, 0.1);
}

.shortcut-info {
  flex: 1;
  min-width: 0;
}

.shortcut-action {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.shortcut-desc {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.shortcut-key {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 16px;
}

.key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 22px;
  padding: 0 6px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  font-size: 11px;
  font-family: 'JetBrains Mono', monospace;
  color: var(--text-primary);
  box-shadow: 0 1px 0 var(--border-primary);
}

.shortcut-source {
  margin-left: 12px;
}

.source-badge {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 10px;
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.source-badge.default {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.source-badge.user {
  background: rgba(97, 175, 239, 0.2);
  color: var(--accent-primary);
}

.source-badge.extension {
  background: rgba(152, 195, 121, 0.2);
  color: var(--accent-success);
}

.shortcut-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 12px;
  opacity: 0;
  transition: opacity 0.15s ease;
}

.shortcut-item:hover .shortcut-actions {
  opacity: 1;
}

.action-btn {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.no-results {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px;
  color: var(--text-secondary);
}

.no-results svg {
  opacity: 0.5;
  margin-bottom: 16px;
}

.no-results p {
  font-size: 14px;
  margin: 0;
}

/* Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: var(--bg-secondary);
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  min-width: 400px;
  max-width: 500px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-primary);
}

.modal-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: var(--text-primary);
}

.close-btn {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
}

.close-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.modal-body {
  padding: 20px;
}

.edit-info {
  margin-bottom: 16px;
}

.edit-action {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.key-input-area {
  display: flex;
  align-items: center;
  gap: 8px;
}

.key-input {
  flex: 1;
  padding: 12px 16px;
  background: var(--bg-tertiary);
  border: 2px solid var(--accent-primary);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 14px;
  font-family: 'JetBrains Mono', monospace;
  outline: none;
}

.key-input::placeholder {
  color: var(--text-tertiary);
}

.clear-btn {
  padding: 8px 16px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
}

.clear-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.conflict-warning {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 8px 12px;
  background: rgba(224, 108, 117, 0.1);
  border-radius: 6px;
  color: var(--accent-error);
  font-size: 12px;
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 20px;
  border-top: 1px solid var(--border-primary);
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.btn.secondary {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.btn.secondary:hover {
  background: var(--bg-hover);
}

.btn.primary {
  background: var(--accent-primary);
  color: var(--bg-secondary);
}

.btn.primary:hover {
  filter: brightness(1.1);
}

.btn.primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>