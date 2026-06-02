<template>
  <div class="app-container">
    <!-- Login Modal -->
    <LoginModal
      :visible="showLoginModal"
      @close="handleLoginModalClose"
      @success="handleLoginSuccess"
    />

    <!-- Global Loading Overlay -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <span class="loading-text">{{ $t('common.loading') }}</span>
    </div>

    <!-- Header -->
    <app-header :active-tab="activeTab" />

    <!-- Main Content -->
    <div class="main-content">
      <!-- Sidebar Icons -->
      <sidebar
        :active-panel="activePanel"
        @panel-change="handlePanelChange"
        @show-login="showLoginModal = true"
        @open-user-manage="openUserManage"
        @open-role-manage="openRoleManage"
        @open-permission-manage="openPermissionManage"
        @open-my-permissions="openMyPermissions"
        @logout="handleLogout"
      />

      <!-- Content Area (sidebar panel + editor + terminal) -->
      <div class="content-area">
        <!-- Sidebar Panel -->
        <div
          class="sidebar-panel"
          v-show="sidebarVisible && activePanel && activePanel !== 'terminal'"
          :style="{ width: sidebarWidth + 'px' }"
        >
          <explorer-panel
            v-if="activePanel === 'explorer'"
            ref="explorer"
            :active-file="activeTabPath"
            @file-open="handleFileOpen"
          />
          <search-panel v-else-if="activePanel === 'search'" />
          <plugin-manager v-else-if="activePanel === 'plugin-manager'" />
          <!-- Dynamic panels from extensions -->
          <component v-else-if="activePanelComponent" :is="activePanelComponent" />
          <!-- Resize Handle -->
          <div
            class="resize-handle"
            @mousedown="startResize"
          ></div>
        </div>

        <!-- Editor and Terminal Container -->
        <div class="editor-terminal-container">
          <!-- Tabs Bar -->
          <tabs-bar
            v-if="allTabs.length > 0 || hasVisibleEditorPanels"
            :tabs="allTabs"
            :active-tab="activeTab"
            @tab-click="handleTabClick"
            @tab-close="handleTabClose"
            @tab-reorder="handleTabReorder"
            @editor-panel-click="handleEditorPanelClick"
            @editor-panel-close="handleEditorPanelClose"
          />

          <!-- Editor Area -->
          <div class="editor-area">
            <!-- Editor Panel (Extension Panels) - highest priority when visible -->
            <editor-panel-container
              v-if="hasEditorPanels"
              ref="editorPanelContainer"
            />

            <!-- Welcome screen -->
            <div v-else-if="!activeTabPath && !activeSpecialTab" class="welcome">
              <div class="welcome-container">
                <!-- Left Section -->
                <div class="welcome-left">
                  <div class="welcome-header">
                    <div class="logo">
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                        <path d="M16 18l6-6-6-6M8 6l-6 6 6 6" stroke="#61afef" stroke-width="1.5"/>
                      </svg>
                    </div>
                    <h1>{{ rootName || 'Code Editor' }}</h1>
                  </div>

                  <div class="welcome-section" v-if="hasOpenFolder">
                    <h2>{{ $t('welcome.projectReady') }}</h2>
                    <p class="project-info-text">{{ $t('welcome.useExplorer') }}</p>
                  </div>

                  <div class="welcome-section" v-else>
                    <h2>{{ $t('welcome.gettingStarted') }}</h2>
                    <p class="project-info-text">{{ $t('welcome.openFolderToStart') }}</p>
                  </div>

                  <!-- 最近打开的目录 -->
                  <div class="welcome-section recent-folders-section" v-if="recentFolders.length > 0">
                    <h2>{{ $t('welcome.recentFolders') }}</h2>
                    <div class="recent-list">
                      <div
                        v-for="folder in recentFolders"
                        :key="folder.path"
                        class="recent-item"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="#e5c07b" stroke="none">
                          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                        </svg>
                        <div class="recent-info">
                          <span class="recent-name" @click="handleOpenRecentFolder(folder)">{{ folder.name }}</span>
                          <span class="recent-path">{{ folder.path }}</span>
                        </div>
                        <button class="recent-remove" @click="removeRecentFolder(folder.path)" :title="$t('common.remove')">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"/>
                            <line x1="6" y1="6" x2="18" y2="18"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div class="welcome-section">
                    <h2>{{ $t('welcome.keyboardShortcuts') }}</h2>
                    <div class="shortcuts-list">
                      <div class="shortcut-item" v-for="item in mainShortcuts" :key="item.key">
                        <span class="shortcut-action">{{ item.description }}</span>
                        <kbd class="shortcut-key">{{ formatKey(item.key) }}</kbd>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Right Section -->
                <div class="welcome-right">
                  <div class="welcome-section">
                    <h2>{{ $t('welcome.help') }}</h2>
                    <div class="help-links">
                      <a href="#" class="help-item">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <circle cx="12" cy="12" r="10"/>
                          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                          <line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                        <span>{{ $t('welcome.welcome') }}</span>
                      </a>
                      <a href="#" class="help-item">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                          <line x1="3" y1="9" x2="21" y2="9"/>
                          <line x1="9" y1="21" x2="9" y2="9"/>
                        </svg>
                        <span>{{ $t('welcome.documentation') }}</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Editor -->
            <template v-else-if="activeTabPath">
              <!-- Image Viewer -->
              <image-viewer
                v-if="isImageTab"
                :path="activeTabPath"
              />
              <!-- Code Editor -->
              <template v-else>
                <breadcrumb :path="activeTabPath" />
                <monaco-editor
                  ref="editor"
                  :value="activeFileContent"
                  :language="currentLanguage"
                  @change="handleContentChange"
                  @cursor-change="handleCursorChange"
                />
              </template>
            </template>

            <!-- Special Tab (Settings, etc.) -->
            <template v-else-if="activeSpecialTab">
              <component :is="activeSpecialTabComponent" />
            </template>
          </div>

          <!-- Terminal Panel -->
          <terminal-panel
            v-show="terminalVisible"
            ref="terminalPanel"
            :cwd="rootPath"
            :theme="settings.theme"
            :class="{ 'terminal-overlay': terminalMaximized }"
            @hide="terminalVisible = false; terminalMaximized = false"
            @maximize="handleTerminalMaximize"
          />
        </div>

        <!-- Right Side Panel -->
        <side-panel-container location="right" ref="rightPanel" />
      </div>
    </div>

    <!-- Status Bar -->
    <status-bar
      :line="cursorPosition.line"
      :column="cursorPosition.column"
      :language="currentLanguage"
      :lines="totalLines"
    />

    <!-- Command Palette -->
    <command-palette
      :visible="showCommandPalette"
      @close="showCommandPalette = false"
    />

    <!-- Quick Open -->
    <quick-open
      :visible="showQuickOpen"
      @close="showQuickOpen = false"
      @file-select="handleQuickOpenFileSelect"
    />

    <!-- Theme Picker -->
    <theme-picker
      :visible="showThemePicker"
      @close="showThemePicker = false"
    />

    <!-- Go To Line -->
    <go-to-line
      :visible="showGoToLine"
      :max-lines="totalLines"
      @close="showGoToLine = false"
      @goto="handleGoToLine"
    />

    <!-- Download Progress -->
    <download-progress />

    <!-- Notifications -->
    <notifications />

    <!-- Progress Indicator -->
    <progress-indicator />
  </div>
