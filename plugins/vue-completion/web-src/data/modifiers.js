var MODIFIERS = {
  // v-on / @ modifiers
  'v-on': [
    { label: 'prevent', detail: 'event.preventDefault()', documentation: 'Calls event.preventDefault() before invoking the handler.' },
    { label: 'stop', detail: 'event.stopPropagation()', documentation: 'Calls event.stopPropagation() to stop event bubbling.' },
    { label: 'once', detail: 'Trigger at most once', documentation: 'The event listener is removed after being called once.' },
    { label: 'capture', detail: 'Use capture phase', documentation: 'Add the event listener in capture mode (fires before bubbling).' },
    { label: 'self', detail: 'Only if event.target === element', documentation: 'Only trigger the handler if event.target is the element itself.' },
    { label: 'passive', detail: 'No preventDefault()', documentation: 'The listener will never call preventDefault(). Improves scroll performance.' },
    { label: 'left', detail: 'Left mouse button only', documentation: 'Only trigger for the left mouse button.' },
    { label: 'right', detail: 'Right mouse button only', documentation: 'Only trigger for the right mouse button.' },
    { label: 'middle', detail: 'Middle mouse button only', documentation: 'Only trigger for the middle mouse button.' },
    { label: 'native', detail: 'Listen for native DOM event', documentation: 'Listen for a native DOM event on the root element of the component. (Vue 2 only — removed in Vue 3, native events are listened to automatically)' }
  ],
  // @ shorthand — same modifiers as v-on
  '@': [
    { label: 'prevent', detail: 'event.preventDefault()', documentation: 'Calls event.preventDefault() before invoking the handler.' },
    { label: 'stop', detail: 'event.stopPropagation()', documentation: 'Calls event.stopPropagation() to stop event bubbling.' },
    { label: 'once', detail: 'Trigger at most once', documentation: 'The event listener is removed after being called once.' },
    { label: 'capture', detail: 'Use capture phase', documentation: 'Add the event listener in capture mode.' },
    { label: 'self', detail: 'Only if event.target === element', documentation: 'Only trigger the handler if event.target is the element itself.' },
    { label: 'passive', detail: 'No preventDefault()', documentation: 'The listener will never call preventDefault().' },
    { label: 'left', detail: 'Left mouse button only', documentation: 'Only trigger for the left mouse button.' },
    { label: 'right', detail: 'Right mouse button only', documentation: 'Only trigger for the right mouse button.' },
    { label: 'middle', detail: 'Middle mouse button only', documentation: 'Only trigger for the middle mouse button.' },
    { label: 'native', detail: 'Listen for native DOM event', documentation: 'Listen for a native DOM event on the root element of the component. (Vue 2 only)' }
  ],
  // v-model modifiers
  'v-model': [
    { label: 'lazy', detail: 'Sync on change instead of input', documentation: 'Sync after "change" event instead of "input"' },
    { label: 'number', detail: 'Cast to number', documentation: 'Cast the input value to a number.' },
    { label: 'trim', detail: 'Trim whitespace', documentation: 'Automatically trim whitespace from the input value.' }
  ],
  // v-bind / : modifiers
  'v-bind': [
    { label: 'prop', detail: 'Bind as DOM property', documentation: 'Force the binding to be set as a DOM property instead of an attribute.' },
    { label: 'attr', detail: 'Bind as DOM attribute', documentation: 'Force the binding to be set as a DOM attribute instead of a property.' },
    { label: 'camel', detail: 'kebab-case → camelCase', documentation: 'Transform the kebab-case attribute name to camelCase when binding.' },
    { label: 'sync', detail: 'Two-way prop binding', documentation: 'Create a two-way binding on a prop. Equivalent to v-bind:prop + v-on:update:prop. (Vue 2 only — replaced by v-model:propName in Vue 3)' }
  ],
  // : shorthand — same modifiers as v-bind
  ':': [
    { label: 'prop', detail: 'Bind as DOM property', documentation: 'Force the binding to be set as a DOM property instead of an attribute.' },
    { label: 'attr', detail: 'Bind as DOM attribute', documentation: 'Force the binding to be set as a DOM attribute instead of a property.' },
    { label: 'camel', detail: 'kebab-case → camelCase', documentation: 'Transform the kebab-case attribute name to camelCase when binding.' },
    { label: 'sync', detail: 'Two-way prop binding', documentation: 'Create a two-way binding on a prop. (Vue 2 only — replaced by v-model:propName in Vue 3)' }
  ]
};

function getModifierCompletions(directive, prefix) {
  var modifiers = MODIFIERS[directive] || MODIFIERS['@']; // Default to v-on modifiers
  return modifiers.filter(function(m) {
    return !prefix || m.label.indexOf(prefix) === 0;
  }).map(function(m) {
    return {
      label: m.label,
      kind: 9, // Property
      detail: m.detail,
      documentation: m.documentation,
      sortText: '2_' + m.label
    };
  });
}

export { MODIFIERS, getModifierCompletions };
