import Vue from 'vue';
import Vuex from 'vuex';
import fsService from '../services/fsService';
import settingsService from '../services/settingsService';
import downloads from './modules/downloads';
import uploads from './modules/uploads';
import auth from './modules/auth';

Vue.use(Vuex);

export default new Vuex.Store({
  modules: {
    downloads,
    uploads,
    auth
  },

  state: {
    // 当前打开的文件夹
    rootPath: null,
    rootName: '',
    fileTree: [],

    // 最近打开的目录
    recentFolders: [],

    // 打开的文件
    openTabs: [],
    activeTabPath: null,

    // 编辑器状态
    fileContents: new Map(),
    unsavedChanges: [],

    // 搜索
    searchResults: [],
    searchQuery: '',

    // UI 状态
    sidebarWidth: 260,
    expandedFolders: [],

    // 设置
    settings: {
      autoSave: false,
      theme: 'oneDark',
      fontSize: 14,
      tabSize: 2,
      wordWrap: true,
      minimap: true,
      lineNumbers: true
    },

    // 特殊标签页
    specialTabs: [],
    activeSpecialTab: null,

    // 加载状态
    loading: false,
    error: null,

    // 拖拽状态
    dragState: {
      draggedItem: null,  // { path, type, name }
      dragOverItem: null, // 目标路径
      dropPosition: null  // 'inside' | 'before' | 'after'
    },

    // 外部拖拽状态（上传文件）
    externalDragState: {
      isExternal: false,
      targetPath: null,
      position: null  // 'inside' | 'before' | 'after'
    }
  },

  getters: {
    // 文件系统
    hasOpenFolder: (state) => !!state.rootPath,
    rootPath: (state) => state.rootPath,
    rootName: (state) => state.rootName,
    fileTree: (state) => state.fileTree,
    recentFolders: (state) => state.recentFolders,

    // 标签页
    openTabs: (state) => state.openTabs,
    activeTab: (state) => state.openTabs.find(t => t.path === state.activeTabPath) || null,
    activeTabPath: (state) => state.activeTabPath,
    activeFileContent: (state) => {
      if (!state.activeTabPath) return '';
      return state.fileContents.get(state.activeTabPath) || '';
    },
    hasUnsavedChanges: (state) => (path) => state.unsavedChanges.includes(path),

    // 搜索
    searchResults: (state) => state.searchResults,
    searchQuery: (state) => state.searchQuery,

    // 设置
    settings: (state) => state.settings,

    // 特殊标签页
    specialTabs: (state) => state.specialTabs,
    activeSpecialTab: (state) => state.activeSpecialTab,
    isSpecialTab: (state) => (path) => path && path.startsWith('special:'),
    getSpecialTab: (state) => (id) => state.specialTabs.find(t => t.id === id),

    // 加载状态
    loading: (state) => state.loading,
    error: (state) => state.error,

    // 拖拽状态
    draggedItem: (state) => state.dragState.draggedItem,
    dragOverItem: (state) => state.dragState.dragOverItem,
    dropPosition: (state) => state.dragState.dropPosition,

    // 外部拖拽状态
    externalDragState: (state) => state.externalDragState
  },

  mutations: {
    // 文件系统
    SET_ROOT_PATH(state, { path, name }) {
      state.rootPath = path;
      state.rootName = name;
    },

    SET_FILE_TREE(state, tree) {
      state.fileTree = tree;
    },

    SET_RECENT_FOLDERS(state, folders) {
      state.recentFolders = folders;
    },

    // 更新特定文件夹的子内容
    UPDATE_FOLDER_CHILDREN(state, { folderPath, children }) {
      // 递归查找并更新文件夹的 children
      const updateChildren = (nodes) => {
        for (const node of nodes) {
          if (node.path === folderPath) {
            node.children = children;
            return true;
          }
          if (node.children && node.children.length > 0) {
            if (updateChildren(node.children)) return true;
          }
        }
        return false;
      };
      updateChildren(state.fileTree);
    },

    CLEAR_FILE_SYSTEM(state) {
      state.rootPath = null;
      state.rootName = '';
      state.fileTree = [];
      state.openTabs = [];
      state.activeTabPath = null;
      state.fileContents.clear();
      state.unsavedChanges = [];
    },

    // 标签页
    ADD_TAB(state, tab) {
      if (!state.openTabs.find(t => t.path === tab.path)) {
        state.openTabs.push(tab);
      }
    },

    REMOVE_TAB(state, path) {
      const index = state.openTabs.findIndex(t => t.path === path);
      if (index > -1) {
        state.openTabs.splice(index, 1);
        state.fileContents.delete(path);
        const unsavedIndex = state.unsavedChanges.indexOf(path);
        if (unsavedIndex > -1) {
          state.unsavedChanges.splice(unsavedIndex, 1);
        }
      }
    },

    SET_ACTIVE_TAB(state, path) {
      state.activeTabPath = path;
    },

    REORDER_TABS(state, { from, to }) {
      const tab = state.openTabs.splice(from, 1)[0];
      state.openTabs.splice(to, 0, tab);
    },

    // 编辑器
    SET_FILE_CONTENT(state, { path, content }) {
      state.fileContents.set(path, content);
    },

    MARK_UNSAVED(state, path) {
      if (!state.unsavedChanges.includes(path)) {
        state.unsavedChanges.push(path);
      }
    },

    MARK_SAVED(state, path) {
      const index = state.unsavedChanges.indexOf(path);
      if (index > -1) {
        state.unsavedChanges.splice(index, 1);
      }
    },

    // 文件夹
    TOGGLE_FOLDER(state, path) {
      const index = state.expandedFolders.indexOf(path);
      if (index > -1) {
        state.expandedFolders.splice(index, 1);
      } else {
        state.expandedFolders.push(path);
      }
    },

    // 搜索
    SET_SEARCH_QUERY(state, query) {
      state.searchQuery = query;
    },

    SET_SEARCH_RESULTS(state, results) {
      state.searchResults = results;
    },

    // 设置
    UPDATE_SETTINGS(state, settings) {
      state.settings = { ...state.settings, ...settings };
    },

    // 文件树更新
    UPDATE_FILE_TREE(state, tree) {
      state.fileTree = tree;
    },

    // 批量更新展开的文件夹路径（移动文件夹时）
    UPDATE_EXPANDED_PATHS(state, { oldPathPrefix, newPathPrefix }) {
      state.expandedFolders = state.expandedFolders.map(path => {
        if (path === oldPathPrefix || path.startsWith(oldPathPrefix + '\\') || path.startsWith(oldPathPrefix + '/')) {
          return newPathPrefix + path.substring(oldPathPrefix.length);
        }
        return path;
      });
    },

    // 批量更新标签页路径（移动文件夹时）
    UPDATE_TAB_PATHS(state, { oldPathPrefix, newPathPrefix }) {
      state.openTabs.forEach(tab => {
        if (tab.path === oldPathPrefix || tab.path.startsWith(oldPathPrefix + '\\') || tab.path.startsWith(oldPathPrefix + '/')) {
          const oldPath = tab.path;
          const newPath = newPathPrefix + tab.path.substring(oldPathPrefix.length);
          tab.path = newPath;

          const content = state.fileContents.get(oldPath);
          if (content !== undefined) {
            state.fileContents.delete(oldPath);
            state.fileContents.set(newPath, content);
          }

          const unsavedIndex = state.unsavedChanges.indexOf(oldPath);
          if (unsavedIndex > -1) {
            state.unsavedChanges.splice(unsavedIndex, 1);
            state.unsavedChanges.push(newPath);
          }
        }
      });

      if (state.activeTabPath && (state.activeTabPath === oldPathPrefix || state.activeTabPath.startsWith(oldPathPrefix + '\\') || state.activeTabPath.startsWith(oldPathPrefix + '/'))) {
        state.activeTabPath = newPathPrefix + state.activeTabPath.substring(oldPathPrefix.length);
      }
    },

    // 特殊标签页
    ADD_SPECIAL_TAB(state, tab) {
      if (!state.specialTabs.find(t => t.id === tab.id)) {
        state.specialTabs.push(tab);
      }
    },

    REMOVE_SPECIAL_TAB(state, id) {
      const index = state.specialTabs.findIndex(t => t.id === id);
      if (index > -1) {
        state.specialTabs.splice(index, 1);
      }
    },

    SET_ACTIVE_SPECIAL_TAB(state, id) {
      state.activeSpecialTab = id;
      state.activeTabPath = id ? `special:${id}` : null;
    },

    CLEAR_SPECIAL_TAB(state) {
      state.activeSpecialTab = null;
    },

    // 加载状态
    SET_LOADING(state, loading) {
      state.loading = loading;
    },

    SET_ERROR(state, error) {
      state.error = error;
    },

    // 拖拽状态
    SET_DRAGGED_ITEM(state, item) {
      state.dragState.draggedItem = item;
    },

    SET_DRAG_OVER(state, { path, position }) {
      state.dragState.dragOverItem = path;
      state.dragState.dropPosition = position;
    },

    CLEAR_DRAG_STATE(state) {
      state.dragState.draggedItem = null;
      state.dragState.dragOverItem = null;
      state.dragState.dropPosition = null;
    },

    // 外部拖拽状态
    SET_EXTERNAL_DRAG_STATE(state, { isExternal, targetPath, position }) {
      state.externalDragState = { isExternal, targetPath, position };
    },

    CLEAR_EXTERNAL_DRAG_STATE(state) {
      state.externalDragState = {
        isExternal: false,
        targetPath: null,
        position: null
      };
    },

    // Clear all state when user logs out
    CLEAR_ALL_STATE(state) {
      // File system
      state.rootPath = null;
      state.rootName = '';
      state.fileTree = [];
      state.recentFolders = [];
      state.openTabs = [];
      state.activeTabPath = null;
      state.fileContents.clear();
      state.unsavedChanges = [];

      // Search
      state.searchResults = [];
      state.searchQuery = '';

      // UI state
      state.expandedFolders = [];

      // Special tabs
      state.specialTabs = [];
      state.activeSpecialTab = null;

      // Drag state
      state.dragState = {
        draggedItem: null,
        dragOverItem: null,
        dropPosition: null
      };

      state.externalDragState = {
        isExternal: false,
        targetPath: null,
        position: null
      };
    }
  },

  actions: {
    // 从后端加载配置
    async loadSettings({ commit }) {
      try {
        // 先尝试从后端获取
        const response = await settingsService.getSettings();

        if (response.success && response.data?.settingsJson) {
          const settings = JSON.parse(response.data.settingsJson);
          commit('UPDATE_SETTINGS', settings);
          // 同步到 localStorage 作为离线缓存
          localStorage.setItem('editorSettings', JSON.stringify(settings));
          console.log('Settings loaded from backend');
          return settings;
        }

        // 后端无数据，从 localStorage 读取（离线缓存或首次使用）
        const cached = localStorage.getItem('editorSettings');
        if (cached) {
          const settings = JSON.parse(cached);
          commit('UPDATE_SETTINGS', settings);
          // 尝试同步到后端
          settingsService.saveSettings(settings).catch(err => {
            console.warn('Failed to sync cached settings to backend:', err);
          });
          console.log('Settings loaded from cache and synced to backend');
          return settings;
        }

        // 使用默认配置
        console.log('Using default settings');
        return null;
      } catch (error) {
        console.error('Error loading settings:', error);
        // 降级到 localStorage
        const cached = localStorage.getItem('editorSettings');
        if (cached) {
          const settings = JSON.parse(cached);
          commit('UPDATE_SETTINGS', settings);
          return settings;
        }
        return null;
      }
    },

    // 保存配置
    async saveSettingsAction({ commit, state }, settings) {
      const newSettings = { ...state.settings, ...settings };
      commit('UPDATE_SETTINGS', newSettings);

      // 保存到 localStorage（离线缓存）
      localStorage.setItem('editorSettings', JSON.stringify(newSettings));

      // 异步保存到后端（不阻塞 UI）
      settingsService.saveSettings(newSettings).catch(err => {
        console.error('Failed to sync settings to backend:', err);
      });
    },

    // 获取最近打开的目录
    async fetchRecentFolders({ commit }) {
      try {
        const response = await fsService.getRecentFolders();
        if (response.success) {
          commit('SET_RECENT_FOLDERS', response.data);
        }
      } catch (err) {
        console.error('Error fetching recent folders:', err);
      }
    },

    // 打开文件夹
    async openFolder({ commit, dispatch }, { path, name }) {
      try {
        commit('SET_LOADING', true);
        commit('CLEAR_FILE_SYSTEM');

        commit('SET_ROOT_PATH', { path, name });

        // 获取文件树
        const response = await fsService.listDirectory(path);
        if (response.success) {
          commit('SET_FILE_TREE', response.data);
        }

        // 保存到最近目录
        await fsService.addRecentFolder(path, name);
        await dispatch('fetchRecentFolders');

        commit('SET_LOADING', false);
      } catch (err) {
        console.error('Error opening folder:', err);
        commit('SET_ERROR', 'Failed to open folder');
        commit('SET_LOADING', false);
      }
    },

    // 从最近目录打开
    async openRecentFolder({ dispatch }, folder) {
      await dispatch('openFolder', { path: folder.path, name: folder.name });
    },

    // 移除最近目录
    async removeRecentFolder({ commit, dispatch }, path) {
      try {
        await fsService.removeRecentFolder(path);
        await dispatch('fetchRecentFolders');
      } catch (err) {
        console.error('Error removing recent folder:', err);
      }
    },

    // 关闭文件夹
    closeFolder({ commit }) {
      commit('CLEAR_FILE_SYSTEM');
    },

    // 加载子目录内容（懒加载）
    async loadSubDirectory({ commit, state }, folderPath) {
      try {
        commit('SET_LOADING', true);
        const response = await fsService.listDirectory(folderPath);
        if (response.success) {
          commit('UPDATE_FOLDER_CHILDREN', { folderPath, children: response.data });
        }
      } catch (err) {
        console.error('Error loading sub directory:', err);
      } finally {
        commit('SET_LOADING', false);
      }
    },

    // 刷新文件树
    async refreshFileTree({ commit, state, dispatch }) {
      if (!state.rootPath) return;

      try {
        commit('SET_LOADING', true);
        const response = await fsService.listDirectory(state.rootPath);
        if (response.success) {
          commit('SET_FILE_TREE', response.data);

          // 重新加载所有已展开文件夹的子内容
          const expandedFolders = [...state.expandedFolders];
          for (const folderPath of expandedFolders) {
            // 跳过根目录
            if (folderPath === state.rootPath) continue;
            await dispatch('loadSubDirectory', folderPath);
          }
        }
      } catch (err) {
        console.error('Error refreshing file tree:', err);
      } finally {
        commit('SET_LOADING', false);
      }
    },

    // 打开文件
    async openFile({ commit, state, getters }, path) {
      // 检测是否为图片文件
      const ext = path.split('.').pop().toLowerCase();
      const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg', 'ico'];

      if (imageExtensions.includes(ext)) {
        // 图片文件：添加标签页但不读取内容
        const name = path.split('/').pop() || path.split('\\').pop();
        commit('ADD_TAB', {
          path,
          name,
          ext,
          isImage: true
        });
        commit('SET_ACTIVE_TAB', path);
        return { path, isImage: true };
      }

      // 检查文件是否已打开且内容已缓存（切换标签页时不重新请求）
      const existingTab = state.openTabs.find(t => t.path === path);
      const cachedContent = state.fileContents.get(path);
      if (existingTab && cachedContent !== undefined) {
        // 文件已打开且内容已缓存，直接切换激活标签页
        commit('SET_ACTIVE_TAB', path);
        return { path, content: cachedContent, fromCache: true };
      }

      try {
        commit('SET_LOADING', true);
        const response = await fsService.readFile(path);
        if (response.success) {
          const file = response.data;
          commit('SET_FILE_CONTENT', { path, content: file.content || '' });

          commit('ADD_TAB', {
            path,
            name: file.name,
            ext
          });

          commit('SET_ACTIVE_TAB', path);
          return { path, content: file.content };
        }
      } catch (err) {
        console.error('Error opening file:', err);
      } finally {
        commit('SET_LOADING', false);
      }
    },

    // 保存文件
    async saveFile({ commit, state }, path) {
      const content = state.fileContents.get(path);
      if (content === undefined) return false;

      try {
        commit('SET_LOADING', true);
        const response = await fsService.saveFile(path, content);
        if (response.success) {
          commit('MARK_SAVED', path);
          return true;
        }
      } catch (err) {
        console.error('Error saving file:', err);
      } finally {
        commit('SET_LOADING', false);
      }
      return false;
    },

    // 更新内容
    updateContent({ commit }, { path, content }) {
      commit('SET_FILE_CONTENT', { path, content });
      commit('MARK_UNSAVED', path);
    },

    // 关闭标签页
    closeTab({ commit, state }, path) {
      commit('REMOVE_TAB', path);

      if (state.activeTabPath === path) {
        const remainingTabs = state.openTabs;
        if (remainingTabs.length > 0) {
          const index = state.openTabs.findIndex(t => t.path === path);
          const newIndex = Math.min(index, remainingTabs.length - 1);
          commit('SET_ACTIVE_TAB', remainingTabs[newIndex]?.path || null);
        } else {
          commit('SET_ACTIVE_TAB', null);
        }
      }
    },

    // 创建文件
    async createFile({ commit, state, dispatch }, { parentPath, name }) {
      if (!state.rootPath) return null;

      try {
        commit('SET_LOADING', true);
        const path = parentPath ? `${parentPath}\\${name}` : `${state.rootPath}\\${name}`;
        const response = await fsService.createFile(path, false);
        if (response.success) {
          await dispatch('refreshFileTree');
          return response.data;
        }
      } catch (err) {
        console.error('Error creating file:', err);
      } finally {
        commit('SET_LOADING', false);
      }
      return null;
    },

    // 创建文件夹
    async createFolder({ commit, state, dispatch }, { parentPath, name }) {
      if (!state.rootPath) return null;

      try {
        commit('SET_LOADING', true);
        const path = parentPath ? `${parentPath}\\${name}` : `${state.rootPath}\\${name}`;
        const response = await fsService.createFile(path, true);
        if (response.success) {
          await dispatch('refreshFileTree');
          return response.data;
        }
      } catch (err) {
        console.error('Error creating folder:', err);
      } finally {
        commit('SET_LOADING', false);
      }
      return null;
    },

    // 删除文件
    async deleteFile({ commit, state, dispatch }, path) {
      try {
        commit('SET_LOADING', true);
        const response = await fsService.deleteFile(path);
        if (response.success) {
          commit('REMOVE_TAB', path);
          await dispatch('refreshFileTree');
          return true;
        }
      } catch (err) {
        console.error('Error deleting file:', err);
      } finally {
        commit('SET_LOADING', false);
      }
      return false;
    },

    // 删除文件夹
    async deleteFolder({ commit, state, dispatch }, path) {
      try {
        commit('SET_LOADING', true);
        const response = await fsService.deleteFile(path);
        if (response.success) {
          // 关闭该文件夹下的所有标签页
          const tabsToClose = state.openTabs.filter(t => t.path.startsWith(path + '\\'));
          tabsToClose.forEach(t => commit('REMOVE_TAB', t.path));
          await dispatch('refreshFileTree');
          return true;
        }
      } catch (err) {
        console.error('Error deleting folder:', err);
      } finally {
        commit('SET_LOADING', false);
      }
      return false;
    },

    // 重命名
    async renameFile({ commit, state, dispatch }, { oldPath, newName }) {
      try {
        commit('SET_LOADING', true);
        const response = await fsService.rename(oldPath, newName);
        if (response.success) {
          // 更新标签页
          const tabIndex = state.openTabs.findIndex(t => t.path === oldPath);
          if (tabIndex > -1) {
            const newPath = response.data.path;
            state.openTabs[tabIndex].path = newPath;
            state.openTabs[tabIndex].name = newName;
            if (state.activeTabPath === oldPath) {
              commit('SET_ACTIVE_TAB', newPath);
            }
            const cachedContent = state.fileContents.get(oldPath);
            if (cachedContent !== undefined) {
              state.fileContents.delete(oldPath);
              state.fileContents.set(newPath, cachedContent);
            }
          }
          await dispatch('refreshFileTree');
          return response.data;
        }
      } catch (err) {
        console.error('Error renaming file:', err);
      } finally {
        commit('SET_LOADING', false);
      }
      return null;
    },

    // 移动文件或文件夹
    async moveFile({ commit, state, dispatch }, { sourcePath, destinationPath }) {
      try {
        commit('SET_LOADING', true);

        const response = await fsService.move(sourcePath, destinationPath);

        if (response.success) {
          const sourceName = sourcePath.split(/[/\\]/).pop();

          // 检查是否是文件夹移动（通过检查展开状态或标签页路径前缀）
          const isFolder = state.expandedFolders.some(p => p.startsWith(sourcePath)) ||
                          state.openTabs.some(t => t.path.startsWith(sourcePath + '\\') || t.path.startsWith(sourcePath + '/'));

          if (isFolder) {
            // 文件夹移动：批量更新路径
            commit('UPDATE_EXPANDED_PATHS', {
              oldPathPrefix: sourcePath,
              newPathPrefix: destinationPath
            });
            commit('UPDATE_TAB_PATHS', {
              oldPathPrefix: sourcePath,
              newPathPrefix: destinationPath
            });
          } else {
            // 文件移动：更新单个标签页路径
            const tabIndex = state.openTabs.findIndex(t => t.path === sourcePath);
            if (tabIndex > -1) {
              const tab = state.openTabs[tabIndex];
              tab.path = destinationPath;
              tab.name = sourceName;

              if (state.activeTabPath === sourcePath) {
                commit('SET_ACTIVE_TAB', destinationPath);
              }

              const cachedContent = state.fileContents.get(sourcePath);
              if (cachedContent !== undefined) {
                state.fileContents.delete(sourcePath);
                state.fileContents.set(destinationPath, cachedContent);
              }

              const unsavedIndex = state.unsavedChanges.indexOf(sourcePath);
              if (unsavedIndex > -1) {
                state.unsavedChanges.splice(unsavedIndex, 1);
                state.unsavedChanges.push(destinationPath);
              }
            }
          }

          await dispatch('refreshFileTree');
          return response.data;
        }
      } catch (err) {
        console.error('Error moving file:', err);
        throw err;
      } finally {
        commit('SET_LOADING', false);
      }
      return null;
    },

    // Clear all state when user logs out (called from auth module)
    clearAllState({ commit }) {
      commit('CLEAR_ALL_STATE');
    },

    // 特殊标签页
    openSpecialTab({ commit, state }, { id, title, component, ...extraData }) {
      commit('ADD_SPECIAL_TAB', { id, title, component, ...extraData });
      commit('SET_ACTIVE_SPECIAL_TAB', id);
      commit('SET_ACTIVE_TAB', null);
    },

    closeSpecialTab({ commit, state }, id) {
      commit('REMOVE_SPECIAL_TAB', id);
      if (state.activeSpecialTab === id) {
        commit('SET_ACTIVE_SPECIAL_TAB', null);
        if (state.openTabs.length > 0) {
          commit('SET_ACTIVE_TAB', state.openTabs[state.openTabs.length - 1].path);
        }
      }
    },

    // 搜索文件内容
    async searchInFiles({ commit, state }, { query, options }) {
      if (!state.rootPath) {
        return [];
      }

      try {
        commit('SET_LOADING', true);
        const response = await fsService.searchInFiles({
          path: state.rootPath,
          query: query,
          matchCase: options?.matchCase || false,
          matchWholeWord: options?.matchWholeWord || false,
          useRegex: options?.useRegex || false
        });

        if (response.success) {
          commit('SET_SEARCH_RESULTS', response.data);
          commit('SET_SEARCH_QUERY', query);
          commit('SET_LOADING', false);
          return response.data;
        }
        commit('SET_LOADING', false);
        return [];
      } catch (err) {
        console.error('Search failed:', err);
        commit('SET_LOADING', false);
        return [];
      }
    },

    // 批量替换文件内容
    async replaceInFiles({ commit, state, dispatch }, { searchQuery, replaceQuery, options }) {
      if (!state.rootPath) {
        return { filesModified: 0, replacementsCount: 0 };
      }

      try {
        commit('SET_LOADING', true);
        const response = await fsService.replaceInFiles({
          path: state.rootPath,
          searchQuery: searchQuery,
          replaceQuery: replaceQuery,
          matchCase: options?.matchCase || false,
          matchWholeWord: options?.matchWholeWord || false,
          useRegex: options?.useRegex || false
        });

        if (response.success) {
          // 刷新已打开的文件内容
          for (const tab of state.openTabs) {
            const fileResponse = await fsService.readFile(tab.path);
            if (fileResponse.success) {
              commit('SET_FILE_CONTENT', {
                path: tab.path,
                content: fileResponse.data.content
              });
            }
          }

          commit('SET_LOADING', false);
          return response.data;
        }
        commit('SET_LOADING', false);
        return { filesModified: 0, replacementsCount: 0 };
      } catch (err) {
        console.error('Replace failed:', err);
        commit('SET_LOADING', false);
        throw err;
      }
    },

    // 保存所有文件
    async saveAllFiles({ state, commit }) {
      const unsavedPaths = [...state.unsavedChanges];
      const results = [];

      for (const path of unsavedPaths) {
        const content = state.fileContents.get(path);
        if (content !== undefined) {
          try {
            const response = await fsService.saveFile(path, content);
            if (response.success) {
              commit('MARK_SAVED', path);
              results.push({ path, success: true });
            } else {
              results.push({ path, success: false, error: 'Save failed' });
            }
          } catch (err) {
            console.error('Error saving file:', path, err);
            results.push({ path, success: false, error: err.message });
          }
        }
      }

      return results;
    }
  }
});
