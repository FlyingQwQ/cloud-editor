/**
 * Dracula Official Theme for Monaco Editor
 * Based on https://draculatheme.com/
 */

export const draculaTheme = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    // Default
    { token: '', foreground: 'f8f8f2', background: '282a36' },
    { token: 'comment', foreground: '6272a4', fontStyle: 'italic' },
    { token: 'comment.doc', foreground: '6272a4', fontStyle: 'italic' },

    // Keywords
    { token: 'keyword', foreground: 'ff79c6' },
    { token: 'keyword.control', foreground: 'ff79c6' },
    { token: 'keyword.operator', foreground: 'ff79c6' },
    { token: 'keyword.other', foreground: 'ff79c6' },
    { token: 'keyword.new', foreground: 'ff79c6' },
    { token: 'keyword.this', foreground: 'ff79c6' },
    { token: 'keyword.class', foreground: '8be9fd' },
    { token: 'keyword.function', foreground: 'ff79c6' },

    // Strings
    { token: 'string', foreground: 'f1fa8c' },
    { token: 'string.escape', foreground: 'f1fa8c' },
    { token: 'string.quoted', foreground: 'f1fa8c' },
    { token: 'string.template', foreground: 'f1fa8c' },
    { token: 'string.regexp', foreground: 'f1fa8c' },

    // Numbers
    { token: 'number', foreground: 'bd93f9' },
    { token: 'constant.numeric', foreground: 'bd93f9' },
    { token: 'constant', foreground: 'bd93f9' },

    // Types & Classes
    { token: 'type', foreground: '8be9fd' },
    { token: 'type.class', foreground: '8be9fd' },
    { token: 'type.interface', foreground: '8be9fd' },
    { token: 'type.enum', foreground: '8be9fd' },
    { token: 'class', foreground: '8be9fd' },
    { token: 'class.declaration', foreground: '8be9fd' },

    // Functions
    { token: 'function', foreground: '50fa7b' },
    { token: 'function.call', foreground: '50fa7b' },
    { token: 'function.declaration', foreground: '50fa7b' },
    { token: 'method', foreground: '50fa7b' },
    { token: 'method.declaration', foreground: '50fa7b' },

    // Variables
    { token: 'variable', foreground: 'f8f8f2' },
    { token: 'variable.parameter', foreground: 'ffb86c' },
    { token: 'variable.property', foreground: 'f8f8f2' },
    { token: 'variable.other', foreground: 'f8f8f2' },
    { token: 'variable.this', foreground: 'ff79c6' },

    // Identifiers
    { token: 'identifier', foreground: 'f8f8f2' },
    { token: 'identifier.function', foreground: '50fa7b' },

    // Operators
    { token: 'operator', foreground: 'ff79c6' },
    { token: 'operator.logical', foreground: 'ff79c6' },
    { token: 'operator.comparison', foreground: 'ff79c6' },
    { token: 'operator.arithmetic', foreground: 'ff79c6' },

    // Delimiters
    { token: 'delimiter', foreground: 'f8f8f2' },
    { token: 'delimiter.bracket', foreground: 'f8f8f2' },
    { token: 'delimiter.parenthesis', foreground: 'f8f8f2' },
    { token: 'delimiter.square', foreground: 'f8f8f2' },

    // Tags (HTML/XML)
    { token: 'tag', foreground: 'ff79c6' },
    { token: 'tag.id', foreground: '50fa7b' },
    { token: 'tag.class', foreground: '8be9fd' },
    { token: 'meta.tag', foreground: 'ff79c6' },

    // Attributes
    { token: 'attribute.name', foreground: '50fa7b' },
    { token: 'attribute.value', foreground: 'f1fa8c' },

    // Punctuation
    { token: 'punctuation', foreground: 'f8f8f2' },
    { token: 'punctuation.definition', foreground: 'f8f8f2' },

    // Support
    { token: 'support.function', foreground: '50fa7b' },
    { token: 'support.class', foreground: '8be9fd' },
    { token: 'support.constant', foreground: 'bd93f9' },
    { token: 'support.type', foreground: '8be9fd' },
    { token: 'support.variable', foreground: 'f8f8f2' },

    // Storage
    { token: 'storage', foreground: 'ff79c6' },
    { token: 'storage.type', foreground: '8be9fd' },
    { token: 'storage.modifier', foreground: 'ff79c6' },

    // Invalid
    { token: 'invalid', foreground: 'ff5555' },
    { token: 'invalid.illegal', foreground: 'ff5555' },
    { token: 'invalid.deprecated', foreground: 'ffb86c' },

    // Diff
    { token: 'diff.inserted', foreground: '50fa7b' },
    { token: 'diff.deleted', foreground: 'ff5555' },
    { token: 'diff.modified', foreground: '8be9fd' },

    // JSON
    { token: 'string.key.json', foreground: '50fa7b' },
    { token: 'string.value.json', foreground: 'f1fa8c' },

    // CSS
    { token: 'entity.name.tag.css', foreground: 'ff79c6' },
    { token: 'entity.other.attribute-name.css', foreground: '50fa7b' },
    { token: 'support.constant.property-value.css', foreground: 'f1fa8c' },
    { token: 'support.type.property-name.css', foreground: '8be9fd' },

    // Markdown
    { token: 'heading', foreground: 'bd93f9' },
    { token: 'emphasis', fontStyle: 'italic' },
    { token: 'strong', fontStyle: 'bold' },
    { token: 'link', foreground: '8be9fd' },
  ],
  colors: {
    // Editor background
    'editor.background': '#282a36',
    'editor.foreground': '#f8f8f2',

    // Cursor
    'editorCursor.foreground': '#f8f8f2',
    'editorCursor.background': '#282a36',

    // Selection
    'editor.selectionBackground': '#44475a',
    'editor.inactiveSelectionBackground': '#44475a66',
    'editor.selectionHighlightBackground': '#44475a66',

    // Line highlight
    'editor.lineHighlightBackground': '#44475a66',
    'editorLineNumber.activeForeground': '#f8f8f2',

    // Line numbers
    'editorLineNumber.foreground': '#6272a4',

    // Whitespace
    'editorWhitespace.foreground': '#6272a480',

    // Indent guides
    'editorIndentGuide.background': '#44475a',
    'editorIndentGuide.activeBackground': '#6272a4',

    // Bracket matching
    'editorBracketMatch.background': '#44475a',
    'editorBracketMatch.border': '#50fa7b',

    // Current line
    'editor.rangeHighlightBackground': '#44475a66',

    // Search
    'editor.findMatchBackground': '#ffb86c80',
    'editor.findMatchHighlightBackground': '#ffb86c40',
    'editor.findRangeHighlightBackground': '#44475a66',

    // Word highlight
    'editor.wordHighlightBackground': '#8be9fd40',
    'editor.wordHighlightStrongBackground': '#50fa7b40',

    // Hover
    'editorHoverWidget.background': '#282a36',
    'editorHoverWidget.border': '#44475a',

    // Suggestions
    'editorSuggestWidget.background': '#282a36',
    'editorSuggestWidget.border': '#44475a',
    'editorSuggestWidget.selectedBackground': '#44475a',
    'editorSuggestWidget.highlightForeground': '#50fa7b',

    // Minimap
    'minimap.background': '#282a36',
    'minimap.selectionHighlight': '#44475a',
    'minimap.findMatchHighlight': '#ffb86c',

    // Scrollbar
    'scrollbarSlider.background': '#6272a480',
    'scrollbarSlider.hoverBackground': '#6272a4a0',
    'scrollbarSlider.activeBackground': '#6272a4c0',

    // Links
    'editorLink.activeForeground': '#8be9fd',

    // Errors and warnings
    'editorError.foreground': '#ff5555',
    'editorWarning.foreground': '#ffb86c',
    'editorInfo.foreground': '#8be9fd',

    // Gutter
    'editorGutter.background': '#282a36',
    'editorGutter.modifiedBackground': '#8be9fd',
    'editorGutter.addedBackground': '#50fa7b',
    'editorGutter.deletedBackground': '#ff5555',
  }
};

export default draculaTheme;
