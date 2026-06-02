(function() {
  "use strict";
  var SFC_REGION = {
    TEMPLATE: "template",
    SCRIPT: "script",
    STYLE: "style",
    UNKNOWN: "unknown"
  };
  var TEMPLATE_SUB_CONTEXT = {
    TAG_NAME: "tag-name",
    ATTRIBUTE_NAME: "attr-name",
    ATTRIBUTE_VALUE: "attr-value",
    EVENT_NAME: "event-name",
    PROP_NAME: "prop-name",
    DIRECTIVE_NAME: "directive-name",
    MODIFIER: "modifier",
    SLOT_NAME: "slot-name",
    TEXT_CONTENT: "text-content"
  };
  function findLastCharBefore(text, offset, char) {
    for (var i = offset - 1; i >= 0; i--) {
      if (text[i] === char)
        return i;
    }
    return -1;
  }
  function findLastBlockTag(text, offset) {
    var searchText = text.substring(0, offset);
    var blockRegex = /<\s*(template|script|style)\b[^>]*?>/gi;
    var lastMatch = null;
    var match;
    while ((match = blockRegex.exec(searchText)) !== null) {
      var tagName = match[1].toLowerCase();
      var result = {
        tagName,
        start: match.index,
        end: match.index + match[0].length,
        isSetup: /setup\b/i.test(match[0]),
        lang: "js"
      };
      if (tagName === "script" && /lang\s*=\s*["']ts["']/i.test(match[0])) {
        result.lang = "ts";
      } else if (tagName === "script" && /lang\s*=\s*["']tsx["']/i.test(match[0])) {
        result.lang = "tsx";
      } else if (tagName === "style" && /lang\s*=\s*["'](scss|sass|less)["']/i.test(match[0])) {
        result.lang = match[0].match(/lang\s*=\s*["'](scss|sass|less)["']/i)[1];
      }
      if (tagName === "style") {
        result.scoped = /scoped\b/i.test(match[0]);
      }
      lastMatch = result;
    }
    return lastMatch;
  }
  function findMatchingCloseTag(text, openTagEnd, tagName) {
    var closeRegex = new RegExp("</\\s*" + tagName + "\\s*>", "gi");
    closeRegex.lastIndex = openTagEnd;
    var match = closeRegex.exec(text);
    if (match) {
      return { start: match.index, end: match.index + match[0].length };
    }
    return null;
  }
  function isInsideOpenTag(text, offset) {
    var i = offset - 1;
    while (i >= 0) {
      if (text[i] === ">")
        return false;
      if (text[i] === "<")
        return true;
      i--;
    }
    return false;
  }
  function getQuoteContext(text, offset) {
    var searchText = text.substring(0, offset);
    findLastCharBefore(text, offset, '"');
    findLastCharBefore(text, offset, "'");
    (searchText.match(/"/g) || []).length;
    (searchText.match(/'/g) || []).length;
    var lastLt = findLastCharBefore(text, offset, "<");
    var lastGt = findLastCharBefore(text, offset, ">");
    if (lastLt === -1 || lastGt > lastLt) {
      return null;
    }
    var tagText = searchText.substring(lastLt);
    var dqInTag = (tagText.match(/"/g) || []).length;
    var sqInTag = (tagText.match(/'/g) || []).length;
    if (dqInTag % 2 === 1)
      return '"';
    if (sqInTag % 2 === 1)
      return "'";
    return null;
  }
  function detectSFCContext(text, offset) {
    var searchEnd = offset;
    while (true) {
      var blockTag = findLastBlockTag(text, searchEnd);
      if (!blockTag) {
        return {
          type: SFC_REGION.TEMPLATE,
          subContext: detectTemplateSubContext(text, offset)
        };
      }
      var closeTag = findMatchingCloseTag(text, blockTag.end, blockTag.tagName);
      if (closeTag && offset >= closeTag.end) {
        searchEnd = blockTag.start;
        continue;
      }
      if (blockTag.tagName === "template") {
        return {
          type: SFC_REGION.TEMPLATE,
          subContext: detectTemplateSubContext(text, offset),
          openTagStart: blockTag.start,
          openTagEnd: blockTag.end
        };
      }
      if (blockTag.tagName === "script") {
        return {
          type: SFC_REGION.SCRIPT,
          lang: blockTag.lang,
          isSetup: blockTag.isSetup,
          openTagStart: blockTag.start,
          openTagEnd: blockTag.end
        };
      }
      if (blockTag.tagName === "style") {
        return {
          type: SFC_REGION.STYLE,
          lang: blockTag.lang,
          scoped: blockTag.scoped,
          openTagStart: blockTag.start,
          openTagEnd: blockTag.end
        };
      }
      return { type: SFC_REGION.UNKNOWN };
    }
  }
  function detectTemplateSubContext(text, offset) {
    if (!isInsideOpenTag(text, offset)) {
      return TEMPLATE_SUB_CONTEXT.TEXT_CONTENT;
    }
    var lastLt = findLastCharBefore(text, offset, "<");
    var tagContent = text.substring(lastLt + 1, offset);
    var trimmed = tagContent.replace(/^\s+/, "");
    tagContent.length - trimmed.length;
    var quoteType = getQuoteContext(text, offset);
    if (quoteType) {
      return TEMPLATE_SUB_CONTEXT.ATTRIBUTE_VALUE;
    }
    if (/\s#\w*$/.test(tagContent)) {
      return TEMPLATE_SUB_CONTEXT.SLOT_NAME;
    }
    if (/(?:^|\s)@[\w.-]*$/.test(tagContent)) {
      return TEMPLATE_SUB_CONTEXT.EVENT_NAME;
    }
    if (/\s:[\w.-]*$/.test(tagContent)) {
      var colonIdx = tagContent.lastIndexOf(" :");
      if (colonIdx > -1) {
        var preColon = tagContent.substring(0, colonIdx);
        if (!/\bv-bind$/.test(preColon)) {
          return TEMPLATE_SUB_CONTEXT.PROP_NAME;
        }
      }
    }
    if (/(?:v-on:|@)[\w-]+\.(\w*)$/.test(tagContent) || /(?:v-bind:|:)[\w-]+\.(\w*)$/.test(tagContent) || /v-model(?:$|:[\w-]*)?\.(\w*)$/.test(tagContent)) {
      return TEMPLATE_SUB_CONTEXT.MODIFIER;
    }
    if (/(?:^|\s)v-[\w:.-]*$/.test(tagContent)) {
      return TEMPLATE_SUB_CONTEXT.DIRECTIVE_NAME;
    }
    if (tagContent.trim().indexOf(" ") === -1 && tagContent.trim().indexOf("/") <= 0) {
      return TEMPLATE_SUB_CONTEXT.TAG_NAME;
    }
    if (/^\/\w*$/.test(trimmed)) {
      return TEMPLATE_SUB_CONTEXT.TAG_NAME;
    }
    if (trimmed === "@" || /^@\w*$/.test(trimmed)) {
      return TEMPLATE_SUB_CONTEXT.EVENT_NAME;
    }
    if (trimmed === ":" || /^:\w*$/.test(trimmed)) {
      return TEMPLATE_SUB_CONTEXT.PROP_NAME;
    }
    if (trimmed === "#" || /^#\w*$/.test(trimmed)) {
      return TEMPLATE_SUB_CONTEXT.SLOT_NAME;
    }
    return TEMPLATE_SUB_CONTEXT.ATTRIBUTE_NAME;
  }
  var KIND = {
    Class: 6,
    Keyword: 13,
    Snippet: 14
  };
  var HTML_TAGS = [
    // Document structure
    { label: "html", detail: "<html>", documentation: "Root element of an HTML document" },
    { label: "head", detail: "<head>", documentation: "Container for metadata" },
    { label: "body", detail: "<body>", documentation: "Document body" },
    { label: "title", detail: "<title>", documentation: "Document title" },
    // Content sectioning
    { label: "header", detail: "<header>", documentation: "Introductory content or navigational links" },
    { label: "footer", detail: "<footer>", documentation: "Footer for its nearest sectioning content" },
    { label: "main", detail: "<main>", documentation: "Dominant content of the document" },
    { label: "nav", detail: "<nav>", documentation: "Navigation links" },
    { label: "section", detail: "<section>", documentation: "Standalone section" },
    { label: "article", detail: "<article>", documentation: "Self-contained composition" },
    { label: "aside", detail: "<aside>", documentation: "Tangentially related content" },
    { label: "h1", detail: "<h1>", documentation: "Heading level 1" },
    { label: "h2", detail: "<h2>", documentation: "Heading level 2" },
    { label: "h3", detail: "<h3>", documentation: "Heading level 3" },
    { label: "h4", detail: "<h4>", documentation: "Heading level 4" },
    { label: "h5", detail: "<h5>", documentation: "Heading level 5" },
    { label: "h6", detail: "<h6>", documentation: "Heading level 6" },
    { label: "hgroup", detail: "<hgroup>", documentation: "Heading group" },
    // Text content
    { label: "div", detail: "<div>", documentation: "Generic container" },
    { label: "p", detail: "<p>", documentation: "Paragraph" },
    { label: "span", detail: "<span>", documentation: "Generic inline container" },
    { label: "a", detail: "<a>", documentation: "Hyperlink" },
    { label: "br", detail: "<br>", documentation: "Line break (void element)" },
    { label: "hr", detail: "<hr>", documentation: "Thematic break (void element)" },
    { label: "pre", detail: "<pre>", documentation: "Preformatted text" },
    { label: "code", detail: "<code>", documentation: "Inline code" },
    { label: "blockquote", detail: "<blockquote>", documentation: "Block quotation" },
    { label: "em", detail: "<em>", documentation: "Stress emphasis" },
    { label: "strong", detail: "<strong>", documentation: "Strong importance" },
    { label: "small", detail: "<small>", documentation: "Side comment / small print" },
    { label: "s", detail: "<s>", documentation: "Strikethrough (no longer relevant)" },
    { label: "cite", detail: "<cite>", documentation: "Citation" },
    { label: "q", detail: "<q>", documentation: "Inline quotation" },
    { label: "abbr", detail: "<abbr>", documentation: "Abbreviation" },
    { label: "sub", detail: "<sub>", documentation: "Subscript" },
    { label: "sup", detail: "<sup>", documentation: "Superscript" },
    { label: "time", detail: "<time>", documentation: "Date/time" },
    { label: "mark", detail: "<mark>", documentation: "Highlighted text" },
    { label: "b", detail: "<b>", documentation: "Bring attention to" },
    { label: "i", detail: "<i>", documentation: "Idiomatic text" },
    { label: "u", detail: "<u>", documentation: "Unarticulated annotation" },
    { label: "del", detail: "<del>", documentation: "Deleted text" },
    { label: "ins", detail: "<ins>", documentation: "Inserted text" },
    // Lists
    { label: "ul", detail: "<ul>", documentation: "Unordered list" },
    { label: "ol", detail: "<ol>", documentation: "Ordered list" },
    { label: "li", detail: "<li>", documentation: "List item" },
    { label: "dl", detail: "<dl>", documentation: "Description list" },
    { label: "dt", detail: "<dt>", documentation: "Description term" },
    { label: "dd", detail: "<dd>", documentation: "Description details" },
    // Tables
    { label: "table", detail: "<table>", documentation: "Table" },
    { label: "thead", detail: "<thead>", documentation: "Table header group" },
    { label: "tbody", detail: "<tbody>", documentation: "Table body group" },
    { label: "tfoot", detail: "<tfoot>", documentation: "Table footer group" },
    { label: "tr", detail: "<tr>", documentation: "Table row" },
    { label: "th", detail: "<th>", documentation: "Table header cell" },
    { label: "td", detail: "<td>", documentation: "Table data cell" },
    { label: "caption", detail: "<caption>", documentation: "Table caption" },
    { label: "colgroup", detail: "<colgroup>", documentation: "Table column group" },
    { label: "col", detail: "<col>", documentation: "Table column (void element)" },
    // Forms
    { label: "form", detail: "<form>", documentation: "Form" },
    { label: "input", detail: "<input>", documentation: "Input control (void element)" },
    { label: "button", detail: "<button>", documentation: "Button" },
    { label: "select", detail: "<select>", documentation: "Dropdown select" },
    { label: "option", detail: "<option>", documentation: "Option in a select" },
    { label: "optgroup", detail: "<optgroup>", documentation: "Group of options" },
    { label: "textarea", detail: "<textarea>", documentation: "Multiline text input" },
    { label: "label", detail: "<label>", documentation: "Label for a form control" },
    { label: "fieldset", detail: "<fieldset>", documentation: "Group of form controls" },
    { label: "legend", detail: "<legend>", documentation: "Caption for a fieldset" },
    { label: "datalist", detail: "<datalist>", documentation: "Predefined options for input" },
    { label: "output", detail: "<output>", documentation: "Calculation output" },
    { label: "progress", detail: "<progress>", documentation: "Progress indicator" },
    { label: "meter", detail: "<meter>", documentation: "Scalar measurement" },
    // Embedded content
    { label: "img", detail: "<img>", documentation: "Image (void element)" },
    { label: "picture", detail: "<picture>", documentation: "Responsive image container" },
    { label: "source", detail: "<source>", documentation: "Media source (void element)" },
    { label: "video", detail: "<video>", documentation: "Video player" },
    { label: "audio", detail: "<audio>", documentation: "Audio player" },
    { label: "track", detail: "<track>", documentation: "Timed text track (void element)" },
    { label: "iframe", detail: "<iframe>", documentation: "Nested browsing context" },
    { label: "embed", detail: "<embed>", documentation: "External content embed (void element)" },
    { label: "object", detail: "<object>", documentation: "External resource" },
    { label: "canvas", detail: "<canvas>", documentation: "Drawing surface" },
    { label: "svg", detail: "<svg>", documentation: "Scalable vector graphics" },
    { label: "figure", detail: "<figure>", documentation: "Self-contained content (illustration, diagram)" },
    { label: "figcaption", detail: "<figcaption>", documentation: "Caption for a figure" },
    // Interactive
    { label: "details", detail: "<details>", documentation: "Disclosure widget" },
    { label: "summary", detail: "<summary>", documentation: "Summary for details element" },
    { label: "dialog", detail: "<dialog>", documentation: "Dialog box" },
    // Scripting
    { label: "script", detail: "<script>", documentation: "Embedded script" },
    { label: "noscript", detail: "<noscript>", documentation: "Fallback when scripting is disabled" },
    // Misc
    { label: "style", detail: "<style>", documentation: "Embedded stylesheet" },
    { label: "link", detail: "<link>", documentation: "External resource link (void element)" },
    { label: "meta", detail: "<meta>", documentation: "Metadata (void element)" },
    { label: "base", detail: "<base>", documentation: "Base URL (void element)" },
    { label: "address", detail: "<address>", documentation: "Contact information" },
    { label: "bdi", detail: "<bdi>", documentation: "Bidirectional isolation" },
    { label: "bdo", detail: "<bdo>", documentation: "Bidirectional override" },
    { label: "wbr", detail: "<wbr>", documentation: "Line break opportunity (void element)" },
    { label: "data", detail: "<data>", documentation: "Machine-readable content" },
    { label: "ruby", detail: "<ruby>", documentation: "Ruby annotation" },
    { label: "rt", detail: "<rt>", documentation: "Ruby text" },
    { label: "rp", detail: "<rp>", documentation: "Ruby parenthesis fallback" },
    { label: "kbd", detail: "<kbd>", documentation: "Keyboard input" },
    { label: "samp", detail: "<samp>", documentation: "Sample output" },
    { label: "var", detail: "<var>", documentation: "Variable" }
  ];
  function getHtmlTagCompletions(prefix) {
    return HTML_TAGS.filter(function(t) {
      return !prefix || t.label.indexOf(prefix) === 0;
    }).map(function(t) {
      return {
        label: t.label,
        kind: KIND.Keyword,
        detail: t.detail,
        documentation: t.documentation,
        sortText: "1_" + t.label
      };
    });
  }
  var VUE_DIRECTIVES = [
    {
      label: "v-if",
      detail: "Conditional rendering",
      insertText: 'v-if="${1:condition}"',
      insertTextRules: 4,
      documentation: "Conditionally render the element based on the truthiness of the expression value."
    },
    {
      label: "v-else-if",
      detail: "Chain conditional",
      insertText: 'v-else-if="${1:condition}"',
      insertTextRules: 4,
      documentation: "Must appear after an element with v-if or v-else-if. Chain multiple conditional blocks."
    },
    {
      label: "v-else",
      detail: "Fallback conditional",
      insertText: "v-else",
      documentation: "Must appear after an element with v-if or v-else-if. Renders when preceding conditions are false."
    },
    {
      label: "v-for",
      detail: "List rendering",
      insertText: 'v-for="(${1:item}, ${2:index}) in ${3:items}" :key="${2:index}"',
      insertTextRules: 4,
      documentation: "Render the element or template block once for each item in the source data."
    },
    {
      label: "v-show",
      detail: "Toggle visibility",
      insertText: 'v-show="${1:expression}"',
      insertTextRules: 4,
      documentation: "Toggle the element's display CSS property based on the expression. The element is always rendered and stays in the DOM."
    },
    {
      label: "v-model",
      detail: "Two-way binding",
      insertText: 'v-model="${1:binding}"',
      insertTextRules: 4,
      documentation: "Create a two-way binding on a form input element or a component. Automatically picks the correct property and event based on input type."
    },
    {
      label: "v-model:arg",
      detail: "v-model with argument",
      insertText: 'v-model:${1:name}="${2:binding}"',
      insertTextRules: 4,
      documentation: "v-model with a named argument. Allows binding multiple v-models on a single component."
    },
    {
      label: "v-on",
      detail: "Event binding (or @)",
      insertText: 'v-on:${1:event}="${2:handler}"',
      insertTextRules: 4,
      documentation: 'Attach an event listener to the element. Shorthand: @. Example: v-on:click="handler" or @click="handler".'
    },
    {
      label: "v-bind",
      detail: "Attribute binding (or :)",
      insertText: 'v-bind:${1:attr}="${2:expression}"',
      insertTextRules: 4,
      documentation: 'Dynamically bind one or more attributes, or a component prop, to an expression. Shorthand: :. Example: v-bind:src="url" or :src="url".'
    },
    {
      label: "v-slot",
      detail: "Named slot (or #)",
      insertText: 'v-slot:${1:name}="${2:slotProps}"',
      insertTextRules: 4,
      documentation: "Denote named slots or scoped slots that expect to receive props. Shorthand: #. Example: v-slot:header or #header."
    },
    {
      label: "v-text",
      detail: "Update textContent",
      insertText: 'v-text="${1:expression}"',
      insertTextRules: 4,
      documentation: "Update the element's textContent. If you need to update part of textContent, use mustache interpolations {{ }} instead."
    },
    {
      label: "v-html",
      detail: "Update innerHTML",
      insertText: 'v-html="${1:expression}"',
      insertTextRules: 4,
      documentation: "Update the element's innerHTML. Content is inserted as plain HTML — data bindings are ignored. Be careful of XSS."
    },
    {
      label: "v-pre",
      detail: "Skip compilation",
      insertText: "v-pre",
      documentation: "Skip compilation for this element and all its children. The raw mustache tags will be displayed."
    },
    {
      label: "v-once",
      detail: "Render once",
      insertText: "v-once",
      documentation: "Render the element and component only once, and skip future updates. Useful for optimizing update performance."
    },
    {
      label: "v-memo",
      detail: "Memoize sub-tree (Vue 3.2+)",
      insertText: 'v-memo="[${1:dependencies}]"',
      insertTextRules: 4,
      documentation: "Memoize a sub-tree of the template. If the dependency array values remain the same, re-render is skipped."
    },
    {
      label: "v-cloak",
      detail: "Hide until ready",
      insertText: "v-cloak",
      documentation: "Remains on the element until the associated component instance finishes compilation. Combined with CSS [v-cloak] { display: none }."
    },
    // Vue 2 specific directives
    {
      label: "v-bind.sync",
      detail: "Two-way prop binding (Vue 2)",
      insertText: ':${1:prop}.sync="${2:binding}"',
      insertTextRules: 4,
      documentation: "Two-way binding on a prop. Equivalent to v-bind:prop + v-on:update:prop. (Vue 2 only — replaced by v-model:propName in Vue 3)"
    },
    {
      label: "v-on.native",
      detail: "Native DOM event on component (Vue 2)",
      insertText: '@${1:event}.native="${2:handler}"',
      insertTextRules: 4,
      documentation: "Listen for a native DOM event on the root element of the component instead of a custom component event. (Vue 2 only — removed in Vue 3)"
    },
    // Special attributes
    {
      label: "key",
      detail: "Special attribute",
      insertText: ':key="${1:id}"',
      insertTextRules: 4,
      documentation: "Used by Vue's virtual DOM algorithm to identify VNodes. Primarily used with v-for for efficient list rendering."
    },
    {
      label: "ref",
      detail: "Special attribute",
      insertText: 'ref="${1:name}"',
      insertTextRules: 4,
      documentation: "Register a reference to an element or a child component. Access via this.$refs or useTemplateRef()."
    },
    {
      label: "is",
      detail: "Special attribute",
      insertText: ':is="${1:component}"',
      insertTextRules: 4,
      documentation: "Used on the <component> element for dynamic components, or on native elements to treat them as Vue components."
    },
    // Vue 2 specific special attributes
    {
      label: "slot",
      detail: "Slot attribute (Vue 2)",
      insertText: 'slot="${1:name}"',
      insertTextRules: 4,
      documentation: "Used on a child element to specify which named slot its content belongs to. (Vue 2 only — replaced by v-slot in Vue 2.6+/3.x)"
    },
    {
      label: "slot-scope",
      detail: "Scoped slot attribute (Vue 2)",
      insertText: 'slot-scope="${1:props}"',
      insertTextRules: 4,
      documentation: "Used on a <template> or element to declare the props received from a scoped slot. (Vue 2.5+ only — replaced by v-slot in Vue 2.6+/3.x)"
    },
    {
      label: "scope",
      detail: "Scoped slot attribute (Vue 2, deprecated)",
      insertText: 'scope="${1:props}"',
      insertTextRules: 4,
      documentation: "Deprecated alias for slot-scope. Use slot-scope instead. (Vue 2.0–2.4 only — removed in Vue 2.5+)"
    },
    // Common shorthand forms
    {
      label: "@",
      detail: "v-on shorthand",
      insertText: '@${1:event}="${2:handler}"',
      insertTextRules: 4,
      documentation: "Shorthand for v-on. Attach an event listener."
    },
    {
      label: ":",
      detail: "v-bind shorthand",
      insertText: ':${1:attr}="${2:expression}"',
      insertTextRules: 4,
      documentation: "Shorthand for v-bind. Dynamically bind an attribute or prop."
    },
    {
      label: "#",
      detail: "v-slot shorthand",
      insertText: '#${1:name}="${2:slotProps}"',
      insertTextRules: 4,
      documentation: "Shorthand for v-slot. Denote a named slot."
    }
  ];
  function getVueDirectiveCompletions(prefix) {
    return VUE_DIRECTIVES.filter(function(d) {
      return !prefix || d.label.indexOf(prefix) === 0;
    }).map(function(d) {
      return {
        label: d.label,
        kind: 13,
        // Keyword
        detail: d.detail,
        insertText: d.insertText,
        insertTextRules: d.insertTextRules || 0,
        documentation: d.documentation,
        sortText: "0_" + d.label
      };
    });
  }
  var VUE_COMPONENTS = [
    // PascalCase (Vue 3 style, also valid in Vue 2)
    {
      label: "Transition",
      detail: "Animation wrapper",
      documentation: "Animate elements entering and leaving the DOM. Use with CSS transitions or animations. Props: name, appear, mode, etc."
    },
    {
      label: "TransitionGroup",
      detail: "List animation wrapper",
      documentation: "Animate groups of elements as they are added, removed, and reordered. Renders a real element (default: span). Props: tag, name, appear, moveClass, etc."
    },
    {
      label: "KeepAlive",
      detail: "Component cache",
      documentation: "Cache inactive component instances to preserve state and avoid re-rendering. Props: include, exclude, max."
    },
    {
      label: "Teleport",
      detail: "Portal to DOM target (Vue 3)",
      documentation: "Teleport a component's DOM content to another location in the DOM tree. Props: to (CSS selector or element), disabled. (Vue 3 only)"
    },
    {
      label: "Suspense",
      detail: "Async dependency coordinator (Vue 3)",
      documentation: "Coordinate async dependencies in the component tree. Shows fallback content while waiting. Slots: default, fallback. (Vue 3 only)"
    },
    {
      label: "component",
      detail: "Dynamic component",
      documentation: "A meta-component for rendering dynamic components. Use the :is prop to determine which component to render."
    },
    {
      label: "slot",
      detail: "Content outlet",
      documentation: "Denotes a content distribution outlet in component templates. Use the name attribute for named slots."
    },
    {
      label: "template",
      detail: "Logical container",
      documentation: "A non-rendered logical container. Used with v-if, v-for, or v-slot to group elements without adding extra DOM nodes."
    },
    // kebab-case (Vue 2 style, also valid in Vue 3)
    {
      label: "transition",
      detail: "Animation wrapper (kebab-case)",
      documentation: "Animate elements entering and leaving the DOM. Vue 2 kebab-case name for <Transition>."
    },
    {
      label: "transition-group",
      detail: "List animation wrapper (kebab-case)",
      documentation: "Animate groups of elements. Vue 2 kebab-case name for <TransitionGroup>."
    },
    {
      label: "keep-alive",
      detail: "Component cache (kebab-case)",
      documentation: "Cache inactive component instances. Vue 2 kebab-case name for <KeepAlive>."
    }
  ];
  function getVueComponentCompletions(prefix) {
    return VUE_COMPONENTS.filter(function(c) {
      return !prefix || c.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
    }).map(function(c) {
      return {
        label: c.label,
        kind: 6,
        // Class
        detail: c.detail,
        documentation: c.documentation,
        sortText: "0_" + c.label
      };
    });
  }
  var EVENT_NAMES = [
    // Mouse events
    { label: "click", detail: "Mouse click" },
    { label: "dblclick", detail: "Double-click" },
    { label: "mousedown", detail: "Mouse button pressed" },
    { label: "mouseup", detail: "Mouse button released" },
    { label: "mouseenter", detail: "Mouse enters element" },
    { label: "mouseleave", detail: "Mouse leaves element" },
    { label: "mousemove", detail: "Mouse moves over element" },
    { label: "mouseover", detail: "Mouse over element (bubbles)" },
    { label: "mouseout", detail: "Mouse out of element (bubbles)" },
    { label: "contextmenu", detail: "Right-click context menu" },
    { label: "auxclick", detail: "Non-primary button click" },
    // Keyboard events
    { label: "keydown", detail: "Key pressed down" },
    { label: "keyup", detail: "Key released" },
    { label: "keypress", detail: "Key pressed (deprecated)" },
    // Form events
    { label: "submit", detail: "Form submitted" },
    { label: "reset", detail: "Form reset" },
    { label: "change", detail: "Value changed" },
    { label: "input", detail: "Input value changed" },
    { label: "focus", detail: "Element focused" },
    { label: "blur", detail: "Element lost focus" },
    { label: "focusin", detail: "Focus in (bubbles)" },
    { label: "focusout", detail: "Focus out (bubbles)" },
    { label: "select", detail: "Text selected" },
    { label: "invalid", detail: "Form validation failed" },
    // Clipboard events
    { label: "copy", detail: "Content copied" },
    { label: "cut", detail: "Content cut" },
    { label: "paste", detail: "Content pasted" },
    // Drag & drop events
    { label: "drag", detail: "Element being dragged" },
    { label: "dragstart", detail: "Drag started" },
    { label: "dragend", detail: "Drag ended" },
    { label: "dragover", detail: "Dragged over valid drop target" },
    { label: "dragenter", detail: "Dragged element enters target" },
    { label: "dragleave", detail: "Dragged element leaves target" },
    { label: "drop", detail: "Element dropped" },
    // Touch events
    { label: "touchstart", detail: "Touch started" },
    { label: "touchmove", detail: "Touch moved" },
    { label: "touchend", detail: "Touch ended" },
    { label: "touchcancel", detail: "Touch cancelled" },
    // Pointer events
    { label: "pointerdown", detail: "Pointer down" },
    { label: "pointermove", detail: "Pointer moved" },
    { label: "pointerup", detail: "Pointer up" },
    { label: "pointercancel", detail: "Pointer cancelled" },
    { label: "pointerenter", detail: "Pointer enters" },
    { label: "pointerleave", detail: "Pointer leaves" },
    // Scroll / resize / wheel
    { label: "scroll", detail: "Element scrolled" },
    { label: "resize", detail: "Element resized" },
    { label: "wheel", detail: "Mouse wheel" },
    // Media events
    { label: "play", detail: "Media started playing" },
    { label: "pause", detail: "Media paused" },
    { label: "ended", detail: "Media ended" },
    { label: "loadeddata", detail: "Media data loaded" },
    { label: "loadedmetadata", detail: "Media metadata loaded" },
    { label: "loadstart", detail: "Media loading started" },
    { label: "canplay", detail: "Media can start playing" },
    { label: "canplaythrough", detail: "Media can play through" },
    { label: "durationchange", detail: "Media duration changed" },
    { label: "timeupdate", detail: "Media time updated" },
    { label: "volumechange", detail: "Volume changed" },
    { label: "ratechange", detail: "Playback rate changed" },
    { label: "seeking", detail: "Seek started" },
    { label: "seeked", detail: "Seek ended" },
    { label: "error", detail: "Error occurred" },
    { label: "abort", detail: "Loading aborted" },
    // Animation / transition events
    { label: "animationstart", detail: "CSS animation started" },
    { label: "animationend", detail: "CSS animation ended" },
    { label: "animationiteration", detail: "CSS animation iteration" },
    { label: "transitionstart", detail: "CSS transition started" },
    { label: "transitionend", detail: "CSS transition ended" },
    // Vue-specific (component emits)
    { label: "update:modelValue", detail: "v-model emit (Vue 3)", documentation: "Emitted by v-model to update parent state. Use with defineEmits." }
  ];
  function getEventNameCompletions(prefix) {
    return EVENT_NAMES.filter(function(e) {
      return !prefix || e.label.indexOf(prefix) === 0;
    }).map(function(e) {
      return {
        label: e.label,
        kind: 22,
        // Event
        detail: e.detail,
        documentation: e.documentation || "DOM event: " + e.detail,
        sortText: "1_" + e.label
      };
    });
  }
  var MODIFIERS = {
    // v-on / @ modifiers
    "v-on": [
      { label: "prevent", detail: "event.preventDefault()", documentation: "Calls event.preventDefault() before invoking the handler." },
      { label: "stop", detail: "event.stopPropagation()", documentation: "Calls event.stopPropagation() to stop event bubbling." },
      { label: "once", detail: "Trigger at most once", documentation: "The event listener is removed after being called once." },
      { label: "capture", detail: "Use capture phase", documentation: "Add the event listener in capture mode (fires before bubbling)." },
      { label: "self", detail: "Only if event.target === element", documentation: "Only trigger the handler if event.target is the element itself." },
      { label: "passive", detail: "No preventDefault()", documentation: "The listener will never call preventDefault(). Improves scroll performance." },
      { label: "left", detail: "Left mouse button only", documentation: "Only trigger for the left mouse button." },
      { label: "right", detail: "Right mouse button only", documentation: "Only trigger for the right mouse button." },
      { label: "middle", detail: "Middle mouse button only", documentation: "Only trigger for the middle mouse button." },
      { label: "native", detail: "Listen for native DOM event", documentation: "Listen for a native DOM event on the root element of the component. (Vue 2 only — removed in Vue 3, native events are listened to automatically)" }
    ],
    // @ shorthand — same modifiers as v-on
    "@": [
      { label: "prevent", detail: "event.preventDefault()", documentation: "Calls event.preventDefault() before invoking the handler." },
      { label: "stop", detail: "event.stopPropagation()", documentation: "Calls event.stopPropagation() to stop event bubbling." },
      { label: "once", detail: "Trigger at most once", documentation: "The event listener is removed after being called once." },
      { label: "capture", detail: "Use capture phase", documentation: "Add the event listener in capture mode." },
      { label: "self", detail: "Only if event.target === element", documentation: "Only trigger the handler if event.target is the element itself." },
      { label: "passive", detail: "No preventDefault()", documentation: "The listener will never call preventDefault()." },
      { label: "left", detail: "Left mouse button only", documentation: "Only trigger for the left mouse button." },
      { label: "right", detail: "Right mouse button only", documentation: "Only trigger for the right mouse button." },
      { label: "middle", detail: "Middle mouse button only", documentation: "Only trigger for the middle mouse button." },
      { label: "native", detail: "Listen for native DOM event", documentation: "Listen for a native DOM event on the root element of the component. (Vue 2 only)" }
    ],
    // v-model modifiers
    "v-model": [
      { label: "lazy", detail: "Sync on change instead of input", documentation: 'Sync after "change" event instead of "input"' },
      { label: "number", detail: "Cast to number", documentation: "Cast the input value to a number." },
      { label: "trim", detail: "Trim whitespace", documentation: "Automatically trim whitespace from the input value." }
    ],
    // v-bind / : modifiers
    "v-bind": [
      { label: "prop", detail: "Bind as DOM property", documentation: "Force the binding to be set as a DOM property instead of an attribute." },
      { label: "attr", detail: "Bind as DOM attribute", documentation: "Force the binding to be set as a DOM attribute instead of a property." },
      { label: "camel", detail: "kebab-case → camelCase", documentation: "Transform the kebab-case attribute name to camelCase when binding." },
      { label: "sync", detail: "Two-way prop binding", documentation: "Create a two-way binding on a prop. Equivalent to v-bind:prop + v-on:update:prop. (Vue 2 only — replaced by v-model:propName in Vue 3)" }
    ],
    // : shorthand — same modifiers as v-bind
    ":": [
      { label: "prop", detail: "Bind as DOM property", documentation: "Force the binding to be set as a DOM property instead of an attribute." },
      { label: "attr", detail: "Bind as DOM attribute", documentation: "Force the binding to be set as a DOM attribute instead of a property." },
      { label: "camel", detail: "kebab-case → camelCase", documentation: "Transform the kebab-case attribute name to camelCase when binding." },
      { label: "sync", detail: "Two-way prop binding", documentation: "Create a two-way binding on a prop. (Vue 2 only — replaced by v-model:propName in Vue 3)" }
    ]
  };
  function getModifierCompletions(directive, prefix) {
    var modifiers = MODIFIERS[directive] || MODIFIERS["@"];
    return modifiers.filter(function(m) {
      return !prefix || m.label.indexOf(prefix) === 0;
    }).map(function(m) {
      return {
        label: m.label,
        kind: 9,
        // Property
        detail: m.detail,
        documentation: m.documentation,
        sortText: "2_" + m.label
      };
    });
  }
  var TEMPLATE_SNIPPETS = [
    {
      label: "v-for-snippet",
      detail: "v-for with :key",
      insertText: 'v-for="(${1:item}, ${2:index}) in ${3:items}" :key="${2:index}"',
      insertTextRules: 4,
      documentation: "Loop through items with index and :key binding."
    },
    {
      label: "v-if-snippet",
      detail: "v-if / v-else block",
      insertText: 'v-if="${1:condition}"',
      insertTextRules: 4,
      documentation: "Conditionally render element."
    },
    {
      label: "v-model-snippet",
      detail: "Two-way binding on input",
      insertText: 'v-model="${1:data}"',
      insertTextRules: 4,
      documentation: "Create a two-way data binding on a form element."
    },
    {
      label: "class-binding",
      detail: "Dynamic class binding",
      insertText: ':class="{ ${1:active}: ${2:isActive} }"',
      insertTextRules: 4,
      documentation: "Dynamically toggle CSS classes using an object syntax."
    },
    {
      label: "style-binding",
      detail: "Dynamic style binding",
      insertText: ':style="{ ${1:color}: ${2:value} }"',
      insertTextRules: 4,
      documentation: "Dynamically apply CSS styles using an object syntax."
    },
    {
      label: "event-handler",
      detail: "@event handler",
      insertText: '@${1:click}="${2:handler}(${3:\\$event})"',
      insertTextRules: 4,
      documentation: "Attach an event listener with handler function and $event argument."
    },
    {
      label: "mustache",
      detail: "{{ }} interpolation",
      insertText: "{{ ${1:expression} }}",
      insertTextRules: 4,
      documentation: "Interpolate a JavaScript expression in the template."
    },
    {
      label: "sfc-template",
      detail: "Vue SFC boilerplate",
      insertText: "<template>\n  <div>\n    ${1}\n  </div>\n</template>\n\n<script${2: setup}>\n${3}\n<\/script>\n\n<style${4: scoped}>\n${5}\n</style>",
      insertTextRules: 4,
      documentation: "Vue single-file component boilerplate with template, script, and style blocks."
    },
    {
      label: "transition-basic",
      detail: "Transition wrapper",
      insertText: '<Transition name="${1:fade}">\n  ${2}\n</Transition>',
      insertTextRules: 4,
      documentation: "Wrap content with Vue Transition component for enter/leave animations."
    },
    {
      label: "component-is",
      detail: "Dynamic component",
      insertText: '<component :is="${1:componentName}"${2: v-bind="${3:props}"} />',
      insertTextRules: 4,
      documentation: "Render a dynamic component using :is binding."
    },
    {
      label: "slot-default",
      detail: "Default slot",
      insertText: '<slot${1: name="${2:default}"}>${3}</slot>',
      insertTextRules: 4,
      documentation: "Slot outlet for content distribution."
    },
    // Vue 2 specific snippets
    {
      label: "sfc-vue2",
      detail: "Vue 2 SFC boilerplate",
      insertText: "<template>\n  <div>\n    ${1}\n  </div>\n</template>\n\n<script>\nexport default {\n  name: '${2:ComponentName}',\n  props: {\n    ${3}\n  },\n  data() {\n    return {\n      ${4}\n    }\n  },\n  methods: {\n    ${5}\n  }\n}\n<\/script>\n\n<style${6: scoped}>\n${7}\n</style>",
      insertTextRules: 4,
      documentation: "Vue 2 single-file component boilerplate with Options API."
    },
    {
      label: "sfc-vue2-setup",
      detail: "Vue 2.7 SFC with Composition API",
      insertText: "<template>\n  <div>\n    ${1}\n  </div>\n</template>\n\n<script setup>\n${2}\n<\/script>\n\n<style${3: scoped}>\n${4}\n</style>",
      insertTextRules: 4,
      documentation: "Vue 2.7+ single-file component with <script setup> (Composition API backported to Vue 2)."
    },
    {
      label: "vue2-data",
      detail: "Vue 2 data() function",
      insertText: "data() {\n  return {\n    ${1}\n  }\n},",
      insertTextRules: 4,
      documentation: "Vue 2 Options API data function returning reactive state."
    },
    {
      label: "vue2-methods",
      detail: "Vue 2 methods block",
      insertText: "methods: {\n  ${1:methodName}() {\n    ${2}\n  }\n},",
      insertTextRules: 4,
      documentation: "Vue 2 Options API methods block."
    },
    {
      label: "vue2-computed",
      detail: "Vue 2 computed properties",
      insertText: "computed: {\n  ${1:name}() {\n    return ${2}\n  }\n},",
      insertTextRules: 4,
      documentation: "Vue 2 Options API computed properties block."
    },
    {
      label: "vue2-watch",
      detail: "Vue 2 watchers",
      insertText: "watch: {\n  ${1:propName}(${2:newVal}, ${3:oldVal}) {\n    ${4}\n  }\n},",
      insertTextRules: 4,
      documentation: "Vue 2 Options API watchers block."
    },
    {
      label: "vue2-props",
      detail: "Vue 2 props definition",
      insertText: "props: {\n  ${1:propName}: {\n    type: ${2:String},\n    required: ${3:true}\n  }\n},",
      insertTextRules: 4,
      documentation: "Vue 2 Options API props definition."
    },
    {
      label: "vue2-mounted",
      detail: "Vue 2 mounted hook",
      insertText: "mounted() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Vue 2 Options API mounted lifecycle hook."
    },
    {
      label: "vue2-created",
      detail: "Vue 2 created hook",
      insertText: "created() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Vue 2 Options API created lifecycle hook."
    },
    {
      label: "slot-scope-vue2",
      detail: "Vue 2 scoped slot (deprecated)",
      insertText: '<template slot-scope="${1:props}">\n  ${2}\n</template>',
      insertTextRules: 4,
      documentation: "Vue 2 scoped slot syntax using slot-scope. (Deprecated in Vue 2.6+ — use v-slot instead.)"
    },
    {
      label: "named-slot-vue2",
      detail: "Vue 2 named slot",
      insertText: '<template slot="${1:name}">\n  ${2}\n</template>',
      insertTextRules: 4,
      documentation: "Vue 2 named slot syntax using slot attribute. (Deprecated in Vue 2.6+ — use v-slot instead.)"
    },
    {
      label: "filter-vue2",
      detail: "Vue 2 filter pipe",
      insertText: "{{ ${1:value} | ${2:filterName} }}",
      insertTextRules: 4,
      documentation: "Vue 2 filter pipe syntax. (Removed in Vue 3 — use computed or methods instead.)"
    }
  ];
  function getTemplateSnippetCompletions(prefix) {
    return TEMPLATE_SNIPPETS.filter(function(s) {
      return !prefix || s.label.indexOf(prefix) === 0;
    }).map(function(s) {
      return {
        label: s.label,
        kind: 14,
        // Snippet
        detail: s.detail,
        insertText: s.insertText,
        insertTextRules: s.insertTextRules,
        documentation: s.documentation,
        sortText: "9_" + s.label
      };
    });
  }
  function getCurrentPrefix(text, offset) {
    var prefix = "";
    var i = offset - 1;
    while (i >= 0) {
      var ch = text[i];
      if (/[\w:.\-@#]/.test(ch)) {
        prefix = ch + prefix;
        i--;
      } else {
        break;
      }
    }
    return prefix;
  }
  function getLastChar(text, offset) {
    if (offset <= 0)
      return "";
    return text[offset - 1] || "";
  }
  function getDirectiveForModifiers(text, offset) {
    var tagContent = "";
    var lastLt = -1;
    for (var i = offset - 1; i >= 0; i--) {
      if (text[i] === ">")
        break;
      if (text[i] === "<") {
        lastLt = i;
        break;
      }
    }
    if (lastLt === -1)
      return "@";
    tagContent = text.substring(lastLt + 1, offset);
    if (/(?:v-on:|@)[\w-]+\.\w*$/.test(tagContent))
      return "@";
    if (/(?:v-bind:|:)[\w-]+\.\w*$/.test(tagContent))
      return ":";
    if (/v-model\.\w*$/.test(tagContent) || /v-model:[\w-]+\.\w*$/.test(tagContent))
      return "v-model";
    if (/v-on\.\w*$/.test(tagContent))
      return "v-on";
    if (/v-bind\.\w*$/.test(tagContent))
      return "v-bind";
    return "@";
  }
  function getModifierPrefix(text, offset) {
    var prefix = "";
    var i = offset - 1;
    while (i >= 0) {
      var ch = text[i];
      if (ch === ".")
        break;
      if (/[\w]/.test(ch)) {
        prefix = ch + prefix;
        i--;
      } else {
        break;
      }
    }
    return prefix;
  }
  function getTemplateCompletions(text, offset, subContext) {
    var items = [];
    var prefix;
    getLastChar(text, offset);
    switch (subContext) {
      case TEMPLATE_SUB_CONTEXT.TAG_NAME: {
        prefix = getCurrentPrefix(text, offset);
        if (prefix.startsWith("/")) {
          prefix = prefix.substring(1);
        }
        prefix = prefix.toLowerCase();
        var htmlItems = getHtmlTagCompletions(prefix);
        items = items.concat(htmlItems);
        var compItems = getVueComponentCompletions(prefix);
        items = items.concat(compItems);
        break;
      }
      case TEMPLATE_SUB_CONTEXT.DIRECTIVE_NAME: {
        prefix = getCurrentPrefix(text, offset);
        if (prefix.startsWith("v-")) {
          prefix = prefix.substring(2);
        }
        items = getVueDirectiveCompletions(prefix);
        break;
      }
      case TEMPLATE_SUB_CONTEXT.EVENT_NAME: {
        prefix = getCurrentPrefix(text, offset);
        if (prefix.startsWith("@")) {
          prefix = prefix.substring(1);
        }
        items = getEventNameCompletions(prefix);
        break;
      }
      case TEMPLATE_SUB_CONTEXT.MODIFIER: {
        var directive = getDirectiveForModifiers(text, offset);
        var modPrefix = getModifierPrefix(text, offset);
        items = getModifierCompletions(directive, modPrefix);
        break;
      }
      case TEMPLATE_SUB_CONTEXT.ATTRIBUTE_NAME: {
        prefix = getCurrentPrefix(text, offset);
        if (prefix.startsWith("v-")) {
          items = getVueDirectiveCompletions(prefix.substring(2));
        } else if (prefix.startsWith("@")) {
          items = getEventNameCompletions(prefix.substring(1));
        } else if (prefix.startsWith(":"))
          ;
        else if (prefix.startsWith("#"))
          ;
        else {
          items = getVueDirectiveCompletions(prefix);
        }
        break;
      }
      case TEMPLATE_SUB_CONTEXT.ATTRIBUTE_VALUE: {
        prefix = getCurrentPrefix(text, offset);
        break;
      }
      case TEMPLATE_SUB_CONTEXT.SLOT_NAME:
      case TEMPLATE_SUB_CONTEXT.PROP_NAME:
      case TEMPLATE_SUB_CONTEXT.TEXT_CONTENT: {
        prefix = getCurrentPrefix(text, offset);
        if (prefix.startsWith("{{"))
          ;
        items = getTemplateSnippetCompletions(prefix);
        break;
      }
    }
    return items;
  }
  var REACTIVITY_API = [
    {
      label: "ref",
      detail: "<T>(value: T) => Ref<T>",
      insertText: "ref(${1:value})",
      insertTextRules: 4,
      documentation: "Takes an inner value and returns a reactive and mutable ref object. The ref object has a single property .value that points to the inner value."
    },
    {
      label: "reactive",
      detail: "<T extends object>(target: T) => UnwrapNestedRefs<T>",
      insertText: "reactive(${1:{}})",
      insertTextRules: 4,
      documentation: 'Returns a reactive proxy of the object. The reactive conversion is "deep": it affects all nested properties.'
    },
    {
      label: "computed",
      detail: "<T>(getter: () => T) => ComputedRef<T>",
      insertText: "computed(() => ${1:expression})",
      insertTextRules: 4,
      documentation: "Takes a getter function and returns a readonly reactive ref object for the returned value from the getter."
    },
    {
      label: "readonly",
      detail: "<T extends object>(target: T) => DeepReadonly<T>",
      insertText: "readonly(${1:target})",
      insertTextRules: 4,
      documentation: "Takes an object (reactive or plain) or a ref and returns a readonly proxy to the original."
    },
    {
      label: "watchEffect",
      detail: "(effect: () => void) => StopHandle",
      insertText: "watchEffect(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Runs a function immediately while reactively tracking its dependencies and re-runs it whenever the dependencies are changed."
    },
    {
      label: "watchPostEffect",
      detail: "(effect: () => void) => StopHandle",
      insertText: "watchPostEffect(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Alias of watchEffect() with flush: 'post' option."
    },
    {
      label: "watchSyncEffect",
      detail: "(effect: () => void) => StopHandle",
      insertText: "watchSyncEffect(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Alias of watchEffect() with flush: 'sync' option."
    },
    {
      label: "watch",
      detail: "(source, callback, options?) => StopHandle",
      insertText: "watch(${1:source}, (${2:newVal}, ${3:oldVal}) => {\n  ${4}\n})",
      insertTextRules: 4,
      documentation: "Watches one or more reactive data sources and invokes a callback function when the sources change."
    },
    {
      label: "isRef",
      detail: "<T>(r: Ref<T> | unknown) => r is Ref<T>",
      documentation: "Checks if a value is a ref object."
    },
    {
      label: "unref",
      detail: "<T>(ref: T | Ref<T>) => T",
      documentation: "Returns the inner value if argument is a ref, otherwise returns the argument itself. Syntactic sugar for val = isRef(val) ? val.value : val."
    },
    {
      label: "toRef",
      detail: "<T, K extends keyof T>(object: T, key: K) => Ref<T[K]>",
      insertText: "toRef(${1:object}, '${2:key}')",
      insertTextRules: 4,
      documentation: "Creates a ref object for a property on a source reactive object. The ref maintains a reactive connection to its source property."
    },
    {
      label: "toRefs",
      detail: "<T extends object>(object: T) => ToRefs<T>",
      insertText: "toRefs(${1:reactiveObj})",
      insertTextRules: 4,
      documentation: "Converts a reactive object to a plain object where each property of the resulting object is a ref pointing to the corresponding property of the original object."
    },
    {
      label: "isReactive",
      detail: "(value: unknown) => boolean",
      documentation: "Checks if an object is a proxy created by reactive() or shallowReactive()."
    },
    {
      label: "isReadonly",
      detail: "(value: unknown) => boolean",
      documentation: "Checks whether the passed value is a readonly object."
    },
    {
      label: "isProxy",
      detail: "(value: unknown) => boolean",
      documentation: "Checks whether an object is a proxy created by reactive(), readonly(), shallowReactive(), or shallowReadonly()."
    },
    {
      label: "shallowRef",
      detail: "<T>(value: T) => ShallowRef<T>",
      documentation: "Shallow version of ref(). Only .value access itself is tracked for reactivity — nested object mutations are not tracked."
    },
    {
      label: "triggerRef",
      detail: "(ref: ShallowRef) => void",
      documentation: "Force trigger effects that depend on a shallowRef."
    },
    {
      label: "customRef",
      detail: "(factory: (track, trigger) => { get, set }) => Ref",
      insertText: "customRef((track, trigger) => ({\n  get() {\n    track()\n    return ${1:value}\n  },\n  set(newVal) {\n    ${2}\n    trigger()\n  }\n}))",
      insertTextRules: 4,
      documentation: "Creates a customized ref with explicit control over its dependency tracking and updates triggering."
    },
    {
      label: "shallowReactive",
      detail: "<T extends object>(target: T) => T",
      documentation: "Shallow version of reactive(). Only root-level properties are reactive; nested objects are not converted."
    },
    {
      label: "shallowReadonly",
      detail: "<T extends object>(target: T) => Readonly<T>",
      documentation: "Shallow version of readonly(). Only root-level properties are made readonly."
    },
    {
      label: "toRaw",
      detail: "<T>(proxy: T) => T",
      documentation: "Returns the raw, original object of a reactive or readonly proxy. This is an escape hatch for temporary reads without proxy overhead."
    },
    {
      label: "markRaw",
      detail: "<T extends object>(obj: T) => T",
      documentation: "Marks an object so that it will never be converted to a proxy. Returns the object itself."
    },
    {
      label: "effectScope",
      detail: "(detached?: boolean) => EffectScope",
      insertText: "effectScope()",
      insertTextRules: 4,
      documentation: "Creates an effect scope object which can capture the reactive effects (i.e. computed and watchers) created within it."
    },
    {
      label: "getCurrentScope",
      detail: "() => EffectScope | undefined",
      documentation: "Returns the current active effect scope if one exists."
    },
    {
      label: "onScopeDispose",
      detail: "(fn: () => void) => void",
      insertText: "onScopeDispose(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a dispose callback on the current active effect scope. The callback fires when the scope is stopped."
    }
  ];
  function getReactivityApiCompletions(prefix) {
    return REACTIVITY_API.filter(function(f) {
      return !prefix || f.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
    }).map(function(f) {
      return {
        label: f.label,
        kind: 2,
        // Function
        detail: f.detail,
        insertText: f.insertText,
        insertTextRules: f.insertTextRules || 0,
        documentation: f.documentation,
        sortText: "1_" + f.label
      };
    });
  }
  var LIFECYCLE_HOOKS = [
    {
      label: "onMounted",
      detail: "(callback: () => void) => void",
      insertText: "onMounted(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a callback to be called after the component has been mounted. The component is considered mounted after all of its synchronous child components have been mounted (does not include async components or components inside <Suspense>)."
    },
    {
      label: "onUpdated",
      detail: "(callback: () => void) => void",
      insertText: "onUpdated(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a callback to be called after the component has updated its DOM tree due to a reactive state change."
    },
    {
      label: "onUnmounted",
      detail: "(callback: () => void) => void",
      insertText: "onUnmounted(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a callback to be called after the component has been unmounted."
    },
    {
      label: "onBeforeMount",
      detail: "(callback: () => void) => void",
      insertText: "onBeforeMount(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a hook to be called right before the component is to be mounted."
    },
    {
      label: "onBeforeUpdate",
      detail: "(callback: () => void) => void",
      insertText: "onBeforeUpdate(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a hook to be called right before the component is about to update its DOM tree due to a reactive state change."
    },
    {
      label: "onBeforeUnmount",
      detail: "(callback: () => void) => void",
      insertText: "onBeforeUnmount(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a hook to be called right before a component instance is to be unmounted."
    },
    {
      label: "onErrorCaptured",
      detail: "(callback: (err, instance, info) => boolean | void) => void",
      insertText: "onErrorCaptured((err, instance, info) => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a hook to be called when an error propagating from a descendant component has been captured. Return false to stop the error from propagating further."
    },
    {
      label: "onActivated",
      detail: "(callback: () => void) => void",
      insertText: "onActivated(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a hook to be called after the component instance is inserted into the DOM as part of a tree cached by <KeepAlive>."
    },
    {
      label: "onDeactivated",
      detail: "(callback: () => void) => void",
      insertText: "onDeactivated(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers a hook to be called after the component instance is removed from the DOM as part of a tree cached by <KeepAlive>."
    },
    {
      label: "onServerPrefetch",
      detail: "(callback: () => Promise<any>) => void",
      insertText: "onServerPrefetch(async () => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Registers an async hook to be called during server-side rendering before the component instance is rendered to HTML. Only available during SSR."
    },
    {
      label: "onRenderTracked",
      detail: "(callback: (e: DebuggerEvent) => void) => void",
      insertText: "onRenderTracked((${1:e}) => {\n  ${2}\n})",
      insertTextRules: 4,
      documentation: "Registers a debug hook to be called when a reactive dependency is tracked by the component's render effect. Only available in development mode."
    },
    {
      label: "onRenderTriggered",
      detail: "(callback: (e: DebuggerEvent) => void) => void",
      insertText: "onRenderTriggered((${1:e}) => {\n  ${2}\n})",
      insertTextRules: 4,
      documentation: "Registers a debug hook to be called when a reactive dependency triggers the component's render effect to re-run. Only available in development mode."
    }
  ];
  function getLifecycleHookCompletions(prefix) {
    return LIFECYCLE_HOOKS.filter(function(h) {
      return !prefix || h.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
    }).map(function(h) {
      return {
        label: h.label,
        kind: 2,
        // Function
        detail: h.detail,
        insertText: h.insertText,
        insertTextRules: h.insertTextRules || 0,
        documentation: h.documentation,
        sortText: "2_" + h.label
      };
    });
  }
  var COMPOSITION_UTILS = [
    {
      label: "defineProps",
      detail: "<Props>() => Props",
      insertText: "defineProps(${1})",
      insertTextRules: 4,
      documentation: "Declare component props. Only available inside <script setup>. This is a compiler macro — no import required. In TypeScript, you can pass a type argument: defineProps<{ msg: string }>()."
    },
    {
      label: "defineEmits",
      detail: "<Emits>() => EmitFn<Emits>",
      insertText: "defineEmits(${1})",
      insertTextRules: 4,
      documentation: "Declare component custom events. Only available inside <script setup>. Compiler macro, no import needed. In TypeScript: defineEmits<{ (e: 'update', val: number): void }>()."
    },
    {
      label: "defineExpose",
      detail: "(exposed?: Record<string, any>) => void",
      insertText: "defineExpose({\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Expose properties from the <script setup> component's setup scope to parent component template refs. Only available in <script setup>."
    },
    {
      label: "defineOptions",
      detail: "(options: ComponentOptions) => void",
      insertText: "defineOptions({\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Declare component options (name, inheritAttrs, etc.) directly inside <script setup>. Compiler macro, available in Vue 3.3+."
    },
    {
      label: "defineModel",
      detail: "<T>(name?: string, options?) => ModelRef<T>",
      insertText: "defineModel(${1})",
      insertTextRules: 4,
      documentation: "Declare a two-way binding prop that can be consumed via v-model in the parent component. Compiler macro. Available in Vue 3.4+."
    },
    {
      label: "withDefaults",
      detail: "<Props>(props: Props, defaults: PropsDefaults<Props>) => Props",
      insertText: "withDefaults(defineProps<${1:Props}>(), {\n  ${2}\n})",
      insertTextRules: 4,
      documentation: "Provides default values for TypeScript-declared props. Compiler macro. Only needed with type-only defineProps() declarations."
    },
    {
      label: "defineSlots",
      detail: "<Slots>() => Slots",
      insertText: "defineSlots<{\n  ${1}\n}>()",
      insertTextRules: 4,
      documentation: "Declare typed slots expected by the component. Compiler macro. Available in Vue 3.3+."
    },
    // Provide / Inject
    {
      label: "provide",
      detail: "<T>(key: InjectionKey<T> | string, value: T) => void",
      insertText: "provide(${1:key}, ${2:value})",
      insertTextRules: 4,
      documentation: "Provides a value that can be injected by descendant components. The injection key can be a string or a Symbol."
    },
    {
      label: "inject",
      detail: "<T>(key: InjectionKey<T> | string, defaultValue?: T) => T",
      insertText: "inject(${1:key}${2:, defaultValue})",
      insertTextRules: 4,
      documentation: "Injects a value provided by an ancestor component. An optional default value can be provided as the second argument."
    },
    // Other utilities
    {
      label: "nextTick",
      detail: "(callback?: () => void) => Promise<void>",
      insertText: "nextTick(() => {\n  ${1}\n})",
      insertTextRules: 4,
      documentation: "Defer the callback to be executed after the next DOM update cycle. Returns a Promise if no callback is provided."
    },
    {
      label: "useAttrs",
      detail: "() => Record<string, unknown>",
      insertText: "useAttrs()",
      documentation: "Returns the attrs object from the setup context. Contains fallthrough attributes (those not declared as props or emits). Available in <script setup>."
    },
    {
      label: "useSlots",
      detail: "() => Record<string, Slot>",
      insertText: "useSlots()",
      documentation: "Returns the slots object from the setup context. Available in <script setup>."
    },
    {
      label: "useCssModule",
      detail: "(name?: string) => Record<string, string>",
      insertText: "useCssModule(${1})",
      insertTextRules: 4,
      documentation: "Returns the CSS module object for the component. In <script setup>, CSS modules are accessed via this function instead of $style."
    },
    {
      label: "useCssVars",
      detail: "(getter: (ctx: any) => Record<string, string>) => void",
      documentation: "Define CSS custom properties that are reactive in <style>. Allows passing reactive values into <style scoped> via CSS v-bind()."
    },
    {
      label: "useTemplateRef",
      detail: "<T>(key: string) => Ref<T | null>",
      insertText: "useTemplateRef('${1:refName}')",
      insertTextRules: 4,
      documentation: "Returns a ref for a template element or component with a matching ref attribute. Available in Vue 3.5+. Type-safe replacement for plain refs on templates."
    },
    {
      label: "useId",
      detail: "() => string",
      insertText: "useId()",
      documentation: "Generate a unique application-wide ID for accessibility attributes or form elements. Available in Vue 3.5+."
    }
  ];
  function getCompositionUtilCompletions(prefix) {
    return COMPOSITION_UTILS.filter(function(f) {
      return !prefix || f.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
    }).map(function(f) {
      return {
        label: f.label,
        kind: 2,
        // Function
        detail: f.detail,
        insertText: f.insertText,
        insertTextRules: f.insertTextRules || 0,
        documentation: f.documentation,
        sortText: "0_" + f.label
      };
    });
  }
  var OPTIONS_API = [
    {
      label: "data",
      detail: "() => Object",
      insertText: "data() {\n  return {\n    ${1}\n  }\n},",
      insertTextRules: 4,
      documentation: "Declare the reactive data for the component instance. Must be a function that returns an object."
    },
    {
      label: "props",
      detail: "Array | Object",
      insertText: "props: {\n  ${1:propName}: {\n    type: ${2:String},\n    required: ${3:true}\n  }\n},",
      insertTextRules: 4,
      documentation: "Declare the props the component accepts. Can be an array of prop names or an object-based syntax with type/validation."
    },
    {
      label: "computed",
      detail: "{ [key: string]: Function | { get, set } }",
      insertText: "computed: {\n  ${1:name}() {\n    return ${2}\n  }\n},",
      insertTextRules: 4,
      documentation: "Declare computed properties. Computed properties are cached based on their reactive dependencies."
    },
    {
      label: "methods",
      detail: "{ [key: string]: Function }",
      insertText: "methods: {\n  ${1:methodName}() {\n    ${2}\n  }\n},",
      insertTextRules: 4,
      documentation: "Declare methods to be mixed into the Vue instance. Accessible directly on the instance or used in directive expressions."
    },
    {
      label: "watch",
      detail: "Object — { [key: string]: Function | string | Object }",
      insertText: "watch: {\n  ${1:propName}(${2:newVal}, ${3:oldVal}) {\n    ${4}\n  }\n},",
      insertTextRules: 4,
      documentation: "Declare watchers. A watcher reacts to changes on a reactive property. Supports deep and immediate options."
    },
    {
      label: "emits",
      detail: "Array | Object",
      insertText: "emits: [${1}],",
      insertTextRules: 4,
      documentation: "Declare the custom events the component emits. Can be an array of event names or an object with validation. (Vue 2.4+/3.x)"
    },
    {
      label: "setup",
      detail: "(props, context) => Object",
      insertText: "setup(props, { attrs, slots, emit, expose }) {\n  ${1}\n  return { ${2} }\n},",
      insertTextRules: 4,
      documentation: "Composition API entry point. Called before the component is created, after props resolution. Returns object to expose to template. (Vue 2.7+/3.x)"
    },
    {
      label: "name",
      detail: "string",
      insertText: "name: '${1:ComponentName}',",
      insertTextRules: 4,
      documentation: "Declare the component name. Used for recursive components, devtools display, and component matching."
    },
    {
      label: "inheritAttrs",
      detail: "boolean (default: true)",
      insertText: "inheritAttrs: ${1:false},",
      insertTextRules: 4,
      documentation: "Controls whether the root element inherits fallthrough attributes. Set to false to prevent automatic attribute inheritance."
    },
    {
      label: "components",
      detail: "{ [name: string]: Component }",
      insertText: "components: {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Register child components to make them available in the template."
    },
    {
      label: "directives",
      detail: "{ [name: string]: Directive }",
      insertText: "directives: {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Register custom directives to make them available in the template."
    },
    {
      label: "filters",
      detail: "{ [name: string]: Function }",
      insertText: "filters: {\n  ${1:filterName}(value) {\n    return ${2}\n  }\n},",
      insertTextRules: 4,
      documentation: "Declare filters for text formatting. Used with the pipe syntax: {{ value | filterName }}. (Vue 2 only — removed in Vue 3)"
    },
    {
      label: "mixins",
      detail: "Array<Object>",
      insertText: "mixins: [${1}],",
      insertTextRules: 4,
      documentation: "Mix in other component option objects. Options are merged following a specific merge strategy."
    },
    {
      label: "extends",
      detail: "Object | Function",
      insertText: "extends: ${1},",
      insertTextRules: 4,
      documentation: "Declare another component to extend from. Allows single-file component inheritance."
    },
    {
      label: "provide",
      detail: "Object | () => Object",
      insertText: "provide: {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Provide data to descendant components via dependency injection. Can be an object or a function that returns an object."
    },
    {
      label: "inject",
      detail: "Array | { [key]: string | Symbol | { from, default } }",
      insertText: "inject: [${1}],",
      insertTextRules: 4,
      documentation: "Inject data provided by ancestor components. Can be an array of injection keys or an object with from/default options."
    },
    {
      label: "model",
      detail: "{ prop, event }",
      insertText: "model: {\n  prop: '${1:value}',\n  event: '${2:input}'\n},",
      insertTextRules: 4,
      documentation: "Customize the prop and event used for v-model on this component. (Vue 2 only — Vue 3 uses v-model arguments instead)"
    },
    {
      label: "render",
      detail: "(createElement) => VNode",
      insertText: "render(h) {\n  return h(${1})\n},",
      insertTextRules: 4,
      documentation: "Render function as an alternative to templates. Receives createElement (h) as the first argument."
    },
    {
      label: "functional",
      detail: "boolean",
      insertText: "functional: ${1:true},",
      insertTextRules: 4,
      documentation: "Make the component functional (stateless, no instance). Receives context as second argument in render. (Vue 2 only — removed in Vue 3)"
    },
    {
      label: "delimiters",
      detail: '[string, string] (default: ["{{", "}}"])',
      insertText: "delimiters: ['${1:${}', '${2:}}'],",
      insertTextRules: 4,
      documentation: "Change the plain text interpolation delimiters. Useful when conflicting with server-side templating. (Vue 2 only)"
    },
    {
      label: "comments",
      detail: "boolean (default: false)",
      insertText: "comments: ${1:true},",
      insertTextRules: 4,
      documentation: "When set to true, HTML comments in templates will be preserved and displayed. (Vue 2 only)"
    },
    {
      label: "errorCaptured",
      detail: "(err, vm, info) => boolean | void",
      insertText: "errorCaptured(err, vm, info) {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called when an error from any descendent component is captured. Return false to prevent the error from propagating further."
    }
  ];
  var OPTIONS_LIFECYCLE = [
    {
      label: "beforeCreate",
      detail: "() => void",
      insertText: "beforeCreate() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called synchronously immediately after the instance has been initialized, before data observation and event/watcher setup."
    },
    {
      label: "created",
      detail: "() => void",
      insertText: "created() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called synchronously after the instance is created. Data, computed, methods, and watch are set up. Not yet mounted."
    },
    {
      label: "beforeMount",
      detail: "() => void",
      insertText: "beforeMount() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called right before the component is mounted. The render function is about to be called for the first time."
    },
    {
      label: "mounted",
      detail: "() => void",
      insertText: "mounted() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called after the component has been mounted. The DOM element is now accessible via this.$el."
    },
    {
      label: "beforeUpdate",
      detail: "() => void",
      insertText: "beforeUpdate() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called when data changes, before the DOM is re-rendered."
    },
    {
      label: "updated",
      detail: "() => void",
      insertText: "updated() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called after a data change causes the DOM to be re-rendered."
    },
    {
      label: "beforeDestroy",
      detail: "() => void",
      insertText: "beforeDestroy() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called right before a component instance is destroyed. The instance is still fully functional. (Vue 2 — renamed to beforeUnmount in Vue 3)"
    },
    {
      label: "destroyed",
      detail: "() => void",
      insertText: "destroyed() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called after a component instance has been destroyed. All directives are unbound, event listeners removed, child instances destroyed. (Vue 2 — renamed to unmounted in Vue 3)"
    },
    {
      label: "activated",
      detail: "() => void",
      insertText: "activated() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called when a kept-alive component is activated."
    },
    {
      label: "deactivated",
      detail: "() => void",
      insertText: "deactivated() {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called when a kept-alive component is deactivated."
    },
    {
      label: "errorCaptured",
      detail: "(err, vm, info) => boolean | void",
      insertText: "errorCaptured(err, vm, info) {\n  ${1}\n},",
      insertTextRules: 4,
      documentation: "Called when an error from any descendent component is captured. Return false to prevent the error from propagating further."
    },
    {
      label: "serverPrefetch",
      detail: "() => Promise<any>",
      insertText: "serverPrefetch() {\n  return ${1}\n},",
      insertTextRules: 4,
      documentation: "Called during server-side rendering to asynchronously prefetch data. Only available during SSR."
    }
  ];
  function getOptionsApiCompletions(prefix) {
    var all = OPTIONS_API.concat(OPTIONS_LIFECYCLE);
    return all.filter(function(item) {
      return !prefix || item.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
    }).map(function(item) {
      return {
        label: item.label,
        kind: 9,
        // Property — all Options API members are object properties
        detail: item.detail,
        insertText: item.insertText,
        insertTextRules: item.insertTextRules || 0,
        documentation: item.documentation,
        sortText: "3_" + item.label
      };
    });
  }
  var INSTANCE_PROPERTIES = [
    { label: "$data", detail: "Object", documentation: "The data object that the component instance is observing." },
    { label: "$props", detail: "Object", documentation: "An object representing the current props a component has received." },
    { label: "$el", detail: "Element", documentation: "The root DOM element that the component instance is managing." },
    { label: "$options", detail: "Object", documentation: "The instantiation options used for the current component instance." },
    { label: "$parent", detail: "VueInstance", documentation: "The parent instance, if the current instance has one." },
    { label: "$root", detail: "VueInstance", documentation: "The root Vue instance of the current component tree." },
    { label: "$children", detail: "Array<VueInstance>", documentation: "The direct child components of the current instance. (Vue 2 only — removed in Vue 3)" },
    { label: "$refs", detail: "Object", documentation: "An object of DOM elements and component instances, registered with the ref attribute." },
    { label: "$slots", detail: "{ [name: string]: VNodeArray }", documentation: "An object representing the slots passed by the parent." },
    { label: "$scopedSlots", detail: "{ [name: string]: props => VNodeArray }", documentation: "An object representing scoped slots. (Vue 2 only — merged into $slots in Vue 3)" },
    { label: "$isServer", detail: "boolean", documentation: "Whether the current Vue instance is running on the server. (Vue 2 only)" },
    { label: "$attrs", detail: "Object", documentation: "Contains parent-scope attribute bindings that are not recognized as props." },
    { label: "$listeners", detail: "Object", documentation: "Contains parent-scope v-on event listeners. (Vue 2 only — merged into $attrs in Vue 3)" },
    { label: "$vnode", detail: "VNode", documentation: "The placeholder VNode for the current component instance. (Internal, Vue 2 only)" }
  ];
  var INSTANCE_METHODS = [
    { label: "$watch", detail: "(expOrFn, callback, options?) => Function", insertText: "$watch('${1:expression}', (${2:newVal}, ${3:oldVal}) => {\n  ${4}\n})", insertTextRules: 4, documentation: "Watch an expression or computed function on the Vue instance for changes. Returns an unwatch function." },
    { label: "$set", detail: "(target, key, value) => void", insertText: "$set(${1:target}, '${2:key}', ${3:value})", insertTextRules: 4, documentation: "Add a property to a reactive object, ensuring the new property is also reactive. (Vue 2 only)" },
    { label: "$delete", detail: "(target, key) => void", insertText: "$delete(${1:target}, '${2:key}')", insertTextRules: 4, documentation: "Delete a property on an object and trigger reactivity updates. (Vue 2 only)" },
    { label: "$emit", detail: "(eventName, ...args) => void", insertText: "$emit('${1:eventName}', ${2})", insertTextRules: 4, documentation: "Trigger an event on the current instance." },
    { label: "$on", detail: "(event, callback) => VueInstance", insertText: "$on('${1:event}', (${2}) => {\n  ${3}\n})", insertTextRules: 4, documentation: "Listen for a custom event on the current vm. (Vue 2 event bus pattern)" },
    { label: "$once", detail: "(event, callback) => VueInstance", insertText: "$once('${1:event}', (${2}) => {\n  ${3}\n})", insertTextRules: 4, documentation: "Listen for a custom event, but only once." },
    { label: "$off", detail: "(event?, callback?) => VueInstance", insertText: "$off('${1:event}', ${2:callback})", insertTextRules: 4, documentation: "Remove custom event listener(s)." },
    { label: "$nextTick", detail: "(callback?) => Promise<void>", insertText: "$nextTick(() => {\n  ${1}\n})", insertTextRules: 4, documentation: "Defer the callback to be executed after the next DOM update cycle." },
    { label: "$mount", detail: "(elementOrSelector?) => VueInstance", insertText: "$mount('${1:#app}')", insertTextRules: 4, documentation: "Manually mount an unmounted Vue instance." },
    { label: "$forceUpdate", detail: "() => void", insertText: "$forceUpdate()", documentation: "Force the component instance to re-render." },
    { label: "$destroy", detail: "() => void", insertText: "$destroy()", documentation: "Completely destroy a vm. (Vue 2 only — removed in Vue 3)" }
  ];
  function getInstancePropertyCompletions(prefix) {
    var all = INSTANCE_PROPERTIES.concat(INSTANCE_METHODS);
    return all.filter(function(item) {
      return !prefix || item.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
    }).map(function(item) {
      return {
        label: item.label,
        kind: 6,
        // Class
        detail: item.detail,
        insertText: item.insertText || item.label,
        insertTextRules: item.insertTextRules || 0,
        documentation: item.documentation,
        sortText: "4_" + item.label
      };
    });
  }
  var GLOBAL_API = [
    { label: "Vue.extend", detail: "(options: Object) => Function", insertText: "extend({\n  ${1}\n})", insertTextRules: 4, documentation: 'Create a "subclass" of the base Vue constructor. (Vue 2 only — removed in Vue 3)' },
    { label: "Vue.component", detail: "(id: string, definition?: Function | Object) => Function", insertText: "component('${1:name}', {\n  ${2}\n})", insertTextRules: 4, documentation: "Register or retrieve a global component." },
    { label: "Vue.directive", detail: "(id: string, definition?: Function | Object) => Function | void", insertText: "directive('${1:name}', {\n  bind(el, binding) {\n    ${2}\n  }\n})", insertTextRules: 4, documentation: "Register or retrieve a global custom directive." },
    { label: "Vue.filter", detail: "(id: string, definition?: Function) => Function | void", insertText: "filter('${1:name}', (value${2:, args}) => {\n  return ${3}\n})", insertTextRules: 4, documentation: "Register or retrieve a global filter. (Vue 2 only — removed in Vue 3)" },
    { label: "Vue.mixin", detail: "(mixin: Object) => void", insertText: "mixin({\n  ${1}\n})", insertTextRules: 4, documentation: "Apply a mixin globally, affecting every Vue instance created afterwards." },
    { label: "Vue.use", detail: "(plugin: Function | Object) => void", insertText: "use(${1:Plugin}, ${2:options})", insertTextRules: 4, documentation: "Install a Vue.js plugin." },
    { label: "Vue.set", detail: "(target, key, value) => void", insertText: "set(${1:target}, '${2:key}', ${3:value})", insertTextRules: 4, documentation: "Add a property to a reactive object. (Vue 2 only)" },
    { label: "Vue.delete", detail: "(target, key) => void", insertText: "delete(${1:target}, '${2:key}')", insertTextRules: 4, documentation: "Delete a property on an object and trigger reactivity updates. (Vue 2 only)" },
    { label: "Vue.nextTick", detail: "(callback?) => Promise<void>", insertText: "nextTick(() => {\n  ${1}\n})", insertTextRules: 4, documentation: "Defer the callback to be executed after the next DOM update cycle." },
    { label: "Vue.observable", detail: "<T>(object: T) => T", insertText: "observable(${1:{}})", insertTextRules: 4, documentation: "Make an object reactive. (Vue 2.6+ only — use reactive() in Vue 3)" },
    { label: "Vue.version", detail: "string", insertText: "version", documentation: "Provides the installed version of Vue as a string." },
    { label: "Vue.config", detail: "Object", insertText: "config", documentation: "Global Vue configuration object." },
    { label: "Vue.config.silent", detail: "boolean", insertText: "config.silent", documentation: "Suppress all Vue logs and warnings." },
    { label: "Vue.config.devtools", detail: "boolean", insertText: "config.devtools", documentation: "Configure whether to allow vue-devtools inspection." },
    { label: "Vue.config.errorHandler", detail: "(err, vm, info) => void", insertText: "config.errorHandler = (err, vm, info) => {\n  ${1}\n}", insertTextRules: 4, documentation: "Assign a handler for uncaught errors during component render and watchers." },
    { label: "Vue.config.warnHandler", detail: "(msg, vm, trace) => void", insertText: "config.warnHandler = (msg, vm, trace) => {\n  ${1}\n}", insertTextRules: 4, documentation: "Assign a custom handler for Vue warnings at runtime." },
    { label: "Vue.config.keyCodes", detail: "{ [key: string]: number | Array<number> }", insertText: "config.keyCodes = {\n  ${1}: ${2}\n}", insertTextRules: 4, documentation: "Define custom key alias for v-on. (Vue 2 only)" },
    { label: "Vue.config.ignoredElements", detail: "Array<string | RegExp>", insertText: "config.ignoredElements = [${1}]", insertTextRules: 4, documentation: "Make Vue ignore custom elements defined outside of Vue. (Vue 2 only)" },
    { label: "Vue.config.productionTip", detail: "boolean (default: true)", insertText: "config.productionTip = false", insertTextRules: 4, documentation: "Toggle the production tip on Vue startup. (Vue 2 only)" }
  ];
  function getGlobalApiCompletions(prefix) {
    return GLOBAL_API.filter(function(item) {
      return !prefix || item.label.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
    }).map(function(item) {
      return {
        label: item.label,
        kind: 6,
        // Class
        detail: item.detail,
        insertText: item.insertText,
        insertTextRules: item.insertTextRules || 0,
        documentation: item.documentation,
        sortText: "5_" + item.label
      };
    });
  }
  function getScriptPrefix(text, offset) {
    var prefix = "";
    var i = offset - 1;
    while (i >= 0) {
      var ch = text[i];
      if (/[\w.$]/.test(ch)) {
        prefix = ch + prefix;
        i--;
      } else {
        break;
      }
    }
    return prefix;
  }
  function getScriptCompletions(text, offset, region) {
    var rawPrefix = getScriptPrefix(text, offset);
    var items = [];
    if (rawPrefix.indexOf("this.$") === 0 || rawPrefix === "this.$") {
      var instancePrefix = rawPrefix.substring(5);
      items = getInstancePropertyCompletions(instancePrefix);
      return items;
    }
    if (rawPrefix.indexOf("Vue.") === 0 || rawPrefix === "Vue.") {
      var vuePrefix = rawPrefix.substring(5);
      var globalItems = getGlobalApiCompletions("Vue." + vuePrefix);
      items = globalItems.map(function(item) {
        var displayLabel = item.label;
        if (displayLabel.indexOf("Vue.") === 0) {
          displayLabel = displayLabel.substring(4);
        }
        return {
          label: displayLabel,
          kind: item.kind,
          detail: item.detail,
          insertText: item.insertText,
          insertTextRules: item.insertTextRules,
          documentation: item.documentation,
          sortText: item.sortText
        };
      });
      return items;
    }
    var prefix = rawPrefix.toLowerCase();
    if (region && region.isSetup) {
      var utilItems = getCompositionUtilCompletions(prefix);
      items = items.concat(utilItems);
      var reactivityItems = getReactivityApiCompletions(prefix);
      items = items.concat(reactivityItems);
      var lifecycleItems = getLifecycleHookCompletions(prefix);
      items = items.concat(lifecycleItems);
    } else {
      var optionsItems = getOptionsApiCompletions(prefix);
      items = items.concat(optionsItems);
      if (rawPrefix.indexOf("$") === 0) {
        var instItems = getInstancePropertyCompletions(rawPrefix.substring(1));
        items = items.concat(instItems);
      }
      if (rawPrefix.toLowerCase().indexOf("vue") === 0) {
        var globalItems = getGlobalApiCompletions(prefix);
        items = items.concat(globalItems);
      }
    }
    return items;
  }
  const readme = `# Vue Completion 插件

## 简介

为 Vue 单文件组件（\`.vue\`）提供智能代码补全，覆盖模板（\`<template>\`）和脚本（\`<script>\`）两大区域，同时支持 Vue 2 选项式 API 和 Vue 3 组合式 API。

## 功能特性

### 模板区域补全

| 场景 | 触发 | 补全内容 |
|------|------|----------|
| 标签名 | \`<\` | 100+ HTML5 标签 + Vue 内置组件 |
| 指令名 | \`v-\` | v-if、v-for、v-model、v-show 等 16 个指令 |
| 事件名 | \`@\` | click、input、submit、keydown 等 50+ 事件 |
| 修饰符 | \`.\` | .prevent、.stop、.lazy、.native、.sync 等 |
| 属性名 | 空格 | 指令 + 特殊属性（key、ref、is、slot、slot-scope） |
| 插槽 | \`#\` | v-slot 简写 |
| 文本内容 | 任意 | \`{{ }}\` 插值 + 模板代码片段 |

### 脚本区域补全（\`<script setup>\`）

- 组合式 API：ref、reactive、computed、watch、watchEffect 等
- 生命周期钩子：onMounted、onUpdated、onUnmounted 等
- 编译器宏：defineProps、defineEmits、defineExpose、defineOptions 等
- 工具函数：nextTick、useAttrs、useSlots、useTemplateRef 等

### 脚本区域补全（\`<script>\` 选项式）

- 选项 API：data、methods、computed、watch、props、filters、mixins 等
- 生命周期钩子：beforeCreate、created、mounted、beforeDestroy、destroyed 等
- 实例属性/方法：\`this.$refs\`、\`this.$emit\`、\`this.$set\`、\`this.$nextTick\` 等
- 全局 API：\`Vue.component\`、\`Vue.use\`、\`Vue.mixin\`、\`Vue.filter\` 等

### Vue 2 特有支持

- \`.native\` 修饰符（监听组件根元素原生事件）
- \`.sync\` 修饰符（双向 prop 绑定）
- \`slot\`/\`slot-scope\` 属性（旧版插槽语法）
- \`filters\` 选项和 \`{{ value | filter }}\` 管道语法
- \`$set\`/\`$delete\`/\`$on\`/\`$off\`/\`$once\` 等实例方法
- \`Vue.filter\`/\`Vue.extend\`/\`Vue.observable\` 等全局 API
- kebab-case 组件名：\`<transition>\`、\`<keep-alive>\`、\`<transition-group>\`

## 上下文感知

插件通过向后扫描文本自动检测当前光标所在的 SFC 区域：

- **\`<template>\` 区域**：进一步识别子上下文（标签名/属性名/事件名/修饰符等），仅返回对应类型的补全
- **\`<script setup>\` 区域**：仅返回组合式 API 补全
- **\`<script>\` 区域**：仅返回选项式 API 补全
- **\`<style>\` 区域**：不提供补全

## 触发字符

\`<\` \`空格\` \`@\` \`:\` \`.\` \`#\` \`"\` \`'\`

## 项目结构

\`\`\`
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
\`\`\`

## 构建

\`\`\`bash
cd web-src && npm install && npm run build
cd .. && mvn package -DskipTests
\`\`\`

构建产物：\`target/vue-completion-plugin-1.0.0.jar\``;
  function getOffsetFromPosition(text, position) {
    var offset = 0;
    var currentLine = 0;
    while (currentLine < position.line) {
      var newlineIdx = text.indexOf("\n", offset);
      if (newlineIdx === -1)
        break;
      offset = newlineIdx + 1;
      currentLine++;
    }
    return offset + position.character;
  }
  var disposables = [];
  function activate(context, api) {
    console.log("[vue-completion] Activating...");
    function registerProviders() {
      if (!api || !api.languages) {
        console.warn("[vue-completion] Extension API not available");
        return;
      }
      try {
        var disposable = api.languages.registerCompletionItemProvider(
          "vue",
          {
            triggerCharacters: ["<", " ", "@", ":", ".", "#", '"', "'"],
            provideCompletionItems: function(document, position, token, context2) {
              try {
                var text = document.getText ? document.getText() : "";
                if (!text)
                  return [];
                var offset = getOffsetFromPosition(text, position);
                if (offset < 0 || offset > text.length)
                  return [];
                var region = detectSFCContext(text, offset);
                if (region.type === SFC_REGION.TEMPLATE) {
                  try {
                    var items = getTemplateCompletions(text, offset, region.subContext);
                    return items;
                  } catch (e) {
                    console.error("[vue-completion] Template completion error:", e);
                    return [];
                  }
                }
                if (region.type === SFC_REGION.SCRIPT) {
                  try {
                    var items = getScriptCompletions(text, offset, region);
                    if (items.length > 0) {
                      var lineText = text.substring(text.lastIndexOf("\n", offset - 1) + 1, offset);
                      var replaceStart = position.character;
                      var dotOffset = -1;
                      var thisDollarIdx = lineText.lastIndexOf("this.$");
                      if (thisDollarIdx !== -1) {
                        dotOffset = thisDollarIdx + 5;
                      }
                      var vueDotIdx = lineText.lastIndexOf("Vue.");
                      if (vueDotIdx !== -1 && (dotOffset === -1 || vueDotIdx + 4 > dotOffset)) {
                        dotOffset = vueDotIdx + 4;
                      }
                      if (dotOffset !== -1) {
                        var startPos = { line: position.line, character: dotOffset };
                        for (var k = 0; k < items.length; k++) {
                          if (!items[k].range) {
                            items[k].range = {
                              start: startPos,
                              end: { line: position.line, character: position.character }
                            };
                          }
                        }
                      }
                    }
                    return items;
                  } catch (e) {
                    console.error("[vue-completion] Script completion error:", e);
                    return [];
                  }
                }
                return [];
              } catch (e) {
                console.error("[vue-completion] provideCompletionItems error:", e);
                return [];
              }
            },
            resolveCompletionItem: function(item, token) {
              return item;
            }
          }
        );
        if (disposable) {
          disposables.push(disposable);
        }
        console.log("[vue-completion] Completion provider registered for vue language");
      } catch (e) {
        console.error("[vue-completion] Failed to register completion provider:", e);
      }
    }
    registerProviders();
    var bus = api && api._eventBus;
    if (bus) {
      var onEditorReady = function() {
        registerProviders();
      };
      bus.$on("monaco-editor-ready", onEditorReady);
      context.subscriptions.add({
        dispose: function() {
          bus.$off("monaco-editor-ready", onEditorReady);
          for (var i = 0; i < disposables.length; i++) {
            try {
              disposables[i].dispose();
            } catch (e) {
            }
          }
          disposables = [];
        }
      });
    } else {
      context.subscriptions.add({
        dispose: function() {
          for (var i = 0; i < disposables.length; i++) {
            try {
              disposables[i].dispose();
            } catch (e) {
            }
          }
          disposables = [];
        }
      });
    }
    console.log("[vue-completion] Activated successfully!");
  }
  function deactivate() {
    console.log("[vue-completion] Deactivating...");
    for (var i = 0; i < disposables.length; i++) {
      try {
        disposables[i].dispose();
      } catch (e) {
      }
    }
    disposables = [];
  }
  window.__pluginExports = {
    activate,
    deactivate,
    readme,
    contributes: {
      languages: [
        {
          id: "vue",
          extensions: [".vue"],
          aliases: ["Vue", "vue"]
        }
      ]
    }
  };
})();
