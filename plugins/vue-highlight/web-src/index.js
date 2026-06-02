/**
 * Vue Highlight Plugin - Frontend Entry Point
 *
 * Provides Monarch syntax highlighting for Vue single-file components (.vue).
 * Uses the IIFE plugin sandbox pattern:
 * - Access Monaco via window.monaco (provided by host)
 * - Export activate/deactivate via window.__pluginExports
 */

const readme = `# Vue Highlight 插件

## 简介

为 Vue 单文件组件（\`.vue\`）提供 Monarch 语法高亮支持。基于 Monaco Editor 的 Monarch 词法分析器，实现对 \`<template>\`、\`<script>\`、\`<style>\` 三大 SFC 块的精准分词和嵌入语言高亮。

## 功能特性

- **SFC 块识别**：自动识别 \`<template>\`、\`<script>\`、\`<style>\` 标签及其 \`lang\` 属性
- **嵌入语言高亮**：
  - \`<template>\` 区域 → HTML 语法高亮
  - \`<script>\` 区域 → JavaScript 语法高亮
  - \`<style>\` 区域 → CSS 语法高亮
- **语言配置**：自动闭合括号、引号配对、注释支持
- **模型自动切换**：监听编辑器就绪事件，将已打开的 \`.vue\` 文件自动切换到 \`vue\` 语言模式

## 技术实现

- 纯前端插件，无 Java 后端代码（使用 \`EmptyPluginEntry\`）
- 通过 Monaco Editor 的 \`setMonarchTokensProvider\` 注册自定义词法分析器
- 通过 \`setLanguageConfiguration\` 设置语言配置（括号配对、自动闭合等）
- 使用 IIFE 打包模式，通过 \`window.__pluginExports\` 导出 \`activate\`/\`deactivate\`

## 项目结构

\`\`\`
vue-highlight/
├── pom.xml                          # Maven 构建配置
├── src/main/resources/META-INF/
│   └── plugin.properties            # 插件元数据
└── web-src/
    ├── index.js                     # 入口：Monarch 词法定义 + 注册逻辑
    ├── manifest.json                # 插件清单
    ├── package.json                 # npm 构建配置
    └── vite.config.js               # Vite 打包配置
\`\`\`

## 构建

\`\`\`bash
# 前端构建
cd web-src && npm install && npm run build

# Maven 打包（含前端构建）
cd .. && mvn package -DskipTests
\`\`\`

构建产物：\`target/vue-highlight-plugin-1.0.0.jar\`

## 激活方式

启动时自动激活（\`activationEvents: ["*"]\`）`;

// ============================================================
// Vue Monarch Language Definition (inlined from vueMonarchLanguage.js)
// ============================================================

var vueMonarchLanguage = {
  defaultToken: '',
  tokenPostfix: '.vue',
  ignoreCase: true,

  brackets: [
    { open: '{', close: '}', token: 'delimiter.curly' },
    { open: '[', close: ']', token: 'delimiter.square' },
    { open: '(', close: ')', token: 'delimiter.parenthesis' },
    { open: '<', close: '>', token: 'delimiter.angle' }
  ],

  tokenizer: {
    root: [
      [/\s+/, ''],
      [/<!--/, 'comment', '@comment'],
      [/<template\b/, { token: 'tag', next: '@templateTag' }],
      [/<script\b/, { token: 'tag', next: '@scriptTag' }],
      [/<style\b/, { token: 'tag', next: '@styleTag' }],
      [/./, '']
    ],

    comment: [
      [/-->/, { token: 'comment', next: '@pop' }],
      [/./, 'comment']
    ],

    templateTag: [
      [/\s+/, ''],
      [/lang\s*=\s*"[^"]*"/, 'attribute.value'],
      [/lang\s*=\s*'[^']*'/, 'attribute.value'],
      [/\w+/, 'attribute.name'],
      [/=/, 'delimiter'],
      [/>/, { token: 'delimiter', next: '@templateBody', nextEmbedded: 'text/html' }]
    ],

    templateBody: [
      [/<\/template\s*>/, { token: '@rematch', next: '@pop', nextEmbedded: '@pop' }],
      [/[^<]+/, ''],
      [/<\/template\s*>/, { token: 'tag', next: '@pop' }]
    ],

    scriptTag: [
      [/\s+/, ''],
      [/lang\s*=\s*"[^"]*"/, 'attribute.value'],
      [/lang\s*=\s*'[^']*'/, 'attribute.value'],
      [/\w+/, 'attribute.name'],
      [/=/, 'delimiter'],
      [/>/, { token: 'delimiter', next: '@scriptBody', nextEmbedded: 'text/javascript' }]
    ],

    scriptBody: [
      [/<\/script\s*>/, { token: '@rematch', next: '@pop', nextEmbedded: '@pop' }],
      [/[^<]+/, ''],
      [/<\/script\s*>/, { token: 'tag', next: '@pop' }]
    ],

    styleTag: [
      [/\s+/, ''],
      [/lang\s*=\s*"[^"]*"/, 'attribute.value'],
      [/lang\s*=\s*'[^']*'/, 'attribute.value'],
      [/\w+/, 'attribute.name'],
      [/=/, 'delimiter'],
      [/>/, { token: 'delimiter', next: '@styleBody', nextEmbedded: 'text/css' }]
    ],

    styleBody: [
      [/<\/style\s*>/, { token: '@rematch', next: '@pop', nextEmbedded: '@pop' }],
      [/[^<]+/, ''],
      [/<\/style\s*>/, { token: 'tag', next: '@pop' }]
    ]
  }
};

