<template>
  <div class="command-palette-overlay" v-if="visible" @click.self="close">
    <div class="command-palette">
      <div class="palette-input-wrapper">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="4 17 10 11 4 5"/>
          <line x1="12" y1="19" x2="20" y2="19"/>
        </svg>
        <input
          ref="input"
          type="text"
          v-model="query"
          :placeholder="$t('commandPalette.placeholder')"
          class="palette-input"
          @keydown="handleKeydown"
        />
      </div>

      <div class="palette-content" v-if="filteredCommands.length > 0 || (showRecent && recentCommands.length > 0 && !query)">
        <!-- Recent Commands -->
        <div class="command-group" v-if="showRecent && recentCommands.length > 0 && !query">
          <div class="group-header">{{ $t('commandPalette.recentCommands') }}</div>
          <div
            v-for="(cmd, index) in recentCommands"
            :key="'recent-' + cmd.id"
            class="command-item"
            :class="{ selected: selectedIndex === index }"
            @click="executeCommand(cmd)"
            @mouseenter="selectedIndex = index"
          >
            <div class="command-info">
              <span class="command-title">{{ cmd.title }}</span>
              <span class="command-category" v-if="cmd.category">{{ cmd.category }}</span>
            </div>
            <div class="command-shortcut" v-if="cmd.shortcut">
              <kbd v-for="key in formatKeys(cmd.shortcut)" :key="key" class="key">{{ key }}</kbd>
            </div>
          </div>
        </div>

        <!-- All Commands -->
        <div class="command-group" v-if="displayCommands.length > 0">
          <div class="group-header" v-if="showRecent && recentCommands.length > 0 && !query">
            {{ $t('commandPalette.allCommands') }}
          </div>
          <div
            v-for="(cmd, index) in displayCommands"
            :key="cmd.id"
            class="command-item"
            :class="{ selected: selectedIndex === getAbsoluteIndex(index) }"
            @click="executeCommand(cmd)"
            @mouseenter="selectedIndex = getAbsoluteIndex(index)"
          >
            <div class="command-info">
              <span class="command-title">{{ cmd.title }}</span>
              <span class="command-category" v-if="cmd.category">{{ cmd.category }}</span>
            </div>
            <div class="command-shortcut" v-if="cmd.shortcut">
              <kbd v-for="key in formatKeys(cmd.shortcut)" :key="key" class="key">{{ key }}</kbd>
            </div>
          </div>
        </div>
      </div>

      <div class="palette-empty" v-else>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="11" cy="11" r="8"/>
          <path d="M21 21l-4.35-4.35"/>
        </svg>
        <p>{{ $t('commandPalette.noResults') }}</p>
      </div>

      <div class="palette-footer">
        <div class="footer-hint">
          <kbd class="key small">↑↓</kbd> Navigate
        </div>
        <div class="footer-hint">
          <kbd class="key small">Enter</kbd> Select
        </div>
        <div class="footer-hint">
          <kbd class="key small">Esc</kbd> Close
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { CommandRegistry } from '../extensions/registries/CommandRegistry';
import { KeybindingRegistry } from '../extensions/registries/KeybindingRegistry';

