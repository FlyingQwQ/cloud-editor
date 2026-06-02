var REACTIVITY_API = [
  {
    label: 'ref',
    detail: '<T>(value: T) => Ref<T>',
    insertText: 'ref(${1:value})',
    insertTextRules: 4,
    documentation: 'Takes an inner value and returns a reactive and mutable ref object. The ref object has a single property .value that points to the inner value.'
  },
  {
    label: 'reactive',
    detail: '<T extends object>(target: T) => UnwrapNestedRefs<T>',
    insertText: 'reactive(${1:{}})',
    insertTextRules: 4,
    documentation: 'Returns a reactive proxy of the object. The reactive conversion is "deep": it affects all nested properties.'
  },
  {
    label: 'computed',
    detail: '<T>(getter: () => T) => ComputedRef<T>',
    insertText: 'computed(() => ${1:expression})',
    insertTextRules: 4,
    documentation: 'Takes a getter function and returns a readonly reactive ref object for the returned value from the getter.'
  },
  {
    label: 'readonly',
    detail: '<T extends object>(target: T) => DeepReadonly<T>',
    insertText: 'readonly(${1:target})',
    insertTextRules: 4,
    documentation: 'Takes an object (reactive or plain) or a ref and returns a readonly proxy to the original.'
  },
  {
    label: 'watchEffect',
    detail: '(effect: () => void) => StopHandle',
    insertText: 'watchEffect(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Runs a function immediately while reactively tracking its dependencies and re-runs it whenever the dependencies are changed.'
  },
  {
    label: 'watchPostEffect',
    detail: '(effect: () => void) => StopHandle',
    insertText: 'watchPostEffect(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Alias of watchEffect() with flush: \'post\' option.'
  },
  {
    label: 'watchSyncEffect',
    detail: '(effect: () => void) => StopHandle',
    insertText: 'watchSyncEffect(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Alias of watchEffect() with flush: \'sync\' option.'
  },
  {
    label: 'watch',
    detail: '(source, callback, options?) => StopHandle',
    insertText: 'watch(${1:source}, (${2:newVal}, ${3:oldVal}) => {\n  ${4}\n})',
    insertTextRules: 4,
    documentation: 'Watches one or more reactive data sources and invokes a callback function when the sources change.'
  },
  {
    label: 'isRef',
    detail: '<T>(r: Ref<T> | unknown) => r is Ref<T>',
    documentation: 'Checks if a value is a ref object.'
  },
  {
    label: 'unref',
    detail: '<T>(ref: T | Ref<T>) => T',
    documentation: 'Returns the inner value if argument is a ref, otherwise returns the argument itself. Syntactic sugar for val = isRef(val) ? val.value : val.'
  },
  {
    label: 'toRef',
    detail: '<T, K extends keyof T>(object: T, key: K) => Ref<T[K]>',
    insertText: 'toRef(${1:object}, \'${2:key}\')',
    insertTextRules: 4,
    documentation: 'Creates a ref object for a property on a source reactive object. The ref maintains a reactive connection to its source property.'
  },
  {
    label: 'toRefs',
    detail: '<T extends object>(object: T) => ToRefs<T>',
    insertText: 'toRefs(${1:reactiveObj})',
    insertTextRules: 4,
    documentation: 'Converts a reactive object to a plain object where each property of the resulting object is a ref pointing to the corresponding property of the original object.'
  },
  {
    label: 'isReactive',
    detail: '(value: unknown) => boolean',
    documentation: 'Checks if an object is a proxy created by reactive() or shallowReactive().'
  },
  {
    label: 'isReadonly',
    detail: '(value: unknown) => boolean',
    documentation: 'Checks whether the passed value is a readonly object.'
  },
  {
    label: 'isProxy',
    detail: '(value: unknown) => boolean',
    documentation: 'Checks whether an object is a proxy created by reactive(), readonly(), shallowReactive(), or shallowReadonly().'
  },
  {
    label: 'shallowRef',
    detail: '<T>(value: T) => ShallowRef<T>',
    documentation: 'Shallow version of ref(). Only .value access itself is tracked for reactivity — nested object mutations are not tracked.'
  },
  {
    label: 'triggerRef',
    detail: '(ref: ShallowRef) => void',
    documentation: 'Force trigger effects that depend on a shallowRef.'
  },
  {
    label: 'customRef',
    detail: '(factory: (track, trigger) => { get, set }) => Ref',
    insertText: 'customRef((track, trigger) => ({\n  get() {\n    track()\n    return ${1:value}\n  },\n  set(newVal) {\n    ${2}\n    trigger()\n  }\n}))',
    insertTextRules: 4,
    documentation: 'Creates a customized ref with explicit control over its dependency tracking and updates triggering.'
  },
  {
    label: 'shallowReactive',
    detail: '<T extends object>(target: T) => T',
    documentation: 'Shallow version of reactive(). Only root-level properties are reactive; nested objects are not converted.'
  },
  {
    label: 'shallowReadonly',
    detail: '<T extends object>(target: T) => Readonly<T>',
    documentation: 'Shallow version of readonly(). Only root-level properties are made readonly.'
  },
  {
    label: 'toRaw',
    detail: '<T>(proxy: T) => T',
    documentation: 'Returns the raw, original object of a reactive or readonly proxy. This is an escape hatch for temporary reads without proxy overhead.'
  },
  {
    label: 'markRaw',
    detail: '<T extends object>(obj: T) => T',
    documentation: 'Marks an object so that it will never be converted to a proxy. Returns the object itself.'
  },
  {
    label: 'effectScope',
    detail: '(detached?: boolean) => EffectScope',
    insertText: 'effectScope()',
    insertTextRules: 4,
    documentation: 'Creates an effect scope object which can capture the reactive effects (i.e. computed and watchers) created within it.'
  },
  {
    label: 'getCurrentScope',
    detail: '() => EffectScope | undefined',
    documentation: 'Returns the current active effect scope if one exists.'
  },
  {
    label: 'onScopeDispose',
    detail: '(fn: () => void) => void',
    insertText: 'onScopeDispose(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Registers a dispose callback on the current active effect scope. The callback fires when the scope is stopped.'
  }
];

function getReactivityApiCompletions(prefix) {
  return REACTIVITY_API.filter(function(f) {
    return !prefix || f.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
  }).map(function(f) {
    return {
      label: f.label,
      kind: 2, // Function
      detail: f.detail,
      insertText: f.insertText,
      insertTextRules: f.insertTextRules || 0,
      documentation: f.documentation,
      sortText: '1_' + f.label
    };
  });
}

export { REACTIVITY_API, getReactivityApiCompletions };
