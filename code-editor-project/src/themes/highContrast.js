/**
 * High Contrast Theme for Monaco Editor
 * Designed for maximum readability and accessibility
 */

export const highContrastTheme = {
  base: 'hc-black',
  inherit: true,
  rules: [
    // Default
    { token: '', foreground: 'ffffff', background: '000000' },
    { token: 'comment', foreground: '00ff00', fontStyle: 'italic' },
    { token: 'comment.doc', foreground: '00ff00', fontStyle: 'italic' },

    // Keywords - bright yellow
    { token: 'keyword', foreground: 'ffff00' },
    { token: 'keyword.control', foreground: 'ffff00' },
    { token: 'keyword.operator', foreground: 'ffff00' },
    { token: 'keyword.other', foreground: 'ffff00' },
    { token: 'keyword.new', foreground: 'ffff00' },
    { token: 'keyword.this', foreground: 'ffff00' },
    { token: 'keyword.class', foreground: '00ffff' },
    { token: 'keyword.function', foreground: 'ffff00' },

    // Strings - bright cyan
    { token: 'string', foreground: '00ffff' },
    { token: 'string.escape', foreground: '00ffff' },
    { token: 'string.quoted', foreground: '00ffff' },
    { token: 'string.template', foreground: '00ffff' },
    { token: 'string.regexp', foreground: '00ffff' },

    // Numbers - bright magenta
    { token: 'number', foreground: 'ff00ff' },
    { token: 'constant.numeric', foreground: 'ff00ff' },
    { token: 'constant', foreground: 'ff00ff' },
    { token: 'constant.language', foreground: 'ffff00' },

    // Types & Classes - bright green
    { token: 'type', foreground: '00ff00' },
    { token: 'type.class', foreground: '00ff00' },
    { token: 'type.interface', foreground: '00ff00' },
    { token: 'type.enum', foreground: '00ff00' },
    { token: 'class', foreground: '00ff00' },
    { token: 'class.declaration', foreground: '00ff00' },

    // Functions - bright white
    { token: 'function', foreground: 'ffffff' },
    { token: 'function.call', foreground: 'ffffff' },
    { token: 'function.declaration', foreground: 'ffffff' },
    { token: 'method', foreground: 'ffffff' },
    { token: 'method.declaration', foreground: 'ffffff' },

    // Variables - bright white
    { token: 'variable', foreground: 'ffffff' },
    { token: 'variable.parameter', foreground: 'ff9900' },
    { token: 'variable.property', foreground: 'ffffff' },
    { token: 'variable.other', foreground: 'ffffff' },
    { token: 'variable.this', foreground: 'ffff00' },

    // Identifiers
    { token: 'identifier', foreground: 'ffffff' },
    { token: 'identifier.function', foreground: 'ffffff' },

    // Operators - bright yellow
    { token: 'operator', foreground: 'ffff00' },
    { token: 'operator.logical', foreground: 'ffff00' },
    { token: 'operator.comparison', foreground: 'ffff00' },
    { token: 'operator.arithmetic', foreground: 'ffff00' },

    // Delimiters
    { token: 'delimiter', foreground: 'ffffff' },
    { token: 'delimiter.bracket', foreground: 'ffffff' },
    { token: 'delimiter.parenthesis', foreground: 'ffffff' },
    { token: 'delimiter.square', foreground: 'ffffff' },

    // Tags (HTML/XML) - bright yellow
    { token: 'tag', foreground: 'ffff00' },
    { token: 'tag.id', foreground: '00ff00' },
    { token: 'tag.class', foreground: '00ffff' },
    { token: 'meta.tag', foreground: 'ffff00' },

    // Attributes - bright cyan
    { token: 'attribute.name', foreground: '00ffff' },
    { token: 'attribute.value', foreground: '00ffff' },

    // Punctuation
    { token: 'punctuation', foreground: 'ffffff' },
    { token: 'punctuation.definition', foreground: 'ffffff' },

    // Support
    { token: 'support.function', foreground: 'ffffff' },
    { token: 'support.class', foreground: '00ff00' },
    { token: 'support.constant', foreground: 'ff00ff' },
    { token: 'support.type', foreground: '00ff00' },
    { token: 'support.variable', foreground: 'ffffff' },

    // Storage
    { token: 'storage', foreground: 'ffff00' },
    { token: 'storage.type', foreground: '00ff00' },
    { token: 'storage.modifier', foreground: 'ffff00' },

    // Invalid - bright red
    { token: 'invalid', foreground: 'ff0000' },
    { token: 'invalid.illegal', foreground: 'ff0000' },
    { token: 'invalid.deprecated', foreground: 'ff9900' },

    // Diff
    { token: 'diff.inserted', foreground: '00ff00' },
    { token: 'diff.deleted', foreground: 'ff0000' },
    { token: 'diff.modified', foreground: 'ffff00' },

    // JSON
    { token: 'string.key.json', foreground: '00ff00' },
    { token: 'string.value.json', foreground: '00ffff' },

    // CSS
    { token: 'entity.name.tag.css', foreground: 'ffff00' },
    { token: 'entity.other.attribute-name.css', foreground: '00ffff' },
    { token: 'support.constant.property-value.css', foreground: '00ffff' },
    { token: 'support.type.property-name.css', foreground: '00ff00' },

    // Markdown
    { token: 'heading', foreground: 'ffff00' },
    { token: 'emphasis', foreground: 'ffffff', fontStyle: 'italic' },
    { token: 'strong', foreground: 'ffffff', fontStyle: 'bold' },
    { token: 'link', foreground: '00ffff' },
  ],
  colors: {
    // Editor background - pure black
    'editor.background': '#000000',
    'editor.foreground': '#ffffff',

    // Cursor - bright yellow
    'editorCursor.foreground': '#ffff00',
    'editorCursor.background': '#000000',

    // Selection - bright cyan with transparency
    'editor.selectionBackground': '#00ffff40',
    'editor.inactiveSelectionBackground': '#00ffff20',
    'editor.selectionHighlightBackground': '#00ffff30',

    // Line highlight
    'editor.lineHighlightBackground': '#1a1a1a',
    'editorLineNumber.activeForeground': '#ffff00',

    // Line numbers - bright green
    'editorLineNumber.foreground': '#00ff00',

    // Whitespace - visible
    'editorWhitespace.foreground': '#404040',

    // Indent guides - bright
    'editorIndentGuide.background': '#404040',
    'editorIndentGuide.activeBackground': '#00ff00',

    // Bracket matching - bright yellow
    'editorBracketMatch.background': '#ffff0040',
    'editorBracketMatch.border': '#ffff00',

    // Current line
    'editor.rangeHighlightBackground': '#1a1a1a',

    // Search - bright magenta
    'editor.findMatchBackground': '#ff00ff60',
    'editor.findMatchHighlightBackground': '#ff00ff40',
    'editor.findRangeHighlightBackground': '#1a1a1a',

    // Word highlight
    'editor.wordHighlightBackground': '#ffff0040',
    'editor.wordHighlightStrongBackground': '#00ff0040',

    // Hover
    'editorHoverWidget.background': '#000000',
    'editorHoverWidget.border': '#ffff00',

    // Suggestions
    'editorSuggestWidget.background': '#000000',
    'editorSuggestWidget.border': '#ffff00',
    'editorSuggestWidget.selectedBackground': '#ffff0040',
    'editorSuggestWidget.highlightForeground': '#ffff00',

    // Minimap
    'minimap.background': '#000000',
    'minimap.selectionHighlight': '#ffff00',
    'minimap.findMatchHighlight': '#ff00ff',

    // Scrollbar - bright colors
    'scrollbarSlider.background': '#00ff0040',
    'scrollbarSlider.hoverBackground': '#00ff0060',
    'scrollbarSlider.activeBackground': '#00ff0080',

    // Links
    'editorLink.activeForeground': '#00ffff',

    // Errors and warnings - high visibility
    'editorError.foreground': '#ff0000',
    'editorWarning.foreground': '#ffff00',
    'editorInfo.foreground': '#00ffff',

    // Gutter
    'editorGutter.background': '#000000',
    'editorGutter.modifiedBackground': '#ffff00',
    'editorGutter.addedBackground': '#00ff00',
    'editorGutter.deletedBackground': '#ff0000',
  }
};

export default highContrastTheme;
