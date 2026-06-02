import en from './en';
import zh from './zh';

const locales = {
  en,
  zh
};

// 默认语言
let currentLocale = 'zh';

// 从 localStorage 获取保存的语言设置
const savedLocale = localStorage.getItem('locale');
if (savedLocale && locales[savedLocale]) {
  currentLocale = savedLocale;
}

// i18n 工具函数
export const i18n = {
  get locale() {
    return currentLocale;
  },

  set locale(lang) {
    if (locales[lang]) {
      currentLocale = lang;
      localStorage.setItem('locale', lang);
    }
  },

  // 获取翻译文本
  t(key, params = {}) {
    const keys = key.split('.');
    let value = locales[currentLocale];

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        // 如果找不到翻译，返回 key
        console.warn(`Translation not found: ${key}`);
        return key;
      }
    }

    if (typeof value !== 'string') {
      return key;
    }

    // 替换参数
    return value.replace(/\{(\w+)\}/g, (match, param) => {
      return params[param] !== undefined ? params[param] : match;
    });
  },

  // 获取所有可用语言
  get availableLocales() {
    return Object.keys(locales);
  }
};

// Vue 插件
export const i18nPlugin = {
  install(Vue) {
    Vue.prototype.$t = i18n.t;
    Vue.prototype.$i18n = i18n;
  }
};

export default i18n;