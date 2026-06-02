# Vue Completion 插件

## 简介

为 Vue 单文件组件（`.vue`）提供智能代码补全，覆盖模板（`<template>`）和脚本（`<script>`）两大区域，同时支持 Vue 2 选项式 API 和 Vue 3 组合式 API。

## 功能特性

### 模板区域补全

| 场景 | 触发 | 补全内容 |
|------|------|----------|
| 标签名 | `<` | 100+ HTML5 标签 + Vue 内置组件 |
| 指令名 | `v-` | v-if、v-for、v-model、v-show 等 16 个指令 |
| 事件名 | `@` | click、input、submit、keydown 等 50+ 事件 |
| 修饰符 | `.` | .prevent、.stop、.lazy、.native、.sync 等 |
| 属性名 | 空格 | 指令 + 特殊属性（key、ref、is、slot、slot-scope） |
| 插槽 | `#` | v-slot 简写 |
| 文本内容 | 任意 | `{{ }}` 插值 + 模板代码片段 |

### 脚本区域补全（`<script setup>`）

- 组合式 API：ref、reactive、computed、watch、watchEffect 等
- 生命周期钩子：onMounted、onUpdated、onUnmounted 等
- 编译器宏：defineProps、defineEmits、defineExpose、defineOptions 等
- 工具函数：nextTick、useAttrs、useSlots、useTemplateRef 等

### 脚本区域补全（`<script>` 选项式）

- 选项 API：data、methods、computed、watch、props、filters、mixins 等
- 生命周期钩子：beforeCreate、created、mounted、beforeDestroy、destroyed 等
- 实例属性/方法：`this.$refs`、`this.$emit`、`this.$set`、`this.$nextTick` 等
- 全局 API：`Vue.component`、`Vue.use`、`Vue.mixin`、`Vue.filter` 等

### Vue 2 特有支持

- `.native` 修饰符（监听组件根元素原生事件）
- `.sync` 修饰符（双向 prop 绑定）
- `slot`/`slot-scope` 属性（旧版插槽语法）
- `filters` 选项和 `{{ value | filter }}` 管道语法
- `$set`/`$delete`/`$on`/`$off`/`$once` 等实例方法
- `Vue.filter`/`Vue.extend`/`Vue.observable` 等全局 API
- kebab-case 组件名：`<transition>`、`<keep-alive>`、`<transition-group>`

## 上下文感知

插件通过向后扫描文本自动检测当前光标所在的 SFC 区域：

- **`<template>` 区域**：进一步识别子上下文（标签名/属性名/事件名/修饰符等），仅返回对应类型的补全
- **`<script setup>` 区域**：仅返回组合式 API 补全
- **`<script>` 区域**：仅返回选项式 API 补全
- **`<style>` 区域**：不提供补全

## 触发字符

`<` `空格` `@` `:` `.` `#` `"` `'`

## 项目结构

```
vue-completion/
├── pom.xml
├── src/main/resources/META-INF/
│   └── plugin.properties
└── web-src/
    ├── index.js                     # 入口：注册补全提供器
    ├── context-detector.js          # SFC 区域检测 + 模板子上下文检测
    ├── template-completions.js      # 模板补全路由
    ├── script-completions.js        # 脚本补全路由（区分 setup/选项式）
    ├── data/
    │   ├── html-tags.js             # HTML5 标签数据
    │   ├── vue-directives.js        # Vue 指令数据
    │   ├── vue-components.js        # Vue 内置组件数据
    │   ├── event-names.js           # DOM 事件名数据
    │   ├── modifiers.js             # 指令修饰符数据
    │   ├── template-snippets.js     # 模板代码片段
    │   ├── reactivity-api.js        # 组合式 API 响应式数据
    │   ├── lifecycle-hooks.js       # 组合式生命周期钩子数据
    │   ├── setup-macros.js          # 编译器宏 + 工具函数数据
    │   ├── options-api.js           # 选项式 API 数据
    │   ├── instance-api.js          # 实例属性/方法数据
    │   └── global-api.js            # 全局 API 数据
    ├── manifest.json
    ├── package.json
    └── vite.config.js
```

## 构建

```bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
```

构建产物：`target/vue-completion-plugin-1.0.0.jar`
