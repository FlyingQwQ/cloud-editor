// Theme Service - Centralized theme management
// Provides theme definitions for both Monaco Editor and Terminal

import { oneDarkProTheme } from './oneDarkPro';
import { draculaTheme } from './dracula';
import { highContrastTheme } from './highContrast';

/**
 * Built-in theme definitions
 * Each theme has Monaco definition and UI metadata
 */
export const builtinThemes = [
  {
    id: 'light',
    label: 'Light',
    type: 'light',
    monacoTheme: 'vs',
    definition: null,
    colors: {
      background: '#ffffff',
      foreground: '#333333',
      primary: '#0066cc',
      secondary: '#666666'
    }
  },
  {
    id: 'oneDark',
    label: 'One Dark',
    type: 'dark',
    monacoTheme: 'one-dark-pro',
    definition: oneDarkProTheme,
    colors: {
      background: '#282c34',
      foreground: '#abb2bf',
      primary: '#61afef',
      secondary: '#5c6370'
    }
  },
  {
    id: 'dracula',
    label: 'Dracula',
    type: 'dark',
    monacoTheme: 'dracula',
    definition: draculaTheme,
    colors: {
      background: '#282a36',
      foreground: '#f8f8f2',
      primary: '#bd93f9',
      secondary: '#6272a4'
    }
  },
  {
    id: 'monokai',
    label: 'Monokai',
    type: 'dark',
    monacoTheme: 'vs-dark',
    definition: null,
    colors: {
      background: '#272822',
      foreground: '#f8f8f2',
      primary: '#a6e22e',
      secondary: '#75715e'
    }
  },
  {
    id: 'github',
    label: 'GitHub Dark',
    type: 'dark',
    monacoTheme: 'vs-dark',
    definition: null,
    colors: {
      background: '#0d1117',
      foreground: '#c9d1d9',
      primary: '#58a6ff',
      secondary: '#8b949e'
    }
  },
  {
    id: 'highContrast',
    label: 'High Contrast',
    type: 'highContrast',
    monacoTheme: 'hc-black',
    definition: highContrastTheme,
    colors: {
      background: '#000000',
      foreground: '#ffffff',
      primary: '#ffff00',
      secondary: '#00ff00'
    }
  }
];

/**
 * Get all built-in themes
 * @returns {Array}
 */
export function getBuiltinThemes() {
  return builtinThemes;
}

/**
 * Get theme by ID
 * @param {string} id
 * @returns {object|undefined}
 */
export function getBuiltinTheme(id) {
  return builtinThemes.find(t => t.id === id);
}

/**
 * Get Monaco theme name from theme ID
 * @param {string} themeId
 * @returns {string}
 */
export function getMonacoThemeName(themeId) {
  const theme = getBuiltinTheme(themeId);
  return theme ? theme.monacoTheme : 'one-dark-pro';
}

/**
 * Get theme definition for Monaco
 * @param {string} themeId
 * @returns {object|null}
 */
export function getThemeDefinition(themeId) {
  const theme = getBuiltinTheme(themeId);
  return theme?.definition || null;
}

/**
 * Register all themes with Monaco
 * @param {object} monaco - Monaco editor module
 */
export function registerMonacoThemes(monaco) {
  for (const theme of builtinThemes) {
    if (theme.definition) {
      monaco.editor.defineTheme(theme.monacoTheme, theme.definition);
    }
  }
}

// Extract terminal theme colors from Monaco theme definition
export function getTerminalThemeFromMonaco(themeId) {
  const theme = getBuiltinTheme(themeId);
  const definition = theme?.definition;

  // For built-in VS themes without custom definition, return predefined terminal themes
  if (!definition) {
    return getBuiltinTerminalTheme(themeId);
  }

  const colors = definition.colors || {};
  const rules = definition.rules || [];

  // Find default foreground/background from rules
  const defaultRule = rules.find(r => r.token === '') || {};

  // Extract colors, handling both with and without # prefix
  const extractColor = (key, fallback) => {
    const color = colors[key];
    if (color) {
      return color.startsWith('#') ? color : `#${color}`;
    }
    return fallback;
  };

  // Get foreground and background from rules or colors
  const background = extractColor('editor.background', '#1e1e1e');
  const foreground = extractColor('editor.foreground', '#d4d4d4');

  // Extract ANSI colors from theme rules
  const findTokenColor = (tokenName, fallback) => {
    const rule = rules.find(r => r.token === tokenName || r.token?.includes(tokenName));
    if (rule?.foreground) {
      return rule.foreground.startsWith('#') ? rule.foreground : `#${rule.foreground}`;
    }
    return fallback;
  };

  return {
    background,
    foreground,
    cursor: extractColor('editorCursor.foreground', foreground),
    cursorAccent: background,
    selectionBackground: extractColor('editor.selectionBackground', '#264f78'),
    selectionForeground: foreground,

    // ANSI colors derived from theme syntax colors
    black: background,
    red: findTokenColor('invalid', '#f44747'),
    green: findTokenColor('string', '#6a9955'),
    yellow: findTokenColor('number', '#b89500'),
    blue: findTokenColor('function', '#dcdcaa'),
    magenta: findTokenColor('keyword', '#569cd6'),
    cyan: findTokenColor('type', '#4ec9b0'),
    white: foreground,

    // Bright ANSI colors
    brightBlack: '#6e7681',
    brightRed: findTokenColor('invalid', '#f44747'),
    brightGreen: findTokenColor('string', '#6a9955'),
    brightYellow: findTokenColor('number', '#b89500'),
    brightBlue: findTokenColor('function', '#dcdcaa'),
    brightMagenta: findTokenColor('keyword', '#569cd6'),
    brightCyan: findTokenColor('type', '#4ec9b0'),
    brightWhite: '#ffffff'
  };
}

