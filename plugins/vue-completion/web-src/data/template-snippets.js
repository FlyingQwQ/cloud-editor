var TEMPLATE_SNIPPETS = [
  {
    label: 'v-for-snippet',
    detail: 'v-for with :key',
    insertText: 'v-for="(${1:item}, ${2:index}) in ${3:items}" :key="${2:index}"',
    insertTextRules: 4,
    documentation: 'Loop through items with index and :key binding.'
  },
  {
    label: 'v-if-snippet',
    detail: 'v-if / v-else block',
    insertText: 'v-if="${1:condition}"',
    insertTextRules: 4,
    documentation: 'Conditionally render element.'
  },
  {
    label: 'v-model-snippet',
    detail: 'Two-way binding on input',
    insertText: 'v-model="${1:data}"',
    insertTextRules: 4,
    documentation: 'Create a two-way data binding on a form element.'
  },
  {
    label: 'class-binding',
    detail: 'Dynamic class binding',
    insertText: ':class="{ ${1:active}: ${2:isActive} }"',
    insertTextRules: 4,
    documentation: 'Dynamically toggle CSS classes using an object syntax.'
  },
  {
    label: 'style-binding',
    detail: 'Dynamic style binding',
    insertText: ':style="{ ${1:color}: ${2:value} }"',
    insertTextRules: 4,
    documentation: 'Dynamically apply CSS styles using an object syntax.'
  },
  {
    label: 'event-handler',
    detail: '@event handler',
    insertText: '@${1:click}="${2:handler}(${3:\\$event})"',
    insertTextRules: 4,
    documentation: 'Attach an event listener with handler function and \$event argument.'
  },
  {
    label: 'mustache',
    detail: '{{ }} interpolation',
    insertText: '{{ ${1:expression} }}',
    insertTextRules: 4,
    documentation: 'Interpolate a JavaScript expression in the template.'
  },
  {
    label: 'sfc-template',
    detail: 'Vue SFC boilerplate',
    insertText: '<template>\n  <div>\n    ${1}\n  </div>\n</template>\n\n<script${2: setup}>\n${3}\n</script>\n\n<style${4: scoped}>\n${5}\n</style>',
    insertTextRules: 4,
    documentation: 'Vue single-file component boilerplate with template, script, and style blocks.'
  },
  {
    label: 'transition-basic',
    detail: 'Transition wrapper',
    insertText: '<Transition name="${1:fade}">\n  ${2}\n</Transition>',
    insertTextRules: 4,
    documentation: 'Wrap content with Vue Transition component for enter/leave animations.'
  },
  {
    label: 'component-is',
    detail: 'Dynamic component',
    insertText: '<component :is="${1:componentName}"${2: v-bind="${3:props}"} />',
    insertTextRules: 4,
    documentation: 'Render a dynamic component using :is binding.'
  },
  {
    label: 'slot-default',
    detail: 'Default slot',
    insertText: '<slot${1: name="${2:default}"}>${3}</slot>',
    insertTextRules: 4,
    documentation: 'Slot outlet for content distribution.'
  },
  // Vue 2 specific snippets
  {
    label: 'sfc-vue2',
    detail: 'Vue 2 SFC boilerplate',
    insertText: '<template>\n  <div>\n    ${1}\n  </div>\n</template>\n\n<script>\nexport default {\n  name: \'${2:ComponentName}\',\n  props: {\n    ${3}\n  },\n  data() {\n    return {\n      ${4}\n    }\n  },\n  methods: {\n    ${5}\n  }\n}\n</script>\n\n<style${6: scoped}>\n${7}\n</style>',
    insertTextRules: 4,
    documentation: 'Vue 2 single-file component boilerplate with Options API.'
  },
  {
    label: 'sfc-vue2-setup',
    detail: 'Vue 2.7 SFC with Composition API',
    insertText: '<template>\n  <div>\n    ${1}\n  </div>\n</template>\n\n<script setup>\n${2}\n</script>\n\n<style${3: scoped}>\n${4}\n</style>',
    insertTextRules: 4,
    documentation: 'Vue 2.7+ single-file component with <script setup> (Composition API backported to Vue 2).'
  },
  {
    label: 'vue2-data',
    detail: 'Vue 2 data() function',
    insertText: 'data() {\n  return {\n    ${1}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Vue 2 Options API data function returning reactive state.'
  },
  {
    label: 'vue2-methods',
    detail: 'Vue 2 methods block',
    insertText: 'methods: {\n  ${1:methodName}() {\n    ${2}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Vue 2 Options API methods block.'
  },
  {
    label: 'vue2-computed',
    detail: 'Vue 2 computed properties',
    insertText: 'computed: {\n  ${1:name}() {\n    return ${2}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Vue 2 Options API computed properties block.'
  },
  {
    label: 'vue2-watch',
    detail: 'Vue 2 watchers',
    insertText: 'watch: {\n  ${1:propName}(${2:newVal}, ${3:oldVal}) {\n    ${4}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Vue 2 Options API watchers block.'
  },
  {
    label: 'vue2-props',
    detail: 'Vue 2 props definition',
    insertText: 'props: {\n  ${1:propName}: {\n    type: ${2:String},\n    required: ${3:true}\n  }\n},',
    insertTextRules: 4,
    documentation: 'Vue 2 Options API props definition.'
  },
  {
    label: 'vue2-mounted',
    detail: 'Vue 2 mounted hook',
    insertText: 'mounted() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Vue 2 Options API mounted lifecycle hook.'
  },
  {
    label: 'vue2-created',
    detail: 'Vue 2 created hook',
    insertText: 'created() {\n  ${1}\n},',
    insertTextRules: 4,
    documentation: 'Vue 2 Options API created lifecycle hook.'
  },
  {
    label: 'slot-scope-vue2',
    detail: 'Vue 2 scoped slot (deprecated)',
    insertText: '<template slot-scope="${1:props}">\n  ${2}\n</template>',
    insertTextRules: 4,
    documentation: 'Vue 2 scoped slot syntax using slot-scope. (Deprecated in Vue 2.6+ — use v-slot instead.)'
  },
  {
    label: 'named-slot-vue2',
    detail: 'Vue 2 named slot',
    insertText: '<template slot="${1:name}">\n  ${2}\n</template>',
    insertTextRules: 4,
    documentation: 'Vue 2 named slot syntax using slot attribute. (Deprecated in Vue 2.6+ — use v-slot instead.)'
  },
  {
    label: 'filter-vue2',
    detail: 'Vue 2 filter pipe',
    insertText: '{{ ${1:value} | ${2:filterName} }}',
    insertTextRules: 4,
    documentation: 'Vue 2 filter pipe syntax. (Removed in Vue 3 — use computed or methods instead.)'
  }
];

function getTemplateSnippetCompletions(prefix) {
  return TEMPLATE_SNIPPETS.filter(function(s) {
    return !prefix || s.label.indexOf(prefix) === 0;
  }).map(function(s) {
    return {
      label: s.label,
      kind: 14, // Snippet
      detail: s.detail,
      insertText: s.insertText,
      insertTextRules: s.insertTextRules,
      documentation: s.documentation,
      sortText: '9_' + s.label
    };
  });
}

export { TEMPLATE_SNIPPETS, getTemplateSnippetCompletions };
