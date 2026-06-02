/**
 * Script completion provider — context-aware Vue completions.
 *
 * Key design:
 * - <script setup>: only Composition API (ref, reactive, onMounted, defineProps, etc.)
 * - <script> (Options API): only Options API (data, methods, computed, watch, etc.) + Instance API + Global API
 * - Detects "this.$" prefix to provide instance property completions
 * - Detects "Vue." prefix to provide global API completions
 */

import { getReactivityApiCompletions } from './data/reactivity-api.js';
import { getLifecycleHookCompletions } from './data/lifecycle-hooks.js';
import { getCompositionUtilCompletions } from './data/setup-macros.js';
import { getOptionsApiCompletions } from './data/options-api.js';
import { getInstancePropertyCompletions } from './data/instance-api.js';
import { getGlobalApiCompletions } from './data/global-api.js';

/**
 * Extract the word prefix the user is currently typing.
 * For "this.$ref" prefix is "this.$ref"
 * For "Vue.com" prefix is "Vue.com"
 * For "dat" prefix is "dat"
 */
function getScriptPrefix(text, offset) {
  var prefix = '';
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

/**
 * Main script completion dispatcher.
 *
 * @param {string} text — full document text
 * @param {number} offset — cursor character offset
 * @param {object} region — from detectSFCContext: { isSetup, lang }
 * @returns {Array} CompletionItem[]
 */
function getScriptCompletions(text, offset, region) {
  var rawPrefix = getScriptPrefix(text, offset);
  var items = [];

  // ---- "this.$" context ----
  // User typed "this.$xxx" — provide instance properties
  // Labels are "$xxx", insertText is "$xxx(...)" — no "this." prefix
  if (rawPrefix.indexOf('this.$') === 0 || rawPrefix === 'this.$') {
    var instancePrefix = rawPrefix.substring(5); // part after "this."
    items = getInstancePropertyCompletions(instancePrefix);
    return items;
  }

  // ---- "Vue." context ----
  // User typed "Vue.xxx" — provide global API
  // Labels in data are "Vue.xxx", but we show "xxx" in dropdown
  // insertText in data is "xxx(...)" — no "Vue." prefix
  if (rawPrefix.indexOf('Vue.') === 0 || rawPrefix === 'Vue.') {
    var vuePrefix = rawPrefix.substring(5); // part after "Vue." (e.g., "com" from "Vue.com")
    var globalItems = getGlobalApiCompletions('Vue.' + vuePrefix); // filter by full label "Vue.com..."
    // Transform: strip "Vue." from label for display
    items = globalItems.map(function(item) {
      var displayLabel = item.label;
      if (displayLabel.indexOf('Vue.') === 0) {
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

  // ---- General completions ----
  var prefix = rawPrefix.toLowerCase();

  if (region && region.isSetup) {
    // <script setup> — only Composition API
    var utilItems = getCompositionUtilCompletions(prefix);
    items = items.concat(utilItems);

    var reactivityItems = getReactivityApiCompletions(prefix);
    items = items.concat(reactivityItems);

    var lifecycleItems = getLifecycleHookCompletions(prefix);
    items = items.concat(lifecycleItems);
  } else {
    // <script> (Options API) — Options API + lifecycle + instance + global
    var optionsItems = getOptionsApiCompletions(prefix);
    items = items.concat(optionsItems);

    // "$xxx" without "this." — also provide instance properties
    if (rawPrefix.indexOf('$') === 0) {
      var instItems = getInstancePropertyCompletions(rawPrefix.substring(1));
      items = items.concat(instItems);
    }

    // "Vue" without dot — provide global API with full labels
    if (rawPrefix.toLowerCase().indexOf('vue') === 0) {
      var globalItems = getGlobalApiCompletions(prefix);
      items = items.concat(globalItems);
    }
  }

  return items;
}

export { getScriptCompletions };