var COMPOSITION_UTILS = [
  {
    label: 'defineProps',
    detail: '<Props>() => Props',
    insertText: 'defineProps(${1})',
    insertTextRules: 4,
    documentation: 'Declare component props. Only available inside <script setup>. This is a compiler macro — no import required. In TypeScript, you can pass a type argument: defineProps<{ msg: string }>().'
  },
  {
    label: 'defineEmits',
    detail: '<Emits>() => EmitFn<Emits>',
    insertText: 'defineEmits(${1})',
    insertTextRules: 4,
    documentation: 'Declare component custom events. Only available inside <script setup>. Compiler macro, no import needed. In TypeScript: defineEmits<{ (e: \'update\', val: number): void }>().'
  },
  {
    label: 'defineExpose',
    detail: '(exposed?: Record<string, any>) => void',
    insertText: 'defineExpose({\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Expose properties from the <script setup> component\'s setup scope to parent component template refs. Only available in <script setup>.'
  },
  {
    label: 'defineOptions',
    detail: '(options: ComponentOptions) => void',
    insertText: 'defineOptions({\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Declare component options (name, inheritAttrs, etc.) directly inside <script setup>. Compiler macro, available in Vue 3.3+.'
  },
  {
    label: 'defineModel',
    detail: '<T>(name?: string, options?) => ModelRef<T>',
    insertText: 'defineModel(${1})',
    insertTextRules: 4,
    documentation: 'Declare a two-way binding prop that can be consumed via v-model in the parent component. Compiler macro. Available in Vue 3.4+.'
  },
  {
    label: 'withDefaults',
    detail: '<Props>(props: Props, defaults: PropsDefaults<Props>) => Props',
    insertText: 'withDefaults(defineProps<${1:Props}>(), {\n  ${2}\n})',
    insertTextRules: 4,
    documentation: 'Provides default values for TypeScript-declared props. Compiler macro. Only needed with type-only defineProps() declarations.'
  },
  {
    label: 'defineSlots',
    detail: '<Slots>() => Slots',
    insertText: 'defineSlots<{\n  ${1}\n}>()',
    insertTextRules: 4,
    documentation: 'Declare typed slots expected by the component. Compiler macro. Available in Vue 3.3+.'
  },
  // Provide / Inject
  {
    label: 'provide',
    detail: '<T>(key: InjectionKey<T> | string, value: T) => void',
    insertText: 'provide(${1:key}, ${2:value})',
    insertTextRules: 4,
    documentation: 'Provides a value that can be injected by descendant components. The injection key can be a string or a Symbol.'
  },
  {
    label: 'inject',
    detail: '<T>(key: InjectionKey<T> | string, defaultValue?: T) => T',
    insertText: 'inject(${1:key}${2:, defaultValue})',
    insertTextRules: 4,
    documentation: 'Injects a value provided by an ancestor component. An optional default value can be provided as the second argument.'
  },
  // Other utilities
  {
    label: 'nextTick',
    detail: '(callback?: () => void) => Promise<void>',
    insertText: 'nextTick(() => {\n  ${1}\n})',
    insertTextRules: 4,
    documentation: 'Defer the callback to be executed after the next DOM update cycle. Returns a Promise if no callback is provided.'
  },
  {
    label: 'useAttrs',
    detail: '() => Record<string, unknown>',
    insertText: 'useAttrs()',
    documentation: 'Returns the attrs object from the setup context. Contains fallthrough attributes (those not declared as props or emits). Available in <script setup>.'
  },
  {
    label: 'useSlots',
    detail: '() => Record<string, Slot>',
    insertText: 'useSlots()',
    documentation: 'Returns the slots object from the setup context. Available in <script setup>.'
  },
  {
    label: 'useCssModule',
    detail: '(name?: string) => Record<string, string>',
    insertText: 'useCssModule(${1})',
    insertTextRules: 4,
    documentation: 'Returns the CSS module object for the component. In <script setup>, CSS modules are accessed via this function instead of $style.'
  },
  {
    label: 'useCssVars',
    detail: '(getter: (ctx: any) => Record<string, string>) => void',
    documentation: 'Define CSS custom properties that are reactive in <style>. Allows passing reactive values into <style scoped> via CSS v-bind().'
  },
  {
    label: 'useTemplateRef',
    detail: '<T>(key: string) => Ref<T | null>',
    insertText: 'useTemplateRef(\'${1:refName}\')',
    insertTextRules: 4,
    documentation: 'Returns a ref for a template element or component with a matching ref attribute. Available in Vue 3.5+. Type-safe replacement for plain refs on templates.'
  },
  {
    label: 'useId',
    detail: '() => string',
    insertText: 'useId()',
    documentation: 'Generate a unique application-wide ID for accessibility attributes or form elements. Available in Vue 3.5+.'
  }
];

function getCompositionUtilCompletions(prefix) {
  return COMPOSITION_UTILS.filter(function(f) {
    return !prefix || f.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
  }).map(function(f) {
    return {
      label: f.label,
      kind: 2, // Function
      detail: f.detail,
      insertText: f.insertText,
      insertTextRules: f.insertTextRules || 0,
      documentation: f.documentation,
      sortText: '0_' + f.label
    };
  });
}

export { COMPOSITION_UTILS, getCompositionUtilCompletions };
