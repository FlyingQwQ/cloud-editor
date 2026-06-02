import authService from '../../services/authService';

// 获取全局事件总线
function getEventBus() {
  return window.$eventBus || window.VueApp?.$eventBus;
}

export default {
  namespaced: true,

  state: {
    token: null,
    user: null,
    isLoggedIn: false,
    permissions: [],
    roles: [],
    allowedDirectories: []
  },

  getters: {
    isLoggedIn: state => state.isLoggedIn,
    token: state => state.token,
    user: state => state.user,
    userId: state => state.user?.id,
    username: state => state.user?.username,
    userDisplayName: state => state.user?.displayName || state.user?.username,
    userAvatar: state => state.user?.avatar,
    permissions: state => state.permissions,
    roles: state => state.roles,
    isAdmin: state => state.roles.includes('ROLE_ADMIN'),
    hasPermission: state => (permission) => state.permissions.includes(permission),
    allowedDirectories: state => state.allowedDirectories,
    canAccessPath: state => (path) => {
      return state.allowedDirectories.some(dir => path.startsWith(dir.path));
    }
  },

  mutations: {
    SET_TOKEN(state, token) {
      state.token = token;
      state.isLoggedIn = !!token;
    },

    SET_USER(state, user) {
      state.user = user;
    },

    SET_PERMISSIONS(state, permissions) {
      state.permissions = permissions;
    },

    SET_ROLES(state, roles) {
      state.roles = roles;
    },

    SET_ALLOWED_DIRECTORIES(state, directories) {
      state.allowedDirectories = directories;
    },

    CLEAR_AUTH(state) {
      state.token = null;
      state.user = null;
      state.isLoggedIn = false;
      state.permissions = [];
      state.roles = [];
      state.allowedDirectories = [];
    }
  },

  actions: {
    async login({ commit, dispatch }, { username, password }) {
      const response = await authService.login({ username, password });
      if (response.success) {
        commit('SET_TOKEN', response.data.token);
        commit('SET_USER', response.data);
        commit('SET_ROLES', response.data.roles || []);
        commit('SET_PERMISSIONS', response.data.permissions || []);

        localStorage.setItem('authToken', response.data.token);
        localStorage.setItem('userInfo', JSON.stringify(response.data));

        await dispatch('fetchAllowedDirectories');

        // 触发登录状态变化事件
        const eventBus = getEventBus();
        if (eventBus) {
          eventBus.$emit('auth-state-change', { isLoggedIn: true });
          eventBus.$emit('user-info-change', response.data);
        }
      }
      return response;
    },

    async logout({ commit, rootState, dispatch }) {
      try {
        await authService.logout();
      } catch (e) {
        console.error('Logout error:', e);
      }

      // Clear auth state
      commit('CLEAR_AUTH');
      localStorage.removeItem('authToken');
      localStorage.removeItem('userInfo');

      // 触发登录状态变化事件
      const eventBus = getEventBus();
      if (eventBus) {
        eventBus.$emit('auth-state-change', { isLoggedIn: false });
        eventBus.$emit('user-info-change', null);
      }

      // Clear all application state
      dispatch('clearAllState', null, { root: true });
    },

    // Clear all state when user logs out
    clearAllState({ commit }) {
      // This action is called from auth module but commits to root
      // The actual implementation is in the root store's CLEAR_ALL_STATE mutation
    },

    async fetchAllowedDirectories({ commit }) {
      try {
        const response = await authService.getAllowedDirectories();
        if (response.success && response.data?.allowedDirectories) {
          commit('SET_ALLOWED_DIRECTORIES', response.data.allowedDirectories);
        }
      } catch (e) {
        console.error('Fetch allowed directories error:', e);
      }
    },

    async checkAuth({ commit, dispatch, state }) {
      const token = localStorage.getItem('authToken');
      if (!token) {
        return false;
      }

      commit('SET_TOKEN', token);

      try {
        const response = await authService.checkLogin();
        if (response.success) {
          commit('SET_USER', response.data);
          commit('SET_ROLES', response.data.roles || []);
          commit('SET_PERMISSIONS', response.data.permissions || []);
          commit('SET_ALLOWED_DIRECTORIES', response.data.allowedDirectories || []);

          // 触发用户信息变化事件
          const eventBus = getEventBus();
          if (eventBus) {
            eventBus.$emit('auth-state-change', { isLoggedIn: true });
            eventBus.$emit('user-info-change', response.data);
          }

          return true;
        } else {
          commit('CLEAR_AUTH');
          localStorage.removeItem('authToken');
          localStorage.removeItem('userInfo');

          const eventBus = getEventBus();
          if (eventBus) {
            eventBus.$emit('auth-state-change', { isLoggedIn: false });
          }

          return false;
        }
      } catch (e) {
        commit('CLEAR_AUTH');
        localStorage.removeItem('authToken');
        localStorage.removeItem('userInfo');

        const eventBus = getEventBus();
        if (eventBus) {
          eventBus.$emit('auth-state-change', { isLoggedIn: false });
        }

        return false;
      }
    },

    async fetchPermissions({ commit }) {
      try {
        const response = await authService.getPermissions();
        if (response.success) {
          commit('SET_PERMISSIONS', response.data.permissions || []);
          commit('SET_ROLES', response.data.roles || []);

          // 触发用户信息变化事件
          const eventBus = getEventBus();
          if (eventBus) {
            eventBus.$emit('user-info-change', {
              permissions: response.data.permissions,
              roles: response.data.roles
            });
          }
        }
      } catch (e) {
        console.error('Fetch permissions error:', e);
      }
    }
  }
};
