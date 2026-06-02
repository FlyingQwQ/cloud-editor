/**
 * Template completion provider — routes sub-context to the appropriate data modules.
 */

import { TEMPLATE_SUB_CONTEXT } from './context-detector.js';
import { getHtmlTagCompletions } from './data/html-tags.js';
import { getVueDirectiveCompletions } from './data/vue-directives.js';
import { getVueComponentCompletions } from './data/vue-components.js';
import { getEventNameCompletions } from './data/event-names.js';
import { getModifierCompletions } from './data/modifiers.js';
import { getTemplateSnippetCompletions } from './data/template-snippets.js';

/**
 * Extract the word prefix the user is currently typing (text before cursor that
 * forms the completion filter).
 */
function getCurrentPrefix(text, offset) {
  var prefix = '';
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

/**
 * Get the trigger character that invoked completion.
 * Determine by looking at the character just before the cursor.
 */
function getLastChar(text, offset) {
  if (offset <= 0) return '';
  return text[offset - 1] || '';
}

/**
 * Get the directive name for modifier context.
 * e.g., from "@click.pre|" extract "v-on" or "@"
 */
function getDirectiveForModifiers(text, offset) {
  var tagContent = '';

  // Find the current tag's '<'
  var lastLt = -1;
  for (var i = offset - 1; i >= 0; i--) {
    if (text[i] === '>') break;
    if (text[i] === '<') { lastLt = i; break; }
  }
  if (lastLt === -1) return '@';

  tagContent = text.substring(lastLt + 1, offset);

  // Check which directive is active
  if (/(?:v-on:|@)[\w-]+\.\w*$/.test(tagContent)) return '@';
  if (/(?:v-bind:|:)[\w-]+\.\w*$/.test(tagContent)) return ':';
  if (/v-model\.\w*$/.test(tagContent) || /v-model:[\w-]+\.\w*$/.test(tagContent)) return 'v-model';
  if (/v-on\.\w*$/.test(tagContent)) return 'v-on';
  if (/v-bind\.\w*$/.test(tagContent)) return 'v-bind';

  return '@'; // default
}

/**
 * Get the prefix for modifier completion (the text after the last dot).
 */
function getModifierPrefix(text, offset) {
  var prefix = '';
  var i = offset - 1;
  while (i >= 0) {
    var ch = text[i];
    if (ch === '.') break;
    if (/[\w]/.test(ch)) {
      prefix = ch + prefix;
      i--;
    } else {
      break;
    }
  }
  return prefix;
}

/**
 * Main template completion dispatcher.
 *
 * @param {string} text — full document text
 * @param {number} offset — cursor character offset
 * @param {string} subContext — from TEMPLATE_SUB_CONTEXT
 * @returns {Array} CompletionItem[]
 */
function getTemplateCompletions(text, offset, subContext) {
  var items = [];
  var prefix;
  var lastChar = getLastChar(text, offset);

  switch (subContext) {
    case TEMPLATE_SUB_CONTEXT.TAG_NAME: {
      // User is typing a tag name after '<'
      prefix = getCurrentPrefix(text, offset);
      // Also handle closing tags: </ prefix
      if (prefix.startsWith('/')) {
        prefix = prefix.substring(1);
      }
      prefix = prefix.toLowerCase();

      // HTML elements
      var htmlItems = getHtmlTagCompletions(prefix);
      items = items.concat(htmlItems);

      // Vue built-in components
      var compItems = getVueComponentCompletions(prefix);
      items = items.concat(compItems);

      break;
    }

    case TEMPLATE_SUB_CONTEXT.DIRECTIVE_NAME: {
      // User is typing v-xxx
      prefix = getCurrentPrefix(text, offset);
      // Extract the part after v-
      if (prefix.startsWith('v-')) {
        prefix = prefix.substring(2);
      }
      items = getVueDirectiveCompletions(prefix);
      break;
    }

    case TEMPLATE_SUB_CONTEXT.EVENT_NAME: {
      // User is typing @xxx
      prefix = getCurrentPrefix(text, offset);
      if (prefix.startsWith('@')) {
        prefix = prefix.substring(1);
      }
      items = getEventNameCompletions(prefix);
      break;
    }

    case TEMPLATE_SUB_CONTEXT.MODIFIER: {
      // User is typing .xxx after directive
      var directive = getDirectiveForModifiers(text, offset);
      var modPrefix = getModifierPrefix(text, offset);
      items = getModifierCompletions(directive, modPrefix);
      break;
    }

    case TEMPLATE_SUB_CONTEXT.ATTRIBUTE_NAME: {
      // User is in attribute position — provide directives + common attrs
      prefix = getCurrentPrefix(text, offset);
      if (prefix.startsWith('v-')) {
        items = getVueDirectiveCompletions(prefix.substring(2));
      } else if (prefix.startsWith('@')) {
        items = getEventNameCompletions(prefix.substring(1));
      } else if (prefix.startsWith(':')) {
        // Dynamic prop — minimal completions
      } else if (prefix.startsWith('#')) {
        // Slot name — minimal
      } else {
        // Provide all directives (they'll be filtered by Monaco)
        items = getVueDirectiveCompletions(prefix);
      }
      break;
    }

    case TEMPLATE_SUB_CONTEXT.ATTRIBUTE_VALUE: {
      // Inside quoted value — could be event handler, class, etc.
      prefix = getCurrentPrefix(text, offset);
      // For now, just provide snippets in certain contexts
      break;
    }

    case TEMPLATE_SUB_CONTEXT.SLOT_NAME:
    case TEMPLATE_SUB_CONTEXT.PROP_NAME:
    case TEMPLATE_SUB_CONTEXT.TEXT_CONTENT: {
      // Text content: provide mustache + snippets
      prefix = getCurrentPrefix(text, offset);
      if (prefix.startsWith('{{')) {
        // Already in mustache
      }
      items = getTemplateSnippetCompletions(prefix);
      break;
    }

    default:
      break;
  }

  return items;
}

export { getTemplateCompletions, getCurrentPrefix };
