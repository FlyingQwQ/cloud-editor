// Vue 2 Global API (Vue.xxx)
// Labels are "Vue.xxx" for matching, but insertText does NOT include "Vue."
// because when user types "Vue.", only the part after the dot gets replaced.

var GLOBAL_API = [
  { label: 'Vue.extend', detail: '(options: Object) => Function', insertText: "extend({\n  ${1}\n})", insertTextRules: 4, documentation: 'Create a "subclass" of the base Vue constructor. (Vue 2 only — removed in Vue 3)' },
  { label: 'Vue.component', detail: '(id: string, definition?: Function | Object) => Function', insertText: "component('${1:name}', {\n  ${2}\n})", insertTextRules: 4, documentation: 'Register or retrieve a global component.' },
  { label: 'Vue.directive', detail: '(id: string, definition?: Function | Object) => Function | void', insertText: "directive('${1:name}', {\n  bind(el, binding) {\n    ${2}\n  }\n})", insertTextRules: 4, documentation: 'Register or retrieve a global custom directive.' },
  { label: 'Vue.filter', detail: '(id: string, definition?: Function) => Function | void', insertText: "filter('${1:name}', (value${2:, args}) => {\n  return ${3}\n})", insertTextRules: 4, documentation: 'Register or retrieve a global filter. (Vue 2 only — removed in Vue 3)' },
  { label: 'Vue.mixin', detail: '(mixin: Object) => void', insertText: 'mixin({\n  ${1}\n})', insertTextRules: 4, documentation: 'Apply a mixin globally, affecting every Vue instance created afterwards.' },
  { label: 'Vue.use', detail: '(plugin: Function | Object) => void', insertText: 'use(${1:Plugin}, ${2:options})', insertTextRules: 4, documentation: 'Install a Vue.js plugin.' },
  { label: 'Vue.set', detail: '(target, key, value) => void', insertText: "set(${1:target}, '${2:key}', ${3:value})", insertTextRules: 4, documentation: 'Add a property to a reactive object. (Vue 2 only)' },
  { label: 'Vue.delete', detail: '(target, key) => void', insertText: "delete(${1:target}, '${2:key}')", insertTextRules: 4, documentation: 'Delete a property on an object and trigger reactivity updates. (Vue 2 only)' },
  { label: 'Vue.nextTick', detail: '(callback?) => Promise<void>', insertText: 'nextTick(() => {\n  ${1}\n})', insertTextRules: 4, documentation: 'Defer the callback to be executed after the next DOM update cycle.' },
  { label: 'Vue.observable', detail: '<T>(object: T) => T', insertText: 'observable(${1:{}})', insertTextRules: 4, documentation: 'Make an object reactive. (Vue 2.6+ only — use reactive() in Vue 3)' },
  { label: 'Vue.version', detail: 'string', insertText: 'version', documentation: 'Provides the installed version of Vue as a string.' },
  { label: 'Vue.config', detail: 'Object', insertText: 'config', documentation: 'Global Vue configuration object.' },
  { label: 'Vue.config.silent', detail: 'boolean', insertText: 'config.silent', documentation: 'Suppress all Vue logs and warnings.' },
  { label: 'Vue.config.devtools', detail: 'boolean', insertText: 'config.devtools', documentation: 'Configure whether to allow vue-devtools inspection.' },
  { label: 'Vue.config.errorHandler', detail: '(err, vm, info) => void', insertText: 'config.errorHandler = (err, vm, info) => {\n  ${1}\n}', insertTextRules: 4, documentation: 'Assign a handler for uncaught errors during component render and watchers.' },
  { label: 'Vue.config.warnHandler', detail: '(msg, vm, trace) => void', insertText: 'config.warnHandler = (msg, vm, trace) => {\n  ${1}\n}', insertTextRules: 4, documentation: 'Assign a custom handler for Vue warnings at runtime.' },
  { label: 'Vue.config.keyCodes', detail: '{ [key: string]: number | Array<number> }', insertText: "config.keyCodes = {\n  ${1}: ${2}\n}", insertTextRules: 4, documentation: 'Define custom key alias for v-on. (Vue 2 only)' },
  { label: 'Vue.config.ignoredElements', detail: 'Array<string | RegExp>', insertText: 'config.ignoredElements = [${1}]', insertTextRules: 4, documentation: 'Make Vue ignore custom elements defined outside of Vue. (Vue 2 only)' },
  { label: 'Vue.config.productionTip', detail: 'boolean (default: true)', insertText: 'config.productionTip = false', insertTextRules: 4, documentation: 'Toggle the production tip on Vue startup. (Vue 2 only)' }
];

function getGlobalApiCompletions(prefix) {
  return GLOBAL_API.filter(function(item) {
    return !prefix || item.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
  }).map(function(item) {
    return {
      label: item.label,
      kind: 6, // Class
      detail: item.detail,
      insertText: item.insertText,
      insertTextRules: item.insertTextRules || 0,
      documentation: item.documentation,
      sortText: '5_' + item.label
    };
  });
}

export { GLOBAL_API, getGlobalApiCompletions };