// ============================================================
// Register Monaco Vue Language (inlined from registerMonacoVue.js)
// ============================================================

function registerMonacoVueLanguage() {
  var monaco = window.monaco;
  if (!monaco || !monaco.languages) {
    console.warn('[vue-highlight] Monaco languages API not available');
    return { dispose: function() {} };
  }

  var disposables = [];

  var existingLanguages = monaco.languages.getLanguages ? monaco.languages.getLanguages() : [];
  var vueLanguageExists = existingLanguages.some(function(l) { return l.id === 'vue'; });

  if (!vueLanguageExists) {
    try {
      monaco.languages.register({
        id: 'vue',
        extensions: ['.vue'],
        aliases: ['Vue', 'vue'],
        mimetypes: ['text/x-vue', 'application/x-vue']
      });
      console.log('[vue-highlight] Vue language registered');
    } catch (e) {
      console.error('[vue-highlight] Failed to register vue language:', e);
      var langs = monaco.languages.getLanguages ? monaco.languages.getLanguages() : [];
      if (!langs.some(function(l) { return l.id === 'vue'; })) {
        throw new Error('vue-highlight: failed to register language "vue" with Monaco.');
      }
    }
  }

  try {
    console.log('[vue-highlight] Setting Monarch tokens provider with tokenizer states:', Object.keys(vueMonarchLanguage.tokenizer));
    var tokenProvider = monaco.languages.setMonarchTokensProvider('vue', vueMonarchLanguage);
    disposables.push(tokenProvider);
    console.log('[vue-highlight] Monarch tokens provider set successfully');
  } catch (e) {
    console.error('[vue-highlight] Failed to set Monarch tokens provider:', e);
  }

  try {
    var langConfig = monaco.languages.setLanguageConfiguration('vue', {
      comments: {
        lineComment: '//',
        blockComment: ['/*', '*/']
      },
      brackets: [
        ['{', '}'],
        ['[', ']'],
        ['(', ')'],
        ['<', '>']
      ],
      autoClosingPairs: [
        { open: '{', close: '}' },
        { open: '[', close: ']' },
        { open: '(', close: ')' },
        { open: '<', close: '>' },
        { open: '"', close: '"' },
        { open: "'", close: "'" },
        { open: '`', close: '`' }
      ],
      surroundingPairs: [
        { open: '{', close: '}' },
        { open: '[', close: ']' },
        { open: '(', close: ')' },
        { open: '<', close: '>' },
        { open: '"', close: '"' },
        { open: "'", close: "'" },
        { open: '`', close: '`' }
      ]
    });
    disposables.push(langConfig);
  } catch (e) {
    console.warn('[vue-highlight] setLanguageConfiguration skipped:', e);
  }

  return {
    dispose: function() {
      for (var i = disposables.length - 1; i >= 0; i--) {
        disposables[i].dispose();
      }
    }
  };
}

// ============================================================
// Plugin activate / deactivate
// ============================================================

var monacoRegistration = null;

function activate(context, api) {
  console.log('[vue-highlight] Activating...');

  var monaco = window.monaco;

  // Register the vue language immediately
  try {
    monacoRegistration = registerMonacoVueLanguage();
  } catch (e) {
    console.error('[vue-highlight] Vue language registration failed:', e);
  }

  // Listen for monaco-editor-ready to update any existing models
  var bus = api ? api._eventBus : null;
  if (bus) {
    var updateModels = function() {
      try {
        var models = monaco.editor.getModels();
        for (var i = 0; i < models.length; i++) {
          var model = models[i];
          var uri = model.uri.toString();
          if (uri.endsWith('.vue') && model.getLanguageId() !== 'vue') {
            monaco.editor.setModelLanguage(model, 'vue');
          }
        }
      } catch (e) {
        // Ignore errors
      }
    };

    bus.$on('monaco-editor-ready', updateModels);
    context.subscriptions.add({
      dispose: function() {
        bus.$off('monaco-editor-ready', updateModels);
        if (monacoRegistration) {
          monacoRegistration.dispose();
          monacoRegistration = null;
        }
      }
    });
  } else {
    context.subscriptions.add({
      dispose: function() {
        if (monacoRegistration) {
          monacoRegistration.dispose();
          monacoRegistration = null;
        }
      }
    });
  }

  console.log('[vue-highlight] Activated successfully!');
}

function deactivate() {
  console.log('[vue-highlight] Deactivating...');
  if (monacoRegistration) {
    monacoRegistration.dispose();
    monacoRegistration = null;
  }
}

// ============================================================
// Plugin exports
// ============================================================

window.__pluginExports = {
  activate: activate,
  deactivate: deactivate,
  readme: readme,
  contributes: {
    languages: [
      {
        id: 'vue',
        extensions: ['.vue'],
        aliases: ['Vue', 'vue']
      }
    ]
  }
};