</template>

<script>
import { mapGetters, mapActions, mapState, mapMutations } from 'vuex';
import AppHeader from './components/Header.vue';
import Sidebar from './components/Sidebar.vue';
import TabsBar from './components/TabsBar.vue';
import StatusBar from './components/StatusBar.vue';
import Breadcrumb from './components/Breadcrumb.vue';
import MonacoEditor from './components/Editor.vue';
import ExplorerPanel from './components/ExplorerPanel.vue';
import SearchPanel from './components/SearchPanel.vue';
import SettingsPage from './components/SettingsPage.vue';
import PluginManager from './components/PluginManager.vue';
import TerminalPanel from './components/TerminalPanel.vue';
import ShortcutsPage from './components/ShortcutsPage.vue';
import AboutPage from './components/AboutPage.vue';
import CommandPalette from './components/CommandPalette.vue';
import ThemePicker from './components/ThemePicker.vue';
import QuickOpen from './components/QuickOpen.vue';
import GoToLine from './components/GoToLine.vue';
import DownloadProgress from './components/DownloadProgress.vue';
import Notifications from './components/Notifications.vue';
import ProgressIndicator from './components/ProgressIndicator.vue';
import WebviewPanel from './components/WebviewPanel.vue';
import SidePanelContainer from './components/SidePanelContainer.vue';
import EditorPanelContainer from './components/EditorPanelContainer.vue';
import LoginModal from './components/auth/LoginModal.vue';
import UserManagePage from './components/auth/UserManagePage.vue';
import RoleManagePage from './components/auth/RoleManagePage.vue';
import PermissionManagePage from './components/auth/PermissionManagePage.vue';
import MyPermissionsPage from './components/auth/MyPermissionsPage.vue';
import ImageViewer from './components/ImageViewer.vue';
import ExtensionDetail from './components/ExtensionDetail.vue';
import { shortcuts } from './utils/shortcuts';
import { ViewRegistry, ComponentRegistry } from './extensions';
import ExtensionSystem from './extensions';
import { getMonacoThemeName } from './themes/themeService';
import { KeybindingService } from './services/KeybindingService';
import { PanelRegistry, PanelLocation } from './extensions/registries/PanelRegistry';

