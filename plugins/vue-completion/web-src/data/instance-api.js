// Vue 2 instance properties and methods (this.$xxx)
// Labels are "$xxx" — when user types "this.$", we match against the part after "this."
// insertText does NOT include "this." — only the "$xxx(...)" part to be inserted after "this."

var INSTANCE_PROPERTIES = [
  { label: '$data', detail: 'Object', documentation: 'The data object that the component instance is observing.' },
  { label: '$props', detail: 'Object', documentation: 'An object representing the current props a component has received.' },
  { label: '$el', detail: 'Element', documentation: 'The root DOM element that the component instance is managing.' },
  { label: '$options', detail: 'Object', documentation: 'The instantiation options used for the current component instance.' },
  { label: '$parent', detail: 'VueInstance', documentation: 'The parent instance, if the current instance has one.' },
  { label: '$root', detail: 'VueInstance', documentation: 'The root Vue instance of the current component tree.' },
  { label: '$children', detail: 'Array<VueInstance>', documentation: 'The direct child components of the current instance. (Vue 2 only — removed in Vue 3)' },
  { label: '$refs', detail: 'Object', documentation: 'An object of DOM elements and component instances, registered with the ref attribute.' },
  { label: '$slots', detail: '{ [name: string]: VNodeArray }', documentation: 'An object representing the slots passed by the parent.' },
  { label: '$scopedSlots', detail: '{ [name: string]: props => VNodeArray }', documentation: 'An object representing scoped slots. (Vue 2 only — merged into $slots in Vue 3)' },
  { label: '$isServer', detail: 'boolean', documentation: 'Whether the current Vue instance is running on the server. (Vue 2 only)' },
  { label: '$attrs', detail: 'Object', documentation: 'Contains parent-scope attribute bindings that are not recognized as props.' },
  { label: '$listeners', detail: 'Object', documentation: 'Contains parent-scope v-on event listeners. (Vue 2 only — merged into $attrs in Vue 3)' },
  { label: '$vnode', detail: 'VNode', documentation: 'The placeholder VNode for the current component instance. (Internal, Vue 2 only)' }
];

var INSTANCE_METHODS = [
  { label: '$watch', detail: '(expOrFn, callback, options?) => Function', insertText: "$watch('${1:expression}', (${2:newVal}, ${3:oldVal}) => {\n  ${4}\n})", insertTextRules: 4, documentation: 'Watch an expression or computed function on the Vue instance for changes. Returns an unwatch function.' },
  { label: '$set', detail: '(target, key, value) => void', insertText: "$set(${1:target}, '${2:key}', ${3:value})", insertTextRules: 4, documentation: 'Add a property to a reactive object, ensuring the new property is also reactive. (Vue 2 only)' },
  { label: '$delete', detail: '(target, key) => void', insertText: "$delete(${1:target}, '${2:key}')", insertTextRules: 4, documentation: 'Delete a property on an object and trigger reactivity updates. (Vue 2 only)' },
  { label: '$emit', detail: '(eventName, ...args) => void', insertText: "$emit('${1:eventName}', ${2})", insertTextRules: 4, documentation: 'Trigger an event on the current instance.' },
  { label: '$on', detail: '(event, callback) => VueInstance', insertText: "$on('${1:event}', (${2}) => {\n  ${3}\n})", insertTextRules: 4, documentation: 'Listen for a custom event on the current vm. (Vue 2 event bus pattern)' },
  { label: '$once', detail: '(event, callback) => VueInstance', insertText: "$once('${1:event}', (${2}) => {\n  ${3}\n})", insertTextRules: 4, documentation: 'Listen for a custom event, but only once.' },
  { label: '$off', detail: '(event?, callback?) => VueInstance', insertText: "$off('${1:event}', ${2:callback})", insertTextRules: 4, documentation: 'Remove custom event listener(s).' },
  { label: '$nextTick', detail: '(callback?) => Promise<void>', insertText: '$nextTick(() => {\n  ${1}\n})', insertTextRules: 4, documentation: 'Defer the callback to be executed after the next DOM update cycle.' },
  { label: '$mount', detail: '(elementOrSelector?) => VueInstance', insertText: "$mount('${1:#app}')", insertTextRules: 4, documentation: 'Manually mount an unmounted Vue instance.' },
  { label: '$forceUpdate', detail: '() => void', insertText: '$forceUpdate()', documentation: 'Force the component instance to re-render.' },
  { label: '$destroy', detail: '() => void', insertText: '$destroy()', documentation: 'Completely destroy a vm. (Vue 2 only — removed in Vue 3)' }
];

function getInstancePropertyCompletions(prefix) {
  var all = INSTANCE_PROPERTIES.concat(INSTANCE_METHODS);
  return all.filter(function(item) {
    return !prefix || item.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
  }).map(function(item) {
    return {
      label: item.label,
      kind: 6, // Class
      detail: item.detail,
      insertText: item.insertText || item.label,
      insertTextRules: item.insertTextRules || 0,
      documentation: item.documentation,
      sortText: '4_' + item.label
    };
  });
}

export { INSTANCE_PROPERTIES, INSTANCE_METHODS, getInstancePropertyCompletions };