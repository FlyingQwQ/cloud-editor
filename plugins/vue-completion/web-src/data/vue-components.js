var VUE_COMPONENTS = [
  // PascalCase (Vue 3 style, also valid in Vue 2)
  {
    label: 'Transition',
    detail: 'Animation wrapper',
    documentation: 'Animate elements entering and leaving the DOM. Use with CSS transitions or animations. Props: name, appear, mode, etc.'
  },
  {
    label: 'TransitionGroup',
    detail: 'List animation wrapper',
    documentation: 'Animate groups of elements as they are added, removed, and reordered. Renders a real element (default: span). Props: tag, name, appear, moveClass, etc.'
  },
  {
    label: 'KeepAlive',
    detail: 'Component cache',
    documentation: 'Cache inactive component instances to preserve state and avoid re-rendering. Props: include, exclude, max.'
  },
  {
    label: 'Teleport',
    detail: 'Portal to DOM target (Vue 3)',
    documentation: 'Teleport a component\'s DOM content to another location in the DOM tree. Props: to (CSS selector or element), disabled. (Vue 3 only)'
  },
  {
    label: 'Suspense',
    detail: 'Async dependency coordinator (Vue 3)',
    documentation: 'Coordinate async dependencies in the component tree. Shows fallback content while waiting. Slots: default, fallback. (Vue 3 only)'
  },
  {
    label: 'component',
    detail: 'Dynamic component',
    documentation: 'A meta-component for rendering dynamic components. Use the :is prop to determine which component to render.'
  },
  {
    label: 'slot',
    detail: 'Content outlet',
    documentation: 'Denotes a content distribution outlet in component templates. Use the name attribute for named slots.'
  },
  {
    label: 'template',
    detail: 'Logical container',
    documentation: 'A non-rendered logical container. Used with v-if, v-for, or v-slot to group elements without adding extra DOM nodes.'
  },
  // kebab-case (Vue 2 style, also valid in Vue 3)
  {
    label: 'transition',
    detail: 'Animation wrapper (kebab-case)',
    documentation: 'Animate elements entering and leaving the DOM. Vue 2 kebab-case name for <Transition>.'
  },
  {
    label: 'transition-group',
    detail: 'List animation wrapper (kebab-case)',
    documentation: 'Animate groups of elements. Vue 2 kebab-case name for <TransitionGroup>.'
  },
  {
    label: 'keep-alive',
    detail: 'Component cache (kebab-case)',
    documentation: 'Cache inactive component instances. Vue 2 kebab-case name for <KeepAlive>.'
  }
];

function getVueComponentCompletions(prefix) {
  return VUE_COMPONENTS.filter(function(c) {
    return !prefix || c.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
  }).map(function(c) {
    return {
      label: c.label,
      kind: 6, // Class
      detail: c.detail,
      documentation: c.documentation,
      sortText: '0_' + c.label
    };
  });
}

export { VUE_COMPONENTS, getVueComponentCompletions };
