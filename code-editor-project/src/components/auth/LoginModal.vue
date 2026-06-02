<template>
  <div class="login-modal" v-if="visible" @click.self="handleClose">
    <div class="login-container">
      <div class="login-header">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
        <h2>{{ $t('auth.login') || '登录' }}</h2>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label>{{ $t('auth.username') || '用户名' }}</label>
          <input
            type="text"
            v-model="form.username"
            :placeholder="$t('auth.usernamePlaceholder') || '请输入用户名'"
            autocomplete="username"
            ref="usernameInput"
          />
        </div>

        <div class="form-group">
          <label>{{ $t('auth.password') || '密码' }}</label>
          <input
            type="password"
            v-model="form.password"
            :placeholder="$t('auth.passwordPlaceholder') || '请输入密码'"
            autocomplete="current-password"
            @keyup.enter="handleLogin"
          />
        </div>

        <div class="form-error" v-if="error">{{ error }}</div>

        <button type="submit" class="login-btn" :disabled="loading">
          <span v-if="loading" class="loading-spinner"></span>
          <span v-else>{{ $t('auth.loginBtn') || '登录' }}</span>
        </button>
      </form>
    </div>
  </div>
</template>

<script>
import { mapActions } from 'vuex';

export default {
  name: 'LoginModal',
  props: {
    visible: Boolean
  },
  data() {
    return {
      form: {
        username: '',
        password: ''
      },
      error: '',
      loading: false
    };
  },
  watch: {
    visible(val) {
      if (val) {
        this.$nextTick(() => {
          if (this.$refs.usernameInput) {
            this.$refs.usernameInput.focus();
          }
        });
      }
    }
  },
  methods: {
    ...mapActions('auth', ['login']),

    async handleLogin() {
      if (!this.form.username || !this.form.password) {
        this.error = this.$t('auth.requiredFields') || '请输入用户名和密码';
        return;
      }

      this.loading = true;
      this.error = '';

      try {
        const response = await this.login({
          username: this.form.username,
          password: this.form.password
        });

        if (response.success) {
          this.$emit('success');
          this.$emit('close');
          this.resetForm();
        } else {
          this.error = response.message || (this.$t('auth.loginFailed') || '登录失败');
        }
      } catch (e) {
        this.error = this.$t('auth.networkError') || '网络错误，请重试';
      } finally {
        this.loading = false;
      }
    },

    handleClose() {
      // 未登录时不能关闭
      if (!this.$store.state.auth.isLoggedIn) {
        return;
      }
      this.$emit('close');
    },

    resetForm() {
      this.form.username = '';
      this.form.password = '';
      this.error = '';
    }
  }
};
</script>

<style scoped>
.login-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.login-container {
  background: var(--bg-primary);
  border: 1px solid var(--border-primary);
  border-radius: 12px;
  padding: 32px;
  width: 360px;
  max-width: 90%;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.login-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 24px;
  color: var(--text-primary);
}

.login-header svg {
  margin-bottom: 12px;
  color: var(--accent-primary);
}

.login-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 13px;
  color: var(--text-secondary);
}

.form-group input {
  padding: 10px 12px;
  border: 1px solid var(--border-primary);
  border-radius: 6px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 14px;
  outline: none;
  transition: border-color 0.15s ease;
}

.form-group input:focus {
  border-color: var(--accent-primary);
}

.form-group input::placeholder {
  color: var(--text-tertiary);
}

.form-error {
  color: #f44336;
  font-size: 13px;
  text-align: center;
}

.login-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 16px;
  background: var(--accent-primary);
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.15s ease;
}

.login-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.login-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