export default {
  name: 'App',
  components: {
    AppHeader,
    Sidebar,
    TabsBar,
    StatusBar,
    Breadcrumb,
    MonacoEditor,
    ExplorerPanel,
    SearchPanel,
    SettingsPage,
    PluginManager,
    TerminalPanel,
    ShortcutsPage,
    AboutPage,
    CommandPalette,
    ThemePicker,
    QuickOpen,
    GoToLine,
    DownloadProgress,
    Notifications,
    ProgressIndicator,
    WebviewPanel,
    SidePanelContainer,
    EditorPanelContainer,
    LoginModal,
    UserManagePage,
    RoleManagePage,
    PermissionManagePage,
    MyPermissionsPage,
    ImageViewer,
    ExtensionDetail
  },
  data() {
    return {
      cursorPosition: { line: 1, column: 1 },
      totalLines: 1,
      activePanel: null,
      shortcuts,
      sidebarWidth: 260,
      isResizing: false,
      terminalVisible: false,
      terminalMaximized: false,
      showCommandPalette: false,
      showThemePicker: false,
      showQuickOpen: false,
      showGoToLine: false,
      sidebarVisible: false,
      showLoginModal: false,
      authChecked: false,
      hasVisibleEditorPanels: false,
      hasActiveEditorPanel: false
    };
  },
  computed: {
    ...mapGetters(['openTabs', 'activeTabPath', 'activeFileContent', 'hasOpenFolder', 'rootName', 'rootPath', 'fileTree', 'recentFolders', 'specialTabs', 'activeSpecialTab', 'getSpecialTab', 'settings', 'hasUnsavedChanges', 'loading']),
    ...mapState(['expandedFolders', 'unsavedChanges']),
    ...mapGetters('auth', ['isLoggedIn']),

    mainShortcuts() {
      const items = [];
      this.shortcuts.forEach(category => {
        category.items.forEach(item => {
          items.push(item);
        });
      });
      return items.slice(0, 8);
    },

    isImageTab() {
      if (!this.activeTabPath) return false;
      const tab = this.openTabs.find(t => t.path === this.activeTabPath);
      return tab?.isImage === true;
    },

    hasEditorPanels() {
      // Show EditorPanelContainer when there's an active editor panel
      return this.hasActiveEditorPanel;
    },

    // For TabsBar visibility - show if there are visible editor panels
    hasVisibleEditorPanelsForTabs() {
      return this.hasVisibleEditorPanels;
    },

    currentLanguage() {
      if (!this.activeTabPath) return 'plaintext';
      const ext = this.activeTabPath.split('.').pop();
      const langMap = {
        js: 'javascript',
        jsx: 'javascript',
        ts: 'typescript',
        tsx: 'typescript',
        vue: 'vue',
        html: 'html',
        htm: 'html',
        css: 'css',
        scss: 'scss',
        sass: 'scss',
        less: 'less',
        json: 'json',
        md: 'markdown',
        py: 'python',
        java: 'java',
        go: 'go',
        rs: 'rust',
        c: 'c',
        cpp: 'cpp',
        h: 'c',
        sh: 'shell',
        yml: 'yaml',
        yaml: 'yaml',
        xml: 'xml',
        sql: 'sql'
      };
      return langMap[ext.toLowerCase()] || 'plaintext';
    },

    activePanelComponent() {
      const view = ViewRegistry.getView(this.activePanel);
      if (!view || !view.component) return null;
      if (typeof view.component === 'string') {
        return ComponentRegistry.get(view.component);
      }
      return view.component;
    },

    activeTab() {
      if (this.activeSpecialTab) {
        return `special:${this.activeSpecialTab}`;
      }
      return this.activeTabPath;
    },

    allTabs() {
      const fileTabs = this.openTabs.map(t => ({
        ...t,
        type: 'file',
        modified: this.unsavedChanges.includes(t.path)
      }));
      const specialTabs = this.specialTabs.map(t => ({
        path: `special:${t.id}`,
        name: t.title,
        ext: 'settings',
        type: 'special',
        id: t.id,
        modified: false
      }));
      return [...fileTabs, ...specialTabs];
    },

    activeSpecialTabComponent() {
      const tab = this.getSpecialTab(this.activeSpecialTab);
      if (!tab) return null;

      // 如果 component 是字符串
      if (typeof tab.component === 'string') {
        // 先尝试从 ComponentRegistry 获取
        const registeredComponent = ComponentRegistry.get(tab.component);
        if (registeredComponent) {
          return registeredComponent;
        }
        // 如果 ComponentRegistry 没有，返回字符串让 Vue 从本地 components 中查找
        return tab.component;
      }
      return tab.component;
    }
  },
  watch: {
    'settings.theme': {
      handler(newTheme) {
        this.applyTheme(newTheme);
      },
      immediate: true
    }
  },
  methods: {
    ...mapActions(['openFile', 'closeTab', 'updateContent', 'saveFile', 'openSpecialTab', 'closeSpecialTab', 'openRecentFolder', 'removeRecentFolder']),
    ...mapMutations(['TOGGLE_FOLDER', 'REORDER_TABS', 'SET_ACTIVE_TAB', 'SET_ACTIVE_SPECIAL_TAB']),

    applyTheme(themeId) {
      document.documentElement.setAttribute('data-theme', themeId || 'oneDark');

      // Apply Monaco theme
      const monacoThemeName = getMonacoThemeName(themeId);
      if (window.monaco) {
        window.monaco.editor.setTheme(monacoThemeName);
      }
    },

    handlePanelChange(panel) {
      if (this.activePanel === panel) {
        this.activePanel = null;
        this.sidebarVisible = false;
      } else {
        this.activePanel = panel;
        this.sidebarVisible = true;
      }
      if (panel === 'terminal') {
        this.terminalVisible = true;
        this.$nextTick(() => {
          if (this.$refs.terminalPanel) {
            this.$refs.terminalPanel.focus();
          }
        });
      }
    },


    handleTerminalMaximize(maximized) {
      this.terminalMaximized = maximized;
    },

    handleFileOpen({ path, content }) {
      // File is already opened by ExplorerPanel through store
    },

    handleTabClick(path) {
      // Deactivate editor panels when switching to a file/special tab (but don't hide them)
      const activePanel = PanelRegistry.getActivePanel();
      if (activePanel && activePanel.location === PanelLocation.EDITOR) {
        PanelRegistry.setActivePanel(null);
        this.hasActiveEditorPanel = false;
      }

      if (path.startsWith('special:')) {
        const id = path.replace('special:', '');
        this.SET_ACTIVE_SPECIAL_TAB(id);
        this.SET_ACTIVE_TAB(null);
      } else {
        this.SET_ACTIVE_SPECIAL_TAB(null);
        this.openFile(path);
      }
    },

    handleTabClose(path) {
      if (path.startsWith('special:')) {
        const id = path.replace('special:', '');
        this.closeSpecialTab(id);
      } else {
        this.closeTab(path);
      }
    },

    handleTabReorder({ from, to }) {
      this.REORDER_TABS({ from, to });
    },

    handleOpenRecentFolder(folder) {
      this.openRecentFolder(folder);
      // 展开资源管理器侧边栏
      this.activePanel = 'explorer';
      this.sidebarVisible = true;
    },

    handleEditorPanelClick(panelId) {
      // Clear file tab selection when editor panel is active
      this.SET_ACTIVE_TAB(null);
      this.SET_ACTIVE_SPECIAL_TAB(null);
      // Activate the panel
      PanelRegistry.setActivePanel(panelId);
      this.hasActiveEditorPanel = true;
    },

    handleEditorPanelClose(panelId) {
      PanelRegistry.hidePanel(panelId);
    },

    updateHasVisibleEditorPanels() {
      const panels = PanelRegistry.getPanelsByLocation(PanelLocation.EDITOR);
      this.hasVisibleEditorPanels = panels.some(p => p.visible);

      // Check if there's an active editor panel
      const activePanel = PanelRegistry.getActivePanel();
      this.hasActiveEditorPanel = activePanel && activePanel.location === PanelLocation.EDITOR;
    },

    handleCursorChange(position) {
      this.cursorPosition = position;
    },

    async handleContentChange(content) {
      if (this.activeTabPath) {
        this.updateContent({ path: this.activeTabPath, content });
        if (this.settings?.autoSave) {
          await this.saveFile(this.activeTabPath);
        }
      }
    },

    formatKey(key) {
      return key
        .replace('Ctrl', '⌃')
        .replace('Shift', '⇧')
        .replace('Alt', '⌥')
        .replace(/\+/g, ' ');
    },

    startResize(e) {
      this.isResizing = true;
      document.addEventListener('mousemove', this.handleResize);
      document.addEventListener('mouseup', this.stopResize);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },

    handleResize(e) {
      if (!this.isResizing) return;
      const minWidth = 180;
      const maxWidth = 500;
      const newWidth = Math.min(maxWidth, Math.max(minWidth, e.clientX - 48));
      this.sidebarWidth = newWidth;
    },

    stopResize() {
      this.isResizing = false;
      document.removeEventListener('mousemove', this.handleResize);
      document.removeEventListener('mouseup', this.stopResize);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    },

    openSettings() {
      this.openSpecialTab({
        id: 'settings',
        title: 'Settings',
        component: 'SettingsPage'
      });
    },

    openShortcuts() {
      this.openSpecialTab({
        id: 'shortcuts',
        title: 'Keyboard Shortcuts',
        component: 'ShortcutsPage'
      });
    },

    openAbout() {
      this.openSpecialTab({
        id: 'about',
        title: 'About',
        component: 'AboutPage'
      });
    },

    showCommandPaletteModal() {
      this.showCommandPalette = true;
    },

    showThemePickerModal() {
      this.showThemePicker = true;
    },

    showQuickOpenModal() {
      this.showQuickOpen = true;
    },

    handleQuickOpenFileSelect(path) {
      this.openFile(path);
    },

    toggleTerminal() {
      if (this.terminalVisible && this.$refs.terminalPanel) {
        this.$refs.terminalPanel.handleHide();
      } else {
        this.terminalVisible = !this.terminalVisible;
        if (this.terminalVisible) {
          this.$nextTick(() => {
            if (this.$refs.terminalPanel) {
              this.$refs.terminalPanel.focus();
            }
          });
        }
      }
    },

    newTerminal() {
      this.terminalVisible = true;
      this.$nextTick(() => {
        if (this.$refs.terminalPanel) {
          this.$refs.terminalPanel.createTerminal();
          this.$refs.terminalPanel.focus();
        }
      });
    },

    newTerminalBash() {
      this.newTerminalWithProfile('bash');
    },

    newTerminalPowershell() {
      this.newTerminalWithProfile('powershell');
    },

    newTerminalCmd() {
      this.newTerminalWithProfile('cmd');
    },

    newTerminalWithProfile(profile) {
      this.terminalVisible = true;
      this.$nextTick(() => {
        if (this.$refs.terminalPanel) {
          this.$refs.terminalPanel.createTerminal(profile);
          this.$refs.terminalPanel.focus();
        }
      });
    },

    // 文件操作命令
    showFolderPickerModal() {
      if (this.$refs.explorer) {
        this.$refs.explorer.showFolderPicker = true;
      }
    },

    createNewFile() {
      if (!this.hasOpenFolder) {
        return;
      }
      if (this.$refs.explorer) {
        this.$refs.explorer.showNewFileDialog();
      }
    },

    async saveCurrentFile() {
      if (this.activeTabPath) {
        await this.saveFile(this.activeTabPath);
      }
    },

    async saveAllFiles() {
      await this.$store.dispatch('saveAllFiles');
    },

    // 视图操作命令
    toggleSidebar() {
      this.sidebarVisible = !this.sidebarVisible;
    },

    toggleRightPanel() {
      if (this.$refs.rightPanel) {
        this.$refs.rightPanel.toggleVisibility();
      }
    },

    switchPanel(panel) {
      if (this.activePanel === panel) {
        return;
      }
      this.activePanel = panel;
      if (panel === 'terminal') {
        this.terminalVisible = true;
        this.$nextTick(() => {
          if (this.$refs.terminalPanel) {
            this.$refs.terminalPanel.focus();
          }
        });
      }
    },

    focusSidebarView(viewId) {
      // Make sure sidebar is visible
      if (!this.sidebarVisible) {
        this.sidebarVisible = true;
      }
      // Switch to the specified view
      this.activePanel = viewId;
    },

    // 编辑器操作命令
    async formatDocument() {
      if (this.$refs.editor) {
        const editor = this.$refs.editor.getEditor();
        if (editor) {
          const formatAction = editor.getAction('editor.action.formatDocument');
          if (formatAction) {
            await formatAction.run();
          }
        }
      }
    },

    toggleWordWrap() {
      const settings = { ...this.settings, wordWrap: !this.settings.wordWrap };
      this.$store.commit('UPDATE_SETTINGS', settings);
      localStorage.setItem('editorSettings', JSON.stringify(settings));
    },

    toggleMinimap() {
      const settings = { ...this.settings, minimap: !this.settings.minimap };
      this.$store.commit('UPDATE_SETTINGS', settings);
      localStorage.setItem('editorSettings', JSON.stringify(settings));
    },

    // 导航命令
    showGoToLineModal() {
      if (this.activeTabPath && this.$refs.editor) {
        const editor = this.$refs.editor.getEditor();
        if (editor) {
          this.totalLines = editor.getModel()?.getLineCount() || 1;
          this.showGoToLine = true;
        }
      }
    },

    handleGoToLine(line) {
      if (this.$refs.editor) {
        const editor = this.$refs.editor.getEditor();
        if (editor) {
          editor.revealLineInCenter(line);
          editor.setPosition({ lineNumber: line, column: 1 });
          editor.focus();
        }
      }
    },

    handleGoToLineNumber(line) {
      this.$nextTick(() => {
        this.handleGoToLine(line);
      });
    },

    // Auth methods
    handleLoginModalClose() {
      if (this.isLoggedIn) {
        this.showLoginModal = false;
      }
    },

    async handleLoginSuccess() {
      console.log('handleLoginSuccess called');
      this.showLoginModal = false;

      // Reset terminal panel state for new user
      if (this.$refs.terminalPanel) {
        this.$refs.terminalPanel.resetPanel();
        // Restore terminal sessions for the new user
        await this.$refs.terminalPanel.restoreSessions();
      }
      this.terminalVisible = false;
      this.terminalMaximized = false;

      // Load settings and recent folders for the new user
      console.log('Loading settings and recent folders...');
      try {
        await this.$store.dispatch('loadSettings');
        console.log('Settings loaded');
        await this.$store.dispatch('fetchRecentFolders');
        console.log('Recent folders loaded:', this.$store.state.recentFolders);
      } catch (err) {
        console.error('Error loading data after login:', err);
      }

      // Re-initialize plugins after login (initial fetch may have failed due to auth)
      try {
        await ExtensionSystem.initializePlugins();
        console.log('Plugins re-initialized after login');
      } catch (err) {
        console.error('Error re-initializing plugins after login:', err);
      }
    },

    handleLogout() {
      // Reset terminal panel (disconnect without deleting session data)
      if (this.$refs.terminalPanel) {
        this.$refs.terminalPanel.resetPanel();
      }
      this.terminalVisible = false;
      this.terminalMaximized = false;

      // Show login modal
      this.showLoginModal = true;
    },

    openUserManage() {
      this.openSpecialTab({
        id: 'user-manage',
        title: this.$t('auth.userManage') || '用户管理',
        component: 'UserManagePage'
      });
    },

    openRoleManage() {
      this.openSpecialTab({
        id: 'role-manage',
        title: this.$t('auth.roleManage') || '角色管理',
        component: 'RoleManagePage'
      });
    },

    openPermissionManage() {
      this.openSpecialTab({
        id: 'permission-manage',
        title: this.$t('auth.permissionManage') || '权限管理',
        component: 'PermissionManagePage'
      });
    },

    openMyPermissions() {
      this.openSpecialTab({
        id: 'my-permissions',
        title: this.$t('auth.myPermissions') || '我的权限',
        component: 'MyPermissionsPage'
      });
    }
  },

  async created() {
    // Check authentication first
    const isLoggedIn = await this.$store.dispatch('auth/checkAuth');
    this.authChecked = true;

    if (!isLoggedIn) {
      this.showLoginModal = true;
    } else {
      // Load settings and recent folders after login
      await this.$store.dispatch('loadSettings');
      await this.$store.dispatch('fetchRecentFolders');

      // Re-initialize plugins after auth check (handles page refresh where
      // initial initializePlugins() in main.js may have failed due to auth)
      try {
        await ExtensionSystem.initializePlugins();
        console.log('Plugins re-initialized after auth check');
      } catch (err) {
        console.error('Error re-initializing plugins after auth check:', err);
      }
    }

    // Listen for login required event
    this.$eventBus.$on('show-login-required', () => {
      this.showLoginModal = true;
    });

    // Listen for panel changes to update hasVisibleEditorPanels
    this.updateHasVisibleEditorPanels();
    PanelRegistry.onDidChangePanels(() => {
      this.updateHasVisibleEditorPanels();
    });
    PanelRegistry.onDidChangeActivePanel(() => {
      this.updateHasVisibleEditorPanels();
    });

    // 从后端加载配置
    this.$eventBus.$on('open-settings-tab', this.openSettings);
    this.$eventBus.$on('open-shortcuts-tab', this.openShortcuts);
    this.$eventBus.$on('open-about-tab', this.openAbout);
    this.$eventBus.$on('show-command-palette', this.showCommandPaletteModal);
    this.$eventBus.$on('open-themes-picker', this.showThemePickerModal);
    this.$eventBus.$on('show-quick-open', this.showQuickOpenModal);
    this.$eventBus.$on('toggle-terminal', this.toggleTerminal);

    // 文件操作命令
    this.$eventBus.$on('open-folder-dialog', this.showFolderPickerModal);
    this.$eventBus.$on('create-new-file', this.createNewFile);
    this.$eventBus.$on('save-current-file', this.saveCurrentFile);
    this.$eventBus.$on('save-all-files', this.saveAllFiles);

    // 视图操作命令
    this.$eventBus.$on('toggle-sidebar', this.toggleSidebar);
    this.$eventBus.$on('toggle-right-panel', this.toggleRightPanel);
    this.$eventBus.$on('switch-panel', this.switchPanel);
    this.$eventBus.$on('focus-sidebar-view', this.focusSidebarView);

    // 终端操作命令
    this.$eventBus.$on('new-terminal', this.newTerminal);
    this.$eventBus.$on('new-terminal-bash', this.newTerminalBash);
    this.$eventBus.$on('new-terminal-powershell', this.newTerminalPowershell);
    this.$eventBus.$on('new-terminal-cmd', this.newTerminalCmd);

    // 编辑器操作命令
    this.$eventBus.$on('format-document', this.formatDocument);
    this.$eventBus.$on('toggle-word-wrap', this.toggleWordWrap);
    this.$eventBus.$on('toggle-minimap', this.toggleMinimap);

    // 导航命令
    this.$eventBus.$on('goto-line', this.showGoToLineModal);
    this.$eventBus.$on('goto-line-number', this.handleGoToLineNumber);

    // Listen to editor focus events for KeybindingService context
    this.$eventBus.$on('editor-focus', () => {
      KeybindingService.setEditorFocus(true);
    });
    this.$eventBus.$on('editor-blur', () => {
      KeybindingService.setEditorFocus(false);
    });

    // Listen to Monaco editor ready event
    this.$eventBus.$on('monaco-editor-ready', (editor) => {
      KeybindingService.setMonacoEditor(editor);
    });

    // Note: keyboard events are handled by KeybindingService in main.js
    // No need to add another listener here
  },

  beforeDestroy() {
    document.removeEventListener('mousemove', this.handleResize);
    document.removeEventListener('mouseup', this.stopResize);
    this.$eventBus.$off('open-settings-tab', this.openSettings);
    this.$eventBus.$off('open-shortcuts-tab', this.openShortcuts);
    this.$eventBus.$off('open-about-tab', this.openAbout);
    this.$eventBus.$off('show-command-palette', this.showCommandPaletteModal);
    this.$eventBus.$off('open-themes-picker', this.showThemePickerModal);
    this.$eventBus.$off('show-quick-open', this.showQuickOpenModal);
    this.$eventBus.$off('toggle-terminal', this.toggleTerminal);

    // 文件操作命令
    this.$eventBus.$off('open-folder-dialog', this.showFolderPickerModal);
    this.$eventBus.$off('create-new-file', this.createNewFile);
    this.$eventBus.$off('save-current-file', this.saveCurrentFile);
    this.$eventBus.$off('save-all-files', this.saveAllFiles);

    // 视图操作命令
    this.$eventBus.$off('toggle-sidebar', this.toggleSidebar);
    this.$eventBus.$off('toggle-right-panel', this.toggleRightPanel);
    this.$eventBus.$off('switch-panel', this.switchPanel);
    this.$eventBus.$off('focus-sidebar-view', this.focusSidebarView);

    // 终端操作命令
    this.$eventBus.$off('new-terminal', this.newTerminal);
    this.$eventBus.$off('new-terminal-bash', this.newTerminalBash);
    this.$eventBus.$off('new-terminal-powershell', this.newTerminalPowershell);
    this.$eventBus.$off('new-terminal-cmd', this.newTerminalCmd);

    // 编辑器操作命令
    this.$eventBus.$off('format-document', this.formatDocument);
    this.$eventBus.$off('toggle-word-wrap', this.toggleWordWrap);
    this.$eventBus.$off('toggle-minimap', this.toggleMinimap);

    // 导航命令
    this.$eventBus.$off('goto-line', this.showGoToLineModal);
    this.$eventBus.$off('goto-line-number', this.handleGoToLineNumber);

    this.$eventBus.$off('editor-focus');
    this.$eventBus.$off('editor-blur');
    this.$eventBus.$off('monaco-editor-ready');
  }
};
</script>

