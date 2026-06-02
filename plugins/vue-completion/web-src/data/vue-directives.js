var VUE_DIRECTIVES = [
  {
    label: 'v-if',
    detail: 'Conditional rendering',
    insertText: 'v-if="${1:condition}"',
    insertTextRules: 4,
    documentation: 'Conditionally render the element based on the truthiness of the expression value.'
  },
  {
    label: 'v-else-if',
    detail: 'Chain conditional',
    insertText: 'v-else-if="${1:condition}"',
    insertTextRules: 4,
    documentation: 'Must appear after an element with v-if or v-else-if. Chain multiple conditional blocks.'
  },
  {
    label: 'v-else',
    detail: 'Fallback conditional',
    insertText: 'v-else',
    documentation: 'Must appear after an element with v-if or v-else-if. Renders when preceding conditions are false.'
  },
  {
    label: 'v-for',
    detail: 'List rendering',
    insertText: 'v-for="(${1:item}, ${2:index}) in ${3:items}" :key="${2:index}"',
    insertTextRules: 4,
    documentation: 'Render the element or template block once for each item in the source data.'
  },
  {
    label: 'v-show',
    detail: 'Toggle visibility',
    insertText: 'v-show="${1:expression}"',
    insertTextRules: 4,
    documentation: 'Toggle the element\'s display CSS property based on the expression. The element is always rendered and stays in the DOM.'
  },
  {
    label: 'v-model',
    detail: 'Two-way binding',
    insertText: 'v-model="${1:binding}"',
    insertTextRules: 4,
    documentation: 'Create a two-way binding on a form input element or a component. Automatically picks the correct property and event based on input type.'
  },
  {
    label: 'v-model:arg',
    detail: 'v-model with argument',
    insertText: 'v-model:${1:name}="${2:binding}"',
    insertTextRules: 4,
    documentation: 'v-model with a named argument. Allows binding multiple v-models on a single component.'
  },
  {
    label: 'v-on',
    detail: 'Event binding (or @)',
    insertText: 'v-on:${1:event}="${2:handler}"',
    insertTextRules: 4,
    documentation: 'Attach an event listener to the element. Shorthand: @. Example: v-on:click="handler" or @click="handler".'
  },
  {
    label: 'v-bind',
    detail: 'Attribute binding (or :)',
    insertText: 'v-bind:${1:attr}="${2:expression}"',
    insertTextRules: 4,
    documentation: 'Dynamically bind one or more attributes, or a component prop, to an expression. Shorthand: :. Example: v-bind:src="url" or :src="url".'
  },
  {
    label: 'v-slot',
    detail: 'Named slot (or #)',
    insertText: 'v-slot:${1:name}="${2:slotProps}"',
    insertTextRules: 4,
    documentation: 'Denote named slots or scoped slots that expect to receive props. Shorthand: #. Example: v-slot:header or #header.'
  },
  {
    label: 'v-text',
    detail: 'Update textContent',
    insertText: 'v-text="${1:expression}"',
    insertTextRules: 4,
    documentation: 'Update the element\'s textContent. If you need to update part of textContent, use mustache interpolations {{ }} instead.'
  },
  {
    label: 'v-html',
    detail: 'Update innerHTML',
    insertText: 'v-html="${1:expression}"',
    insertTextRules: 4,
    documentation: 'Update the element\'s innerHTML. Content is inserted as plain HTML — data bindings are ignored. Be careful of XSS.'
  },
  {
    label: 'v-pre',
    detail: 'Skip compilation',
    insertText: 'v-pre',
    documentation: 'Skip compilation for this element and all its children. The raw mustache tags will be displayed.'
  },
  {
    label: 'v-once',
    detail: 'Render once',
    insertText: 'v-once',
    documentation: 'Render the element and component only once, and skip future updates. Useful for optimizing update performance.'
  },
  {
    label: 'v-memo',
    detail: 'Memoize sub-tree (Vue 3.2+)',
    insertText: 'v-memo="[${1:dependencies}]"',
    insertTextRules: 4,
    documentation: 'Memoize a sub-tree of the template. If the dependency array values remain the same, re-render is skipped.'
  },
  {
    label: 'v-cloak',
    detail: 'Hide until ready',
    insertText: 'v-cloak',
    documentation: 'Remains on the element until the associated component instance finishes compilation. Combined with CSS [v-cloak] { display: none }.'
  },
  // Vue 2 specific directives
  {
    label: 'v-bind.sync',
    detail: 'Two-way prop binding (Vue 2)',
    insertText: ':${1:prop}.sync="${2:binding}"',
    insertTextRules: 4,
    documentation: 'Two-way binding on a prop. Equivalent to v-bind:prop + v-on:update:prop. (Vue 2 only — replaced by v-model:propName in Vue 3)'
  },
  {
    label: 'v-on.native',
    detail: 'Native DOM event on component (Vue 2)',
    insertText: '@${1:event}.native="${2:handler}"',
    insertTextRules: 4,
    documentation: 'Listen for a native DOM event on the root element of the component instead of a custom component event. (Vue 2 only — removed in Vue 3)'
  },
  // Special attributes
  {
    label: 'key',
    detail: 'Special attribute',
    insertText: ':key="${1:id}"',
    insertTextRules: 4,
    documentation: 'Used by Vue\'s virtual DOM algorithm to identify VNodes. Primarily used with v-for for efficient list rendering.'
  },
  {
    label: 'ref',
    detail: 'Special attribute',
    insertText: 'ref="${1:name}"',
    insertTextRules: 4,
    documentation: 'Register a reference to an element or a child component. Access via this.$refs or useTemplateRef().'
  },
  {
    label: 'is',
    detail: 'Special attribute',
    insertText: ':is="${1:component}"',
    insertTextRules: 4,
    documentation: 'Used on the <component> element for dynamic components, or on native elements to treat them as Vue components.'
  },
  // Vue 2 specific special attributes
  {
    label: 'slot',
    detail: 'Slot attribute (Vue 2)',
    insertText: 'slot="${1:name}"',
    insertTextRules: 4,
    documentation: 'Used on a child element to specify which named slot its content belongs to. (Vue 2 only — replaced by v-slot in Vue 2.6+/3.x)'
  },
  {
    label: 'slot-scope',
    detail: 'Scoped slot attribute (Vue 2)',
    insertText: 'slot-scope="${1:props}"',
    insertTextRules: 4,
    documentation: 'Used on a <template> or element to declare the props received from a scoped slot. (Vue 2.5+ only — replaced by v-slot in Vue 2.6+/3.x)'
  },
  {
    label: 'scope',
    detail: 'Scoped slot attribute (Vue 2, deprecated)',
    insertText: 'scope="${1:props}"',
    insertTextRules: 4,
    documentation: 'Deprecated alias for slot-scope. Use slot-scope instead. (Vue 2.0–2.4 only — removed in Vue 2.5+)'
  },
  // Common shorthand forms
  {
    label: '@',
    detail: 'v-on shorthand',
    insertText: '@${1:event}="${2:handler}"',
    insertTextRules: 4,
    documentation: 'Shorthand for v-on. Attach an event listener.'
  },
  {
    label: ':',
    detail: 'v-bind shorthand',
    insertText: ':${1:attr}="${2:expression}"',
    insertTextRules: 4,
    documentation: 'Shorthand for v-bind. Dynamically bind an attribute or prop.'
  },
  {
    label: '#',
    detail: 'v-slot shorthand',
    insertText: '#${1:name}="${2:slotProps}"',
    insertTextRules: 4,
    documentation: 'Shorthand for v-slot. Denote a named slot.'
  }
];

function getVueDirectiveCompletions(prefix) {
  return VUE_DIRECTIVES.filter(function(d) {
    return !prefix || d.label.indexOf(prefix) === 0;
  }).map(function(d) {
    return {
      label: d.label,
      kind: 13, // Keyword
      detail: d.detail,
      insertText: d.insertText,
      insertTextRules: d.insertTextRules || 0,
      documentation: d.documentation,
      sortText: '0_' + d.label
    };
  });
}

export { VUE_DIRECTIVES, getVueDirectiveCompletions };
