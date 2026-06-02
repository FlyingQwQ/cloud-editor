// Vue 2 Options API completions for <script> region
var OPTIONS_API = [
  {
    label: 'data',
    detail: '() => Object',
    insertText: 'data() {\n  return {\n    ${1}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Declare the reactive data for the component instance. Must be a function that returns an object.'
  },
  {
    label: 'props',
    detail: 'Array | Object',
    insertText: 'props: {\n  ${1:propName}: {\n    type: ${2:String},\n    required: ${3:true}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Declare the props the component accepts. Can be an array of prop names or an object-based syntax with type/validation.'
  },
  {
    label: 'computed',
    detail: '{ [key: string]: Function | { get, set } }',
    insertText: 'computed: {\n  ${1:name}() {\n    return ${2}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Declare computed properties. Computed properties are cached based on their reactive dependencies.'
  },
  {
    label: 'methods',
    detail: '{ [key: string]: Function }',
    insertText: 'methods: {\n  ${1:methodName}() {\n    ${2}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Declare methods to be mixed into the Vue instance. Accessible directly on the instance or used in directive expressions.'
  },
  {
    label: 'watch',
    detail: 'Object — { [key: string]: Function | string | Object }',
    insertText: 'watch: {\n  ${1:propName}(${2:newVal}, ${3:oldVal}) {\n    ${4}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Declare watchers. A watcher reacts to changes on a reactive property. Supports deep and immediate options.'
  },
  {
    label: 'emits',
    detail: 'Array | Object',
    insertText: 'emits: [${1}],',
    insertTextRules: 4,
    documentation: 'Declare the custom events the component emits. Can be an array of event names or an object with validation. (Vue 2.4+/3.x)'
  },
  {
    label: 'setup',
    detail: '(props, context) => Object',
    insertText: 'setup(props, { attrs, slots, emit, expose }) {\n  ${1}\n  return { ${2} }\n},',
    insertTextRules: 4,
    documentation: 'Composition API entry point. Called before the component is created, after props resolution. Returns object to expose to template. (Vue 2.7+/3.x)'
  },
  {
    label: 'name',
    detail: 'string',
    insertText: "name: '${1:ComponentName}',",
    insertTextRules: 4,
    documentation: 'Declare the component name. Used for recursive components, devtools display, and component matching.'
  },
  {
    label: 'inheritAttrs',
    detail: 'boolean (default: true)',
    insertText: 'inheritAttrs: ${1:false},',
    insertTextRules: 4,
    documentation: 'Controls whether the root element inherits fallthrough attributes. Set to false to prevent automatic attribute inheritance.'
  },
  {
    label: 'components',
    detail: '{ [name: string]: Component }',
    insertText: 'components: {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Register child components to make them available in the template.'
  },
  {
    label: 'directives',
    detail: '{ [name: string]: Directive }',
    insertText: 'directives: {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Register custom directives to make them available in the template.'
  },
  {
    label: 'filters',
    detail: '{ [name: string]: Function }',
    insertText: 'filters: {\n  ${1:filterName}(value) {\n    return ${2}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Declare filters for text formatting. Used with the pipe syntax: {{ value | filterName }}. (Vue 2 only — removed in Vue 3)'
  },
  {
    label: 'mixins',
    detail: 'Array<Object>',
    insertText: 'mixins: [${1}],',
    insertTextRules: 4,
    documentation: 'Mix in other component option objects. Options are merged following a specific merge strategy.'
  },
  {
    label: 'extends',
    detail: 'Object | Function',
    insertText: 'extends: ${1},',
    insertTextRules: 4,
    documentation: 'Declare another component to extend from. Allows single-file component inheritance.'
  },
  {
    label: 'provide',
    detail: 'Object | () => Object',
    insertText: 'provide: {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Provide data to descendant components via dependency injection. Can be an object or a function that returns an object.'
  },
  {
    label: 'inject',
    detail: 'Array | { [key]: string | Symbol | { from, default } }',
    insertText: 'inject: [${1}],',
    insertTextRules: 4,
    documentation: 'Inject data provided by ancestor components. Can be an array of injection keys or an object with from/default options.'
  },
  {
    label: 'model',
    detail: '{ prop, event }',
    insertText: "model: {\n  prop: '${1:value}',\n  event: '${2:input}'\n},",
    insertTextRules: 4,
    documentation: 'Customize the prop and event used for v-model on this component. (Vue 2 only — Vue 3 uses v-model arguments instead)'
  },
  {
    label: 'render',
    detail: '(createElement) => VNode',
    insertText: 'render(h) {\n  return h(${1})\n},',
    insertTextRules: 4,
    documentation: 'Render function as an alternative to templates. Receives createElement (h) as the first argument.'
  },
  {
    label: 'functional',
    detail: 'boolean',
    insertText: 'functional: ${1:true},',
    insertTextRules: 4,
    documentation: 'Make the component functional (stateless, no instance). Receives context as second argument in render. (Vue 2 only — removed in Vue 3)'
  },
  {
    label: 'delimiters',
    detail: '[string, string] (default: ["{{", "}}"])',
    insertText: "delimiters: ['${1:${}', '${2:}}'],",
    insertTextRules: 4,
    documentation: 'Change the plain text interpolation delimiters. Useful when conflicting with server-side templating. (Vue 2 only)'
  },
  {
    label: 'comments',
    detail: 'boolean (default: false)',
    insertText: 'comments: ${1:true},',
    insertTextRules: 4,
    documentation: 'When set to true, HTML comments in templates will be preserved and displayed. (Vue 2 only)'
  },
  {
    label: 'errorCaptured',
    detail: '(err, vm, info) => boolean | void',
    insertText: 'errorCaptured(err, vm, info) {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called when an error from any descendent component is captured. Return false to prevent the error from propagating further.'
  }
];