<style scoped>
.app-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0;
}

.content-area {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-width: 0;
}

.sidebar-panel {
  position: relative;
  min-width: 180px;
  max-width: 500px;
  background: var(--bg-secondary);
  border-right: 1px solid var(--border-primary);
  flex-shrink: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.resize-handle {
  position: absolute;
  top: 0;
  right: 0;
  width: 4px;
  height: 100%;
  cursor: col-resize;
  background: transparent;
  transition: background 0.15s ease;
  z-index: 10;
}

.resize-handle:hover {
  background: var(--accent-primary);
}

.editor-terminal-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}

.editor-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
  background: var(--bg-primary);
  position: relative;
}

.welcome {
  flex: 1;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  overflow-y: auto;
  padding: 40px 20px;
  background: var(--bg-primary);
}

.welcome-container {
  display: flex;
  gap: 60px;
  max-width: 1000px;
  width: 100%;
  padding: 0 40px;
}

.welcome-left {
  flex: 2;
  min-width: 300px;
}

.welcome-right {
  flex: 1;
  min-width: 200px;
}

.welcome-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 32px;
}

.logo {
  flex-shrink: 0;
}

.welcome-header h1 {
  font-size: 24px;
  font-weight: 400;
  color: var(--text-primary);
  margin: 0;
}

