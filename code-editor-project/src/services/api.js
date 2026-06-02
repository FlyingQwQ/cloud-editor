import axios from 'axios';
import { NotificationRegistry } from '../extensions/registries/NotificationRegistry';
import { i18n } from '../locales';

export const API_BASE_URL = 'http://localhost:2026/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 获取国际化文本
function t(key) {
  return i18n.t(key);
}

/**
 * 检查是否是 token 无效的消息
 */
function isTokenInvalidMessage(message) {
  if (!message) return false;
  const lowerMsg = message.toLowerCase();
  return lowerMsg.includes('token') ||
         lowerMsg.includes('登录') ||
         lowerMsg.includes('未登录') ||
         lowerMsg.includes('过期');
}

/**
 * 处理 token 无效的情况
 */
function handleTokenInvalid() {
  // 清除认证状态
  localStorage.removeItem('authToken');
  localStorage.removeItem('userInfo');

  // 显示通知
  NotificationRegistry.warning(t('auth.loginExpired'), {
    source: t('auth.authFailed'),
    timeout: 5000
  });

  // 触发全局事件显示登录弹窗
  if (window.$eventBus) {
    window.$eventBus.$emit('show-login-required');
  } else if (window.VueApp?.$eventBus) {
    window.VueApp.$eventBus.$emit('show-login-required');
  }
}

// 请求拦截器 - 添加token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers['Authorization'] = token;
    }
    console.log('Request:', config.method?.toUpperCase(), config.url, config.data);
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理错误响应
api.interceptors.response.use(
  response => {
    console.log('Response:', response.status, response.data);

    // 检查业务逻辑错误 (success: false)
    const data = response.data;
    if (data && data.success === false) {
      const message = data.message || data.error || t('common.error');

      // 检查是否是 token 无效的情况
      if (data.code === 401 || isTokenInvalidMessage(message)) {
        handleTokenInvalid();
        return response.data;
      }

      // 显示应用内通知
      NotificationRegistry.error(message, {
        source: t('common.error'),
        timeout: 5000
      });

      // 如果是权限相关的错误，也显示系统通知
      if (message.includes('权限') || message.includes('permission') || message.includes('无权')) {
        showSystemNotification(t('auth.permissionDenied'), message);
      }

      // 返回原始响应，让调用方可以处理
      return response.data;
    }

    return response.data;
  },
  error => {
    console.error('API Error:', error.response?.status, error.response?.data);

    // 401未认证 - 清除认证状态，触发登录弹窗
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('userInfo');

      // 显示通知
      NotificationRegistry.warning(t('auth.loginExpired'), {
        source: t('auth.authFailed'),
        timeout: 5000
      });

      // 触发全局事件显示登录弹窗
      if (window.$eventBus) {
        window.$eventBus.$emit('show-login-required');
      } else if (window.VueApp?.$eventBus) {
        window.VueApp.$eventBus.$emit('show-login-required');
      }
    }

    // 403权限不足
    else if (error.response?.status === 403) {
      const message = error.response?.data?.message || t('auth.noPermission');

      // 显示通知
      NotificationRegistry.error(message, {
        source: t('auth.permissionDenied'),
        timeout: 5000
      });

      // 同时使用系统通知 API
      showSystemNotification(t('auth.permissionDenied'), message);
    }

    // 404 资源不存在
    else if (error.response?.status === 404) {
      const message = error.response?.data?.message || t('auth.resourceNotFound');
      NotificationRegistry.error(message, {
        source: t('common.error'),
        timeout: 5000
      });
    }

    // 500 服务器错误
    else if (error.response?.status >= 500) {
      NotificationRegistry.error(t('auth.serverError'), {
        source: t('common.error'),
        timeout: 5000
      });
    }

    // 网络错误
    else if (!error.response) {
      NotificationRegistry.error('网络连接失败，请检查网络', {
        source: t('common.error'),
        timeout: 5000
      });
    }

    return Promise.reject(error);
  }
);

/**
 * 使用系统通知 API 显示通知
 * @param {string} title - 通知标题
 * @param {string} body - 通知内容
 */
export function showSystemNotification(title, body) {
  // 检查浏览器是否支持通知
  if (!('Notification' in window)) {
    console.warn('This browser does not support system notifications');
    return;
  }

  // 检查通知权限
  if (Notification.permission === 'granted') {
    new Notification(title, {
      body: body,
      icon: '/favicon.ico' // 可选：添加图标
    });
  } else if (Notification.permission !== 'denied') {
    // 请求通知权限
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        new Notification(title, {
          body: body,
          icon: '/favicon.ico'
        });
      }
    });
  }
}

/**
 * 请求系统通知权限
 */
export function requestNotificationPermission() {
  if (!('Notification' in window)) {
    console.warn('This browser does not support system notifications');
    return Promise.resolve('unsupported');
  }

  return Notification.requestPermission();
}

/**
 * 检查系统通知权限状态
 */
export function checkNotificationPermission() {
  if (!('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export default api;