// Vue 2 Options API lifecycle hooks (different from Composition API onXxx)
var OPTIONS_LIFECYCLE = [
  {
    label: 'beforeCreate',
    detail: '() => void',
    insertText: 'beforeCreate() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called synchronously immediately after the instance has been initialized, before data observation and event/watcher setup.'
  },
  {
    label: 'created',
    detail: '() => void',
    insertText: 'created() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called synchronously after the instance is created. Data, computed, methods, and watch are set up. Not yet mounted.'
  },
  {
    label: 'beforeMount',
    detail: '() => void',
    insertText: 'beforeMount() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called right before the component is mounted. The render function is about to be called for the first time.'
  },
  {
    label: 'mounted',
    detail: '() => void',
    insertText: 'mounted() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called after the component has been mounted. The DOM element is now accessible via this.$el.'
  },
  {
    label: 'beforeUpdate',
    detail: '() => void',
    insertText: 'beforeUpdate() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called when data changes, before the DOM is re-rendered.'
  },
  {
    label: 'updated',
    detail: '() => void',
    insertText: 'updated() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called after a data change causes the DOM to be re-rendered.'
  },
  {
    label: 'beforeDestroy',
    detail: '() => void',
    insertText: 'beforeDestroy() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called right before a component instance is destroyed. The instance is still fully functional. (Vue 2 — renamed to beforeUnmount in Vue 3)'
  },
  {
    label: 'destroyed',
    detail: '() => void',
    insertText: 'destroyed() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called after a component instance has been destroyed. All directives are unbound, event listeners removed, child instances destroyed. (Vue 2 — renamed to unmounted in Vue 3)'
  },
  {
    label: 'activated',
    detail: '() => void',
    insertText: 'activated() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called when a kept-alive component is activated.'
  },
  {
    label: 'deactivated',
    detail: '() => void',
    insertText: 'deactivated() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called when a kept-alive component is deactivated.'
  },
  {
    label: 'errorCaptured',
    detail: '(err, vm, info) => boolean | void',
    insertText: 'errorCaptured(err, vm, info) {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called when an error from any descendent component is captured. Return false to prevent the error from propagating further.'
  },
  {
    label: 'serverPrefetch',
    detail: '() => Promise<any>',
    insertText: 'serverPrefetch() {\n  return ${1}\n},',
    insertTextRules: 4,
    documentation: 'Called during server-side rendering to asynchronously prefetch data. Only available during SSR.'
  }
];

function getOptionsApiCompletions(prefix) {
  var all = OPTIONS_API.concat(OPTIONS_LIFECYCLE);
  return all.filter(function(item) {
    return !prefix || item.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
  }).map(function(item) {
    return {
      label: item.label,
      kind: 9, // Property — all Options API members are object properties
      detail: item.detail,
      insertText: item.insertText,
      insertTextRules: item.insertTextRules || 0,
      documentation: item.documentation,
      sortText: '3_' + item.label
    };
  });
}

export { OPTIONS_API, OPTIONS_LIFECYCLE, getOptionsApiCompletions };
