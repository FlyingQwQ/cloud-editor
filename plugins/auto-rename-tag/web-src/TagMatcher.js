/**
 * TagMatcher - 栈算法标签匹配
 * 使用栈算法查找配对的开始/结束标签
 */

import { parseTagAt, SELF_CLOSING_TAGS, isInRawTextBlock, isInJSXExpression } from './TagParser.js';

const SCAN_CONFIG = {
  BACKWARD_LIMIT: 5000,
  FORWARD_LIMIT: 10000
};

function findMatchingClosingTag(content, openTagEnd, tagName, scanLimit) {
  if (scanLimit === undefined) scanLimit = SCAN_CONFIG.FORWARD_LIMIT;

  const lowerTagName = tagName.toLowerCase();

  if (SELF_CLOSING_TAGS.has(lowerTagName)) {
    return null;
  }

  let stack = 1;
  let pos = openTagEnd;
  const endPos = Math.min(content.length, openTagEnd + scanLimit);

  while (pos < endPos) {
    const nextLt = content.indexOf('<', pos);
    if (nextLt === -1 || nextLt >= endPos) break;

    if (isInRawTextBlock(content, nextLt)) {
      const gtPos = content.indexOf('>', nextLt);
      if (gtPos === -1) break;
      pos = gtPos + 1;
      continue;
    }

    const tagInfo = parseTagAt(content, nextLt);
    if (!tagInfo) {
      pos = nextLt + 1;
      continue;
    }

    if (tagInfo.isComment || tagInfo.isSkipped) {
      pos = tagInfo.end;
      continue;
    }

    if (tagInfo.tagName.toLowerCase() === lowerTagName) {
      if (tagInfo.isClosing) {
        stack--;
        if (stack === 0) {
          return {
            start: nextLt,
            end: tagInfo.end,
            tagName: tagInfo.tagName,
            tagNameStart: tagInfo.tagNameStart,
            tagNameEnd: tagInfo.tagNameEnd
          };
        }
      } else if (!tagInfo.isSelfClosing && !SELF_CLOSING_TAGS.has(tagInfo.tagName.toLowerCase())) {
        stack++;
      }
    }

    pos = tagInfo.end;
  }

  return null;
}

function findMatchingOpeningTag(content, closeTagStart, tagName, scanLimit) {
  if (scanLimit === undefined) scanLimit = SCAN_CONFIG.BACKWARD_LIMIT;

  const lowerTagName = tagName.toLowerCase();

  if (SELF_CLOSING_TAGS.has(lowerTagName)) {
    return null;
  }

  const tags = [];
  const scanStart = Math.max(0, closeTagStart - scanLimit);

  let pos = scanStart;
  while (pos < closeTagStart) {
    const ltPos = content.indexOf('<', pos);
    if (ltPos === -1 || ltPos >= closeTagStart) break;

    if (isInRawTextBlock(content, ltPos)) {
      const gtPos = content.indexOf('>', ltPos);
      if (gtPos === -1) break;
      pos = gtPos + 1;
      continue;
    }

    const tagInfo = parseTagAt(content, ltPos);
    if (tagInfo && !tagInfo.isComment && !tagInfo.isSkipped) {
      if (tagInfo.tagName.toLowerCase() === lowerTagName) {
        tags.push(tagInfo);
      }
    }

    if (tagInfo) {
      pos = tagInfo.end;
    } else {
      pos = ltPos + 1;
    }
  }

  let stack = 1;
  for (let i = tags.length - 1; i >= 0; i--) {
    const tag = tags[i];

    if (tag.isSelfClosing || SELF_CLOSING_TAGS.has(tag.tagName.toLowerCase())) {
      continue;
    }

    if (tag.isClosing) {
      stack++;
    } else {
      stack--;
      if (stack === 0) {
        return {
          start: tag.start,
          end: tag.end,
          tagName: tag.tagName,
          tagNameStart: tag.tagNameStart,
          tagNameEnd: tag.tagNameEnd
        };
      }
    }
  }

  return null;
}

function shouldProcessTag(content, offset, language) {
  if (isInRawTextBlock(content, offset)) {
    return false;
  }

  if (language === 'jsx' || language === 'tsx') {
    if (isInJSXExpression(content, offset)) {
      return false;
    }
  }

  return true;
}

export { findMatchingClosingTag, findMatchingOpeningTag, shouldProcessTag, SCAN_CONFIG };
