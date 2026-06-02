var LIFECYCLE_HOOKS = [
  {
    label: 'onMounted',
    detail: '(callback: () => void) => void',
    insertText: 'onMounted(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a callback to be called after the component has been mounted. The component is considered mounted after all of its synchronous child components have been mounted (does not include async components or components inside <Suspense>).'
  },
  {
    label: 'onUpdated',
    detail: '(callback: () => void) => void',
    insertText: 'onUpdated(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a callback to be called after the component has updated its DOM tree due to a reactive state change.'
  },
  {
    label: 'onUnmounted',
    detail: '(callback: () => void) => void',
    insertText: 'onUnmounted(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a callback to be called after the component has been unmounted.'
  },
  {
    label: 'onBeforeMount',
    detail: '(callback: () => void) => void',
    insertText: 'onBeforeMount(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a hook to be called right before the component is to be mounted.'
  },
  {
    label: 'onBeforeUpdate',
    detail: '(callback: () => void) => void',
    insertText: 'onBeforeUpdate(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a hook to be called right before the component is about to update its DOM tree due to a reactive state change.'
  },
  {
    label: 'onBeforeUnmount',
    detail: '(callback: () => void) => void',
    insertText: 'onBeforeUnmount(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a hook to be called right before a component instance is to be unmounted.'
  },
  {
    label: 'onErrorCaptured',
    detail: '(callback: (err, instance, info) => boolean | void) => void',
    insertText: 'onErrorCaptured((err, instance, info) => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a hook to be called when an error propagating from a descendant component has been captured. Return false to stop the error from propagating further.'
  },
  {
    label: 'onActivated',
    detail: '(callback: () => void) => void',
    insertText: 'onActivated(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a hook to be called after the component instance is inserted into the DOM as part of a tree cached by <KeepAlive>.'
  },
  {
    label: 'onDeactivated',
    detail: '(callback: () => void) => void',
    insertText: 'onDeactivated(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a hook to be called after the component instance is removed from the DOM as part of a tree cached by <KeepAlive>.'
  },
  {
    label: 'onServerPrefetch',
    detail: '(callback: () => Promise<any>) => void',
    insertText: 'onServerPrefetch(async () => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers an async hook to be called during server-side rendering before the component instance is rendered to HTML. Only available during SSR.'
  },
  {
    label: 'onRenderTracked',
    detail: '(callback: (e: DebuggerEvent) => void) => void',
    insertText: 'onRenderTracked((${1:e}) => {\n  ${2}\n})',
    insertTextRules: 4,
    documentation: 'Registers a debug hook to be called when a reactive dependency is tracked by the component\'s render effect. Only available in development mode.'
  },
  {
    label: 'onRenderTriggered',
    detail: '(callback: (e: DebuggerEvent) => void) => void',
    insertText: 'onRenderTriggered((${1:e}) => {\n  ${2}\n})',
    insertTextRules: 4,
    documentation: 'Registers a debug hook to be called when a reactive dependency triggers the component\'s render effect to re-run. Only available in development mode.'
  }
];

function getLifecycleHookCompletions(prefix) {
  return LIFECYCLE_HOOKS.filter(function(h) {
    return !prefix || h.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
  }).map(function(h) {
    return {
      label: h.label,
      kind: 2, // Function
      detail: h.detail,
      insertText: h.insertText,
      insertTextRules: h.insertTextRules || 0,
      documentation: h.documentation,
      sortText: '2_' + h.label
    };
  });
}

export { LIFECYCLE_HOOKS, getLifecycleHookCompletions };
