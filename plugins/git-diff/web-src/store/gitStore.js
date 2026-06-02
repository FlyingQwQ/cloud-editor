/**
 * Git Vuex Store Module (Plugin version)
 * Uses window.__pluginSandbox.httpApi for backend communication.
 * httpApi.post() returns { success, message, data } — actual payload is in result.data
 */

function getHttpApi() {
  const sandbox = window.__pluginSandbox || {};
  return sandbox.httpApi || null;
}

function getProjectPath() {
  const sandbox = window.__pluginSandbox || {};
  const store = sandbox.store;
  if (!store) return null;
  return store.getters.rootPath || store.state.rootPath || null;
}

function unwrapApiResponse(result) {
  // httpApi (axios) returns response.data which is { success, message, data }
  // If the response has a nested data field, unwrap it
  if (result && result.success !== undefined && result.data !== undefined) {
    return result.data;
  }
  return result;
}

export function createGitStore() {
  return {
    namespaced: true,

    state: {
      isGitRepo: false,
      commits: [],
      selectedCommitHash: null,
      selectedFile: null,
      selectedFilePath: null,
      currentDiff: null,
      branches: [],
      currentBranch: '',
      changedFiles: [],
      isLoading: false,
      isLoadingCommits: false,
      isLoadingFiles: false,
      isLoadingDiff: false,
      hasMoreCommits: false,
      error: null,
      diffPanelIds: []
    },

    getters: {
      isGitRepo: state => state.isGitRepo,
      commits: state => state.commits,
      selectedCommit: state => {
        return state.commits.find(c => c.hash === state.selectedCommitHash) || null;
      },
      selectedFile: state => state.selectedFile,
      selectedFilePath: state => state.selectedFilePath,
      currentDiff: state => state.currentDiff,
      branches: state => state.branches,
      currentBranch: state => state.currentBranch,
      changedFiles: state => state.changedFiles,
      isLoading: state => state.isLoading,
      isLoadingCommits: state => state.isLoadingCommits,
      isLoadingFiles: state => state.isLoadingFiles,
      isLoadingDiff: state => state.isLoadingDiff,
      hasMoreCommits: state => state.hasMoreCommits,
      isLoadingAny: state => state.isLoading || state.isLoadingCommits || state.isLoadingFiles || state.isLoadingDiff,
      error: state => state.error
    },

    mutations: {
      SET_GIT_REPO(state, isGitRepo) {
        state.isGitRepo = isGitRepo;
      },
      SET_COMMITS(state, commits) {
        state.commits = commits;
      },
      ADD_COMMITS(state, commits) {
        state.commits = [...state.commits, ...commits];
      },
      SET_SELECTED_COMMIT(state, hash) {
        state.selectedCommitHash = hash;
      },
      SET_SELECTED_FILE(state, file) {
        state.selectedFile = file;
      },
      SET_SELECTED_FILE_PATH(state, path) {
        state.selectedFilePath = path;
      },
      SET_CURRENT_DIFF(state, diff) {
        state.currentDiff = diff;
      },
      SET_BRANCHES(state, branches) {
        state.branches = branches;
      },
      SET_CURRENT_BRANCH(state, branch) {
        state.currentBranch = branch;
      },
      SET_CHANGED_FILES(state, files) {
        state.changedFiles = files;
      },
      SET_LOADING(state, loading) {
        state.isLoading = loading;
      },
      SET_LOADING_COMMITS(state, loading) {
        state.isLoadingCommits = loading;
      },
      SET_LOADING_FILES(state, loading) {
        state.isLoadingFiles = loading;
      },
      SET_LOADING_DIFF(state, loading) {
        state.isLoadingDiff = loading;
      },
      SET_HAS_MORE_COMMITS(state, hasMore) {
        state.hasMoreCommits = hasMore;
      },
      SET_ERROR(state, error) {
        state.error = error;
      },
      ADD_DIFF_PANEL_ID(state, panelId) {
        if (!state.diffPanelIds.includes(panelId)) {
          state.diffPanelIds.push(panelId);
        }
      },
      REMOVE_DIFF_PANEL_ID(state, panelId) {
        state.diffPanelIds = state.diffPanelIds.filter(id => id !== panelId);
      },
      CLEAR_DIFF_PANEL_IDS(state) {
        state.diffPanelIds = [];
      }
    },

    actions: {
      async checkGitStatus({ commit }) {
        const httpApi = getHttpApi();
        if (!httpApi) return null;
        const projectPath = getProjectPath();
        if (!projectPath) {
          commit('SET_GIT_REPO', false);
          return null;
        }
        commit('SET_LOADING', true);
        try {
          const result = await httpApi.post('/git/status', { projectPath });
          const data = unwrapApiResponse(result);
          commit('SET_GIT_REPO', !!data.gitRepo);
          commit('SET_CURRENT_BRANCH', data.currentBranch || '');
          commit('SET_LOADING', false);
          return data;
        } catch (error) {
          commit('SET_GIT_REPO', false);
          commit('SET_ERROR', 'Failed to check git status');
          commit('SET_LOADING', false);
          return null;
        }
      },

      async loadCommits({ commit }, options = {}) {
        const httpApi = getHttpApi();
        if (!httpApi) return;
        const projectPath = getProjectPath();
        if (!projectPath) return;
        commit('SET_LOADING_COMMITS', true);
        try {
          const result = await httpApi.post('/git/log', {
            projectPath,
            branch: options.branch,
            count: options.count || 50
          });
          const data = unwrapApiResponse(result);
          const commits = data.commits || [];
          if (options.loadMore) {
            commit('ADD_COMMITS', commits);
          } else {
            commit('SET_COMMITS', commits);
          }
          commit('SET_HAS_MORE_COMMITS', commits.length >= (options.count || 50));
          commit('SET_LOADING_COMMITS', false);
        } catch (error) {
          commit('SET_ERROR', 'Failed to load commits');
          commit('SET_LOADING_COMMITS', false);
        }
      },

      async selectCommit({ commit, dispatch }, hash) {
        commit('SET_SELECTED_COMMIT', hash);
        commit('SET_SELECTED_FILE', null);
        commit('SET_SELECTED_FILE_PATH', null);
        commit('SET_CURRENT_DIFF', null);
        if (hash) {
          await dispatch('loadCommitFiles', hash);
        }
      },

      async loadCommitFiles({ commit }, hash) {
        const httpApi = getHttpApi();
        if (!httpApi) return;
        const projectPath = getProjectPath();
        if (!projectPath) return;
        commit('SET_LOADING_FILES', true);
        try {
          const result = await httpApi.post(`/git/commits/${hash}/files`, { projectPath });
          const data = unwrapApiResponse(result);
          commit('SET_CHANGED_FILES', data.files || []);
          commit('SET_LOADING_FILES', false);
        } catch (error) {
          commit('SET_ERROR', 'Failed to load commit files');
          commit('SET_LOADING_FILES', false);
        }
      },

      async loadFileDiff({ commit }, { commitHash, filePath }) {
        const httpApi = getHttpApi();
        if (!httpApi) return;
        const projectPath = getProjectPath();
        if (!projectPath) return;
        commit('SET_LOADING_DIFF', true);
        try {
          const result = await httpApi.post('/git/diff', {
            projectPath,
            commitHash,
            filePath
          });
          const data = unwrapApiResponse(result);
          commit('SET_CURRENT_DIFF', data);
          commit('SET_SELECTED_FILE_PATH', filePath);
          commit('SET_LOADING_DIFF', false);
        } catch (error) {
          commit('SET_ERROR', 'Failed to load diff');
          commit('SET_LOADING_DIFF', false);
        }
      },

      async loadBranches({ commit }) {
        const httpApi = getHttpApi();
        if (!httpApi) return;
        const projectPath = getProjectPath();
        if (!projectPath) return;
        try {
          const result = await httpApi.post('/git/branches', { projectPath });
          const data = unwrapApiResponse(result);
          commit('SET_BRANCHES', data.branches || []);
        } catch (error) {
          commit('SET_ERROR', 'Failed to load branches');
        }
      },

      selectFile({ commit }, file) {
        commit('SET_SELECTED_FILE', file);
      },

      async loadMoreCommits({ commit, dispatch, state }) {
        if (state.isLoadingCommits || !state.hasMoreCommits) return;
        await dispatch('loadCommits', { loadMore: true });
      },

      async refresh({ dispatch }) {
        await dispatch('checkGitStatus');
        await dispatch('loadCommits');
        await dispatch('loadBranches');
      },

      reset({ commit }) {
        commit('SET_COMMITS', []);
        commit('SET_SELECTED_COMMIT', null);
        commit('SET_SELECTED_FILE', null);
        commit('SET_SELECTED_FILE_PATH', null);
        commit('SET_CURRENT_DIFF', null);
        commit('SET_CHANGED_FILES', []);
        commit('SET_BRANCHES', []);
        commit('SET_CURRENT_BRANCH', '');
        commit('SET_ERROR', null);
        commit('SET_HAS_MORE_COMMITS', false);
        commit('CLEAR_DIFF_PANEL_IDS');
      }
    }
  };
}