// Built-in terminal themes for VS built-in editor themes
function getBuiltinTerminalTheme(themeId) {
  const builtinThemes = {
    light: {
      background: '#ffffff',
      foreground: '#333333',
      cursor: '#333333',
      cursorAccent: '#ffffff',
      selectionBackground: '#add6ff',
      selectionForeground: '#333333',
      black: '#000000',
      red: '#cd3131',
      green: '#00bc00',
      yellow: '#949800',
      blue: '#0451a5',
      magenta: '#bc05bc',
      cyan: '#0598bc',
      white: '#555555',
      brightBlack: '#666666',
      brightRed: '#cd3131',
      brightGreen: '#14ce14',
      brightYellow: '#b5ba00',
      brightBlue: '#0451a5',
      brightMagenta: '#bc05bc',
      brightCyan: '#0598bc',
      brightWhite: '#a5a5a5'
    },
    monokai: {
      background: '#272822',
      foreground: '#f8f8f2',
      cursor: '#f8f8f0',
      cursorAccent: '#272822',
      selectionBackground: '#49483e',
      selectionForeground: '#f8f8f2',
      black: '#272822',
      red: '#f92672',
      green: '#a6e22e',
      yellow: '#e6db74',
      blue: '#66d9ef',
      magenta: '#fd5ff7',
      cyan: '#a1efe4',
      white: '#f8f8f2',
      brightBlack: '#75715e',
      brightRed: '#f92672',
      brightGreen: '#a6e22e',
      brightYellow: '#e6db74',
      brightBlue: '#66d9ef',
      brightMagenta: '#fd5ff7',
      brightCyan: '#a1efe4',
      brightWhite: '#f9f8f5'
    },
    github: {
      background: '#f6f8fa',
      foreground: '#24292f',
      cursor: '#24292f',
      cursorAccent: '#f6f8fa',
      selectionBackground: '#b6e3ff',
      selectionForeground: '#24292f',
      black: '#24292f',
      red: '#cf222e',
      green: '#1a7f37',
      yellow: '#9a6700',
      blue: '#0550ae',
      magenta: '#8250df',
      cyan: '#0550ae',
      white: '#57606a',
      brightBlack: '#57606a',
      brightRed: '#a40e26',
      brightGreen: '#2da44e',
      brightYellow: '#bf8700',
      brightBlue: '#0969da',
      brightMagenta: '#8250df',
      brightCyan: '#0969da',
      brightWhite: '#8c959f'
    },
    highContrast: {
      background: '#000000',
      foreground: '#ffffff',
      cursor: '#ffff00',
      cursorAccent: '#000000',
      selectionBackground: '#00ffff',
      selectionForeground: '#000000',
      black: '#000000',
      red: '#ff0000',
      green: '#00ff00',
      yellow: '#ffff00',
      blue: '#00ffff',
      magenta: '#ff00ff',
      cyan: '#00ffff',
      white: '#ffffff',
      brightBlack: '#808080',
      brightRed: '#ff0000',
      brightGreen: '#00ff00',
      brightYellow: '#ffff00',
      brightBlue: '#00ffff',
      brightMagenta: '#ff00ff',
      brightCyan: '#00ffff',
      brightWhite: '#ffffff'
    }
  };

  return builtinThemes[themeId] || builtinThemes.light;
}

export default {
  builtinThemes,
  getBuiltinThemes,
  getBuiltinTheme,
  getMonacoThemeName,
  getThemeDefinition,
  registerMonacoThemes,
  getTerminalThemeFromMonaco
};
