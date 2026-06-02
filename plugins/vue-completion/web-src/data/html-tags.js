// KIND values matching Monaco's CompletionItemKind
var KIND = {
  Class: 6,
  Keyword: 13,
  Snippet: 14
};

var HTML_TAGS = [
  // Document structure
  { label: 'html', detail: '<html>', documentation: 'Root element of an HTML document' },
  { label: 'head', detail: '<head>', documentation: 'Container for metadata' },
  { label: 'body', detail: '<body>', documentation: 'Document body' },
  { label: 'title', detail: '<title>', documentation: 'Document title' },

  // Content sectioning
  { label: 'header', detail: '<header>', documentation: 'Introductory content or navigational links' },
  { label: 'footer', detail: '<footer>', documentation: 'Footer for its nearest sectioning content' },
  { label: 'main', detail: '<main>', documentation: 'Dominant content of the document' },
  { label: 'nav', detail: '<nav>', documentation: 'Navigation links' },
  { label: 'section', detail: '<section>', documentation: 'Standalone section' },
  { label: 'article', detail: '<article>', documentation: 'Self-contained composition' },
  { label: 'aside', detail: '<aside>', documentation: 'Tangentially related content' },
  { label: 'h1', detail: '<h1>', documentation: 'Heading level 1' },
  { label: 'h2', detail: '<h2>', documentation: 'Heading level 2' },
  { label: 'h3', detail: '<h3>', documentation: 'Heading level 3' },
  { label: 'h4', detail: '<h4>', documentation: 'Heading level 4' },
  { label: 'h5', detail: '<h5>', documentation: 'Heading level 5' },
  { label: 'h6', detail: '<h6>', documentation: 'Heading level 6' },
  { label: 'hgroup', detail: '<hgroup>', documentation: 'Heading group' },

  // Text content
  { label: 'div', detail: '<div>', documentation: 'Generic container' },
  { label: 'p', detail: '<p>', documentation: 'Paragraph' },
  { label: 'span', detail: '<span>', documentation: 'Generic inline container' },
  { label: 'a', detail: '<a>', documentation: 'Hyperlink' },
  { label: 'br', detail: '<br>', documentation: 'Line break (void element)' },
  { label: 'hr', detail: '<hr>', documentation: 'Thematic break (void element)' },
  { label: 'pre', detail: '<pre>', documentation: 'Preformatted text' },
  { label: 'code', detail: '<code>', documentation: 'Inline code' },
  { label: 'blockquote', detail: '<blockquote>', documentation: 'Block quotation' },
  { label: 'em', detail: '<em>', documentation: 'Stress emphasis' },
  { label: 'strong', detail: '<strong>', documentation: 'Strong importance' },
  { label: 'small', detail: '<small>', documentation: 'Side comment / small print' },
  { label: 's', detail: '<s>', documentation: 'Strikethrough (no longer relevant)' },
  { label: 'cite', detail: '<cite>', documentation: 'Citation' },
  { label: 'q', detail: '<q>', documentation: 'Inline quotation' },
  { label: 'abbr', detail: '<abbr>', documentation: 'Abbreviation' },
  { label: 'sub', detail: '<sub>', documentation: 'Subscript' },
  { label: 'sup', detail: '<sup>', documentation: 'Superscript' },
  { label: 'time', detail: '<time>', documentation: 'Date/time' },
  { label: 'mark', detail: '<mark>', documentation: 'Highlighted text' },
  { label: 'b', detail: '<b>', documentation: 'Bring attention to' },
  { label: 'i', detail: '<i>', documentation: 'Idiomatic text' },
  { label: 'u', detail: '<u>', documentation: 'Unarticulated annotation' },
  { label: 'del', detail: '<del>', documentation: 'Deleted text' },
  { label: 'ins', detail: '<ins>', documentation: 'Inserted text' },

  // Lists
  { label: 'ul', detail: '<ul>', documentation: 'Unordered list' },
  { label: 'ol', detail: '<ol>', documentation: 'Ordered list' },
  { label: 'li', detail: '<li>', documentation: 'List item' },
  { label: 'dl', detail: '<dl>', documentation: 'Description list' },
  { label: 'dt', detail: '<dt>', documentation: 'Description term' },
  { label: 'dd', detail: '<dd>', documentation: 'Description details' },

  // Tables
  { label: 'table', detail: '<table>', documentation: 'Table' },
  { label: 'thead', detail: '<thead>', documentation: 'Table header group' },
  { label: 'tbody', detail: '<tbody>', documentation: 'Table body group' },
  { label: 'tfoot', detail: '<tfoot>', documentation: 'Table footer group' },
  { label: 'tr', detail: '<tr>', documentation: 'Table row' },
  { label: 'th', detail: '<th>', documentation: 'Table header cell' },
  { label: 'td', detail: '<td>', documentation: 'Table data cell' },
  { label: 'caption', detail: '<caption>', documentation: 'Table caption' },
  { label: 'colgroup', detail: '<colgroup>', documentation: 'Table column group' },
  { label: 'col', detail: '<col>', documentation: 'Table column (void element)' },

  // Forms
  { label: 'form', detail: '<form>', documentation: 'Form' },
  { label: 'input', detail: '<input>', documentation: 'Input control (void element)' },
  { label: 'button', detail: '<button>', documentation: 'Button' },
  { label: 'select', detail: '<select>', documentation: 'Dropdown select' },
  { label: 'option', detail: '<option>', documentation: 'Option in a select' },
  { label: 'optgroup', detail: '<optgroup>', documentation: 'Group of options' },
  { label: 'textarea', detail: '<textarea>', documentation: 'Multiline text input' },
  { label: 'label', detail: '<label>', documentation: 'Label for a form control' },
  { label: 'fieldset', detail: '<fieldset>', documentation: 'Group of form controls' },
  { label: 'legend', detail: '<legend>', documentation: 'Caption for a fieldset' },
  { label: 'datalist', detail: '<datalist>', documentation: 'Predefined options for input' },
  { label: 'output', detail: '<output>', documentation: 'Calculation output' },
  { label: 'progress', detail: '<progress>', documentation: 'Progress indicator' },
  { label: 'meter', detail: '<meter>', documentation: 'Scalar measurement' },

  // Embedded content
  { label: 'img', detail: '<img>', documentation: 'Image (void element)' },
  { label: 'picture', detail: '<picture>', documentation: 'Responsive image container' },
  { label: 'source', detail: '<source>', documentation: 'Media source (void element)' },
  { label: 'video', detail: '<video>', documentation: 'Video player' },
  { label: 'audio', detail: '<audio>', documentation: 'Audio player' },
  { label: 'track', detail: '<track>', documentation: 'Timed text track (void element)' },
  { label: 'iframe', detail: '<iframe>', documentation: 'Nested browsing context' },
  { label: 'embed', detail: '<embed>', documentation: 'External content embed (void element)' },
  { label: 'object', detail: '<object>', documentation: 'External resource' },
  { label: 'canvas', detail: '<canvas>', documentation: 'Drawing surface' },
  { label: 'svg', detail: '<svg>', documentation: 'Scalable vector graphics' },
  { label: 'figure', detail: '<figure>', documentation: 'Self-contained content (illustration, diagram)' },
  { label: 'figcaption', detail: '<figcaption>', documentation: 'Caption for a figure' },

  // Interactive
  { label: 'details', detail: '<details>', documentation: 'Disclosure widget' },
  { label: 'summary', detail: '<summary>', documentation: 'Summary for details element' },
  { label: 'dialog', detail: '<dialog>', documentation: 'Dialog box' },

  // Scripting
  { label: 'script', detail: '<script>', documentation: 'Embedded script' },
  { label: 'noscript', detail: '<noscript>', documentation: 'Fallback when scripting is disabled' },

  // Misc
  { label: 'style', detail: '<style>', documentation: 'Embedded stylesheet' },
  { label: 'link', detail: '<link>', documentation: 'External resource link (void element)' },
  { label: 'meta', detail: '<meta>', documentation: 'Metadata (void element)' },
  { label: 'base', detail: '<base>', documentation: 'Base URL (void element)' },
  { label: 'address', detail: '<address>', documentation: 'Contact information' },
  { label: 'bdi', detail: '<bdi>', documentation: 'Bidirectional isolation' },
  { label: 'bdo', detail: '<bdo>', documentation: 'Bidirectional override' },
  { label: 'wbr', detail: '<wbr>', documentation: 'Line break opportunity (void element)' },
  { label: 'data', detail: '<data>', documentation: 'Machine-readable content' },
  { label: 'ruby', detail: '<ruby>', documentation: 'Ruby annotation' },
  { label: 'rt', detail: '<rt>', documentation: 'Ruby text' },
  { label: 'rp', detail: '<rp>', documentation: 'Ruby parenthesis fallback' },
  { label: 'kbd', detail: '<kbd>', documentation: 'Keyboard input' },
  { label: 'samp', detail: '<samp>', documentation: 'Sample output' },
  { label: 'var', detail: '<var>', documentation: 'Variable' }
];

// Convert to completion items with kind
function getHtmlTagCompletions(prefix) {
  return HTML_TAGS.filter(function(t) {
    return !prefix || t.label.indexOf(prefix) === 0;
  }).map(function(t) {
    return {
      label: t.label,
      kind: KIND.Keyword,
      detail: t.detail,
      documentation: t.documentation,
      sortText: '1_' + t.label
    };
  });
}

export { HTML_TAGS, getHtmlTagCompletions, KIND };