export default {
  name: 'CommandPalette',

  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },

  data() {
    return {
      query: '',
      selectedIndex: 0,
      recentCommands: [],
      showRecent: true
    };
  },

  computed: {
    allCommands() {
      const commands = CommandRegistry.getCommands();
      return commands.map(cmd => ({
        id: cmd.id,
        title: cmd.title || cmd.id,
        category: cmd.category,
        shortcut: this.getShortcut(cmd.id),
        handler: cmd.handler
      }));
    },

    filteredCommands() {
      const query = this.query.toLowerCase().trim();

      if (!query) {
        return this.allCommands;
      }

      return this.allCommands.filter(cmd => {
        const title = (cmd.title || cmd.id || '').toLowerCase();
        const id = (cmd.id || '').toLowerCase();
        const titleMatch = title.includes(query);
        const categoryMatch = cmd.category && cmd.category.toLowerCase().includes(query);
        const idMatch = id.includes(query);
        return titleMatch || categoryMatch || idMatch;
      });
    },

    displayCommands() {
      // If showing recent and no query, skip recent commands in all commands
      if (this.showRecent && this.recentCommands.length > 0 && !this.query) {
        const recentIds = new Set(this.recentCommands.map(c => c.id));
        return this.filteredCommands.filter(c => !recentIds.has(c.id));
      }
      return this.filteredCommands;
    }
  },

  watch: {
    visible(newVal) {
      if (newVal) {
        this.query = '';
        this.selectedIndex = 0;
        this.loadRecentCommands();
        this.$nextTick(() => {
          this.$refs.input?.focus();
        });
      }
    },

    query() {
      this.selectedIndex = 0;
    }
  },

  methods: {
    close() {
      this.$emit('close');
    },

    handleKeydown(event) {
      const totalItems = this.getTotalItems();

      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          this.selectedIndex = (this.selectedIndex + 1) % totalItems;
          break;

        case 'ArrowUp':
          event.preventDefault();
          this.selectedIndex = (this.selectedIndex - 1 + totalItems) % totalItems;
          break;

        case 'Enter':
          event.preventDefault();
          this.selectCurrent();
          break;

        case 'Escape':
          event.preventDefault();
          this.close();
          break;
      }
    },

    getTotalItems() {
      if (this.showRecent && this.recentCommands.length > 0 && !this.query) {
        return this.recentCommands.length + this.displayCommands.length;
      }
      return this.displayCommands.length || 0;
    },

    getAbsoluteIndex(relativeIndex) {
      if (this.showRecent && this.recentCommands.length > 0 && !this.query) {
        return this.recentCommands.length + relativeIndex;
      }
      return relativeIndex;
    },

    selectCurrent() {
      const totalItems = this.getTotalItems();
      if (totalItems === 0) return;

      const recentCount = (this.showRecent && this.recentCommands.length > 0 && !this.query)
        ? this.recentCommands.length
        : 0;

      if (this.selectedIndex < recentCount) {
        // Selected from recent
        this.executeCommand(this.recentCommands[this.selectedIndex]);
      } else {
        // Selected from all commands
        const index = this.selectedIndex - recentCount;
        if (this.displayCommands[index]) {
          this.executeCommand(this.displayCommands[index]);
        }
      }
    },

    executeCommand(cmd) {
      if (cmd && cmd.id) {
        CommandRegistry.executeCommand(cmd.id);
        this.addToRecent(cmd);
        this.close();
      }
    },

    getShortcut(commandId) {
      const keybindings = KeybindingRegistry.getKeybindingsForCommand(commandId);
      if (keybindings.length > 0) {
        return keybindings[0].key;
      }
      return null;
    },

    formatKeys(keyStr) {
      if (!keyStr) return [];
      return keyStr.split('+').map(k => {
        const keyMap = {
          'ctrl': 'Ctrl',
          'alt': 'Alt',
          'shift': 'Shift',
          'meta': '⌘',
          'cmd': '⌘'
        };
        return keyMap[k.toLowerCase()] || k.toUpperCase();
      });
    },

    loadRecentCommands() {
      const saved = localStorage.getItem('recentCommands');
      if (saved) {
        try {
          const recentIds = JSON.parse(saved);
          this.recentCommands = recentIds
            .map(id => this.allCommands.find(c => c.id === id))
            .filter(Boolean)
            .slice(0, 5);
        } catch (e) {
          this.recentCommands = [];
        }
      }
    },

    addToRecent(cmd) {
      const recentIds = [cmd.id, ...this.recentCommands.map(c => c.id)]
        .filter((v, i, a) => a.indexOf(v) === i)
        .slice(0, 10);
      localStorage.setItem('recentCommands', JSON.stringify(recentIds));
    }
  }
};
</script>

<style scoped>
.command-palette-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 15vh;
  z-index: 1000;
}

.command-palette {
  background: var(--bg-secondary);
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  width: 100%;
  max-width: 600px;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.palette-input-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-primary);
}

.palette-input-wrapper svg {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.palette-input {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 14px;
  outline: none;
}

.palette-input::placeholder {
  color: var(--text-tertiary);
}

.palette-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.command-group {
  margin-bottom: 8px;
}

.group-header {
  padding: 8px 16px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.command-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  cursor: pointer;
  transition: background 0.1s ease;
}

.command-item:hover,
.command-item.selected {
  background: var(--bg-hover);
}

.command-item.selected {
  background: rgba(97, 175, 239, 0.15);
}

.command-info {
  flex: 1;
  min-width: 0;
}

.command-title {
  display: block;
  font-size: 13px;
  color: var(--text-primary);
}

.command-category {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.command-shortcut {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 12px;
}

.key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  font-size: 11px;
  font-family: 'JetBrains Mono', monospace;
  color: var(--text-primary);
}

.key.small {
  font-size: 10px;
  height: 18px;
  min-width: 18px;
  padding: 0 4px;
}

.palette-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px;
  color: var(--text-secondary);
}

.palette-empty svg {
  opacity: 0.5;
  margin-bottom: 12px;
}

.palette-empty p {
  font-size: 13px;
  margin: 0;
}

.palette-footer {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 8px 16px;
  border-top: 1px solid var(--border-primary);
  background: var(--bg-tertiary);
}

.footer-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-secondary);
}
</style>