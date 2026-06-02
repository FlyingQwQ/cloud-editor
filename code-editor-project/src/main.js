import Vue from 'vue';
import App from './App.vue';
import router from './router';
import store from './store';
import ExtensionSystem from './extensions';
import { i18nPlugin } from './locales';
import { KeybindingService } from './services/KeybindingService';
import './styles/themes.css';
import './styles/main.css';

Vue.config.productionTip = false;

// Create event bus for extension communication
const eventBus = new Vue();

// Install i18n plugin
Vue.use(i18nPlugin);

// Install extension system
ExtensionSystem.install(Vue, { store, router, eventBus });

// Make event bus and keybinding service available globally
Vue.prototype.$eventBus = eventBus;
Vue.prototype.$keybindingService = KeybindingService;

// Global keyboard event listener - unified through KeybindingService
// Use capture phase (true) to intercept before Monaco or browser handles it
document.addEventListener('keydown', (event) => {
  KeybindingService.handleKey(event);
}, true); // Capture phase

// Initialize built-in extensions and then create Vue instance
ExtensionSystem.initializeBuiltins().then(() => {
  console.log('Built-in extensions initialized');

  // Initialize backend plugins after built-in extensions are ready
  return ExtensionSystem.initializePlugins();
}).then(() => {
  console.log('All extensions and plugins initialized');

  new Vue({
    router,
    store,
    render: h => h(App)
  }).$mount('#app');
}).catch(err => {
  console.error('Failed to initialize extensions:', err);

  // Still mount the app even if extensions fail
  new Vue({
    router,
    store,
    render: h => h(App)
  }).$mount('#app');
});