.welcome-section {
  margin-bottom: 28px;
}

.welcome-section h2 {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 12px 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.recent-folders-section {
  max-width: 500px;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.recent-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 6px;
  transition: background 0.15s ease;
}

.recent-item:hover {
  background: var(--bg-hover);
}

.recent-item svg {
  flex-shrink: 0;
}

.recent-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.recent-name {
  font-size: 13px;
  color: var(--accent-primary);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-name:hover {
  text-decoration: underline;
}

.recent-path {
  font-size: 11px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recent-remove {
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: all 0.15s ease;
  flex-shrink: 0;
}

.recent-item:hover .recent-remove {
  opacity: 1;
}

.recent-remove:hover {
  background: var(--bg-active);
  color: var(--text-primary);
}

.help-links {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.help-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  color: var(--accent-primary);
  font-size: 13px;
  text-decoration: none;
  border-radius: 6px;
  transition: background 0.15s ease;
}

.help-item:hover {
  background: var(--bg-hover);
}

.help-item svg {
  flex-shrink: 0;
}

.shortcuts-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.shortcut-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  border-radius: 4px;
}

.shortcut-item:hover {
  background: var(--bg-hover);
}

.shortcut-action {
  font-size: 13px;
  color: var(--text-primary);
}

.shortcut-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  padding: 2px 8px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: var(--text-primary);
  white-space: nowrap;
}

.project-info-text {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0;
  line-height: 1.5;
}

.project-info-text a {
  color: var(--accent-primary);
  text-decoration: none;
}

.project-info-text a:hover {
  text-decoration: underline;
}

.terminal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
}

/* Global Loading Overlay */
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  gap: 12px;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--border-secondary);
  border-top-color: var(--accent-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-text {
  font-size: 14px;
  color: var(--text-primary);
}

/* 响应式布局 - 小屏幕下垂直堆叠 */
@media (max-width: 800px) {
  .welcome-container {
    flex-direction: column;
    gap: 32px;
    padding: 0 20px;
  }

  .welcome-left,
  .welcome-right {
    min-width: 0;
    width: 100%;
  }

  .welcome-section h2 {
    white-space: nowrap;
  }
}
</style>