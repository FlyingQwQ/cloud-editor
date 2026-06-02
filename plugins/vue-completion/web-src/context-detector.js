/**
 * SFC context detection — determines cursor position within a Vue SFC.
 *
 * Returns { type: 'template'|'script'|'style'|'unknown', subContext, ... }
 */

var SFC_REGION = {
  TEMPLATE: 'template',
  SCRIPT: 'script',
  STYLE: 'style',
  UNKNOWN: 'unknown'
};

var TEMPLATE_SUB_CONTEXT = {
  TAG_NAME: 'tag-name',
  ATTRIBUTE_NAME: 'attr-name',
  ATTRIBUTE_VALUE: 'attr-value',
  EVENT_NAME: 'event-name',
  PROP_NAME: 'prop-name',
  DIRECTIVE_NAME: 'directive-name',
  MODIFIER: 'modifier',
  SLOT_NAME: 'slot-name',
  TEXT_CONTENT: 'text-content'
};

/**
 * Find the last occurrence of a character before the given offset.
 */
function findLastCharBefore(text, offset, char) {
  for (var i = offset - 1; i >= 0; i--) {
    if (text[i] === char) return i;
  }
  return -1;
}

/**
 * Find the nearest SFC block opening tag (<template>, <script>, <style>) before offset.
 * Returns { tagName, start, end, isSetup, lang } or null.
 */
function findLastBlockTag(text, offset) {
  var searchText = text.substring(0, offset);
  var blockRegex = /<\s*(template|script|style)\b[^>]*?>/gi;
  var lastMatch = null;
  var match;

  while ((match = blockRegex.exec(searchText)) !== null) {
    var tagName = match[1].toLowerCase();
    var result = {
      tagName: tagName,
      start: match.index,
      end: match.index + match[0].length,
      isSetup: /setup\b/i.test(match[0]),
      lang: 'js'
    };

    // Detect script lang attribute
    if (tagName === 'script' && /lang\s*=\s*["']ts["']/i.test(match[0])) {
      result.lang = 'ts';
    } else if (tagName === 'script' && /lang\s*=\s*["']tsx["']/i.test(match[0])) {
      result.lang = 'tsx';
    } else if (tagName === 'style' && /lang\s*=\s*["'](scss|sass|less)["']/i.test(match[0])) {
      result.lang = match[0].match(/lang\s*=\s*["'](scss|sass|less)["']/i)[1];
    }

    // Detect style scoped
    if (tagName === 'style') {
      result.scoped = /scoped\b/i.test(match[0]);
    }

    lastMatch = result;
  }

  return lastMatch;
}

/**
 * Find the matching closing tag for an SFC block.
 */
function findMatchingCloseTag(text, openTagEnd, tagName) {
  var closeRegex = new RegExp('</\\s*' + tagName + '\\s*>', 'gi');
  closeRegex.lastIndex = openTagEnd;
  var match = closeRegex.exec(text);
  if (match) {
    return { start: match.index, end: match.index + match[0].length };
  }
  return null;
}

/**
 * Determine if the cursor is inside an open HTML/Vue tag (between < and >).
 */
function isInsideOpenTag(text, offset) {
  var i = offset - 1;
  while (i >= 0) {
    if (text[i] === '>') return false;
    if (text[i] === '<') return true;
    i--;
  }
  return false;
}

/**
 * Check if the cursor is inside an attribute value (between quotes after =).
 * Returns the quote character if inside, or null.
 */
function getQuoteContext(text, offset) {
  var searchText = text.substring(0, offset);
  var lastDoubleQuote = findLastCharBefore(text, offset, '"');
  var lastSingleQuote = findLastCharBefore(text, offset, "'");

  // Determine which quote type we're inside by checking if there's an odd count
  var dqCount = (searchText.match(/"/g) || []).length;
  var sqCount = (searchText.match(/'/g) || []).length;

  // Check if we're inside double quotes (odd count in the current tag context)
  var lastLt = findLastCharBefore(text, offset, '<');
  var lastGt = findLastCharBefore(text, offset, '>');

  // If we're not inside a tag, we're not inside quotes
  if (lastLt === -1 || lastGt > lastLt) {
    return null;
  }

  // Count quotes only within the current tag
  var tagText = searchText.substring(lastLt);
  var dqInTag = (tagText.match(/"/g) || []).length;
  var sqInTag = (tagText.match(/'/g) || []).length;

  if (dqInTag % 2 === 1) return '"';
  if (sqInTag % 2 === 1) return "'";
  return null;
}

/**
 * Get the text of the current line before the cursor.
 */
function getLineTextBeforeCursor(text, offset) {
  var lineStart = text.lastIndexOf('\n', offset - 1);
  if (lineStart === -1) lineStart = 0;
  else lineStart++; // after the newline
  return text.substring(lineStart, offset);
}

/**
 * Main entry point: detect SFC context at the given text offset.
 *
 * Returns {
 *   type: SFC_REGION value,
 *   subContext: TEMPLATE_SUB_CONTEXT value (template only),
 *   lang: 'js' | 'ts' | 'tsx' (script only),
 *   isSetup: boolean (script only)
 * }
 */
function detectSFCContext(text, offset) {
  // Iteratively search backward through block tags
  // (handles the case where cursor is AFTER a closing tag)
  var searchEnd = offset;

  while (true) {
    var blockTag = findLastBlockTag(text, searchEnd);

    if (!blockTag) {
      return {
        type: SFC_REGION.TEMPLATE,
        subContext: detectTemplateSubContext(text, offset)
      };
    }

    // Check if cursor is past the closing tag of this block
    var closeTag = findMatchingCloseTag(text, blockTag.end, blockTag.tagName);

    if (closeTag && offset >= closeTag.end) {
      // Cursor is AFTER the closing tag — look for a previous block
      searchEnd = blockTag.start;
      continue;
    }

    // Cursor is inside this block
    if (blockTag.tagName === 'template') {
      return {
        type: SFC_REGION.TEMPLATE,
        subContext: detectTemplateSubContext(text, offset),
        openTagStart: blockTag.start,
        openTagEnd: blockTag.end
      };
    }

    if (blockTag.tagName === 'script') {
      return {
        type: SFC_REGION.SCRIPT,
        lang: blockTag.lang,
        isSetup: blockTag.isSetup,
        openTagStart: blockTag.start,
        openTagEnd: blockTag.end
      };
    }

    if (blockTag.tagName === 'style') {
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

/**
 * Detect the specific sub-context within a template region.
 */
function detectTemplateSubContext(text, offset) {
  // Check if inside an open tag at all
  if (!isInsideOpenTag(text, offset)) {
    return TEMPLATE_SUB_CONTEXT.TEXT_CONTENT;
  }

  // Get tag content (the text between the last '<' and cursor)
  var lastLt = findLastCharBefore(text, offset, '<');
  var tagContent = text.substring(lastLt + 1, offset);

  // Trim left for analysis
  var trimmed = tagContent.replace(/^\s+/, '');
  var leadingSpaces = tagContent.length - trimmed.length;

  // Check: inside quoted attribute value
  var quoteType = getQuoteContext(text, offset);
  if (quoteType) {
    return TEMPLATE_SUB_CONTEXT.ATTRIBUTE_VALUE;
  }

  // Check: slot shorthand (#name)
  if (/\s#\w*$/.test(tagContent)) {
    return TEMPLATE_SUB_CONTEXT.SLOT_NAME;
  }

  // Check: event binding (@event)
  if (/(?:^|\s)@[\w.-]*$/.test(tagContent)) {
    return TEMPLATE_SUB_CONTEXT.EVENT_NAME;
  }

  // Check: prop binding (:prop) — but not v-bind: which is a directive
  if (/\s:[\w.-]*$/.test(tagContent)) {
    var colonIdx = tagContent.lastIndexOf(' :');
    if (colonIdx > -1) {
      var preColon = tagContent.substring(0, colonIdx);
      if (!/\bv-bind$/.test(preColon)) {
        return TEMPLATE_SUB_CONTEXT.PROP_NAME;
      }
    }
  }

  // Check: modifier after directive (v-on:click.| or @click.|)
  if (/(?:v-on:|@)[\w-]+\.(\w*)$/.test(tagContent) ||
      /(?:v-bind:|:)[\w-]+\.(\w*)$/.test(tagContent) ||
      /v-model(?:$|:[\w-]*)?\.(\w*)$/.test(tagContent)) {
    return TEMPLATE_SUB_CONTEXT.MODIFIER;
  }

  // Check: directive name (v-xxx)
  if (/(?:^|\s)v-[\w:.-]*$/.test(tagContent)) {
    return TEMPLATE_SUB_CONTEXT.DIRECTIVE_NAME;
  }

  // Check: tag name — if tagContent has no spaces, we're still typing the tag name
  if (tagContent.trim().indexOf(' ') === -1 && tagContent.trim().indexOf('/') <= 0) {
    // It's a tag name if the content is just the tag name (no attributes yet)
    // e.g., "<div" or "</di" or "<"
    return TEMPLATE_SUB_CONTEXT.TAG_NAME;
  }

  // Check: closing tag inside open tag? Actually that's TAG_NAME too
  if (/^\/\w*$/.test(trimmed)) {
    return TEMPLATE_SUB_CONTEXT.TAG_NAME;
  }

  // Check: @ at position right after tag name start (used with space)
  if (trimmed === '@' || /^@\w*$/.test(trimmed)) {
    return TEMPLATE_SUB_CONTEXT.EVENT_NAME;
  }

  // Check: : at position right after tag name start
  if (trimmed === ':' || /^:\w*$/.test(trimmed)) {
    return TEMPLATE_SUB_CONTEXT.PROP_NAME;
  }

  // Check: # at position
  if (trimmed === '#' || /^#\w*$/.test(trimmed)) {
    return TEMPLATE_SUB_CONTEXT.SLOT_NAME;
  }

  // Default: attribute name position (space after tag name, before =)
  return TEMPLATE_SUB_CONTEXT.ATTRIBUTE_NAME;
}

export {
  SFC_REGION,
  TEMPLATE_SUB_CONTEXT,
  detectSFCContext,
  detectTemplateSubContext,
  findLastCharBefore,
  isInsideOpenTag,
  getQuoteContext
};
