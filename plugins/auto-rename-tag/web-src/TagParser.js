/**
 * TagParser - 状态机标签解析器
 * 使用状态机正确解析 HTML/Vue/JSX 标签，处理属性中的特殊字符
 */

const SELF_CLOSING_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr',
  'img', 'input', 'keygen', 'link', 'meta',
  'param', 'source', 'track', 'wbr'
]);

const RAW_TEXT_TAGS = new Set(['script', 'style', 'textarea', 'title', 'xmp', 'noscript']);

const State = {
  DATA: 0,
  TAG_OPEN: 1,
  TAG_OPEN_BANG: 2,
  TAG_OPEN_BANG_HYPHEN: 3,
  COMMENT: 4,
  COMMENT_END: 5,
  COMMENT_END_BANG: 6,
  TAG_CLOSE: 7,
  TAG_NAME: 8,
  BEFORE_ATTR: 9,
  ATTR_NAME: 10,
  ATTR_VALUE_START: 11,
  ATTR_VALUE_DQ: 12,
  ATTR_VALUE_SQ: 13,
  ATTR_VALUE_UQ: 14,
  SELF_CLOSE: 15,
  DONE: 16
};

function isTagNameChar(char) {
  return (char >= 'a' && char <= 'z') ||
         (char >= 'A' && char <= 'Z') ||
         (char >= '0' && char <= '9') ||
         char === '-' || char === '_' || char === '.';
}

function isWhitespace(char) {
  return char === ' ' || char === '\t' || char === '\n' || char === '\r' || char === '\f';
}

function parseTagAt(content, offset) {
  if (offset < 0 || offset >= content.length || content[offset] !== '<') {
    return null;
  }

  let state = State.TAG_OPEN;
  let tagName = '';
  let isClosing = false;
  let isSelfClosing = false;
  let tagStart = offset;
  let tagNameStart = -1;
  let i = offset + 1;

  while (i <= content.length && state !== State.DONE) {
    const char = content[i] || '';

    switch (state) {
      case State.TAG_OPEN:
        if (char === '/') {
          isClosing = true;
          state = State.TAG_CLOSE;
          i++;
        } else if (isTagNameChar(char)) {
          tagNameStart = i;
          tagName += char;
          state = State.TAG_NAME;
          i++;
        } else if (char === '!') {
          state = State.TAG_OPEN_BANG;
          i++;
        } else {
          return null;
        }
        break;

      case State.TAG_OPEN_BANG:
        if (char === '-') {
          state = State.TAG_OPEN_BANG_HYPHEN;
          i++;
        } else if (char === '[') {
          return skipCDATA(content, i);
        } else {
          return skipToGt(content, tagStart, i);
        }
        break;

      case State.TAG_OPEN_BANG_HYPHEN:
        if (char === '-') {
          return skipComment(content, tagStart, i + 1);
        } else {
          return null;
        }
        break;

      case State.TAG_CLOSE:
        if (isTagNameChar(char)) {
          tagNameStart = i;
          tagName += char;
          state = State.TAG_NAME;
          i++;
        } else {
          return null;
        }
        break;

      case State.TAG_NAME:
        if (isTagNameChar(char)) {
          tagName += char;
          i++;
        } else if (isWhitespace(char)) {
          state = State.BEFORE_ATTR;
          i++;
        } else if (char === '>') {
          i++;
          state = State.DONE;
        } else if (char === '/') {
          state = State.SELF_CLOSE;
          i++;
        } else {
          state = State.BEFORE_ATTR;
          i++;
        }
        break;

      case State.BEFORE_ATTR:
        if (char === '>') {
          i++;
          state = State.DONE;
        } else if (char === '/') {
          state = State.SELF_CLOSE;
          i++;
        } else if (char === '"' || char === "'") {
          state = char === '"' ? State.ATTR_VALUE_DQ : State.ATTR_VALUE_SQ;
          i++;
        } else if (char === '=') {
          state = State.ATTR_VALUE_START;
          i++;
        } else if (!isWhitespace(char)) {
          state = State.ATTR_NAME;
          i++;
        } else {
          i++;
        }
        break;

      case State.ATTR_NAME:
        if (char === '=') {
          state = State.ATTR_VALUE_START;
          i++;
        } else if (char === '>') {
          i++;
          state = State.DONE;
        } else if (char === '/') {
          state = State.SELF_CLOSE;
          i++;
        } else if (isWhitespace(char)) {
          state = State.BEFORE_ATTR;
          i++;
        } else {
          i++;
        }
        break;

      case State.ATTR_VALUE_START:
        if (char === '"') {
          state = State.ATTR_VALUE_DQ;
          i++;
        } else if (char === "'") {
          state = State.ATTR_VALUE_SQ;
          i++;
        } else if (!isWhitespace(char)) {
          state = State.ATTR_VALUE_UQ;
          i++;
        } else {
          i++;
        }
        break;

      case State.ATTR_VALUE_DQ:
        if (char === '"') {
          state = State.BEFORE_ATTR;
          i++;
        } else {
          i++;
        }
        break;

      case State.ATTR_VALUE_SQ:
        if (char === "'") {
          state = State.BEFORE_ATTR;
          i++;
        } else {
          i++;
        }
        break;

      case State.ATTR_VALUE_UQ:
        if (char === '>') {
          i++;
          state = State.DONE;
        } else if (isWhitespace(char)) {
          state = State.BEFORE_ATTR;
          i++;
        } else {
          i++;
        }
        break;

      case State.SELF_CLOSE:
        if (char === '>') {
          isSelfClosing = true;
          i++;
          state = State.DONE;
        } else {
          i++;
        }
        break;

      default:
        i++;
    }
  }

  const tagNameEnd = tagNameStart + tagName.length;
  const isIncomplete = state !== State.DONE;

  if (!isSelfClosing && SELF_CLOSING_TAGS.has(tagName.toLowerCase())) {
    isSelfClosing = true;
  }

  return {
    tagName,
    isClosing,
    isSelfClosing,
    start: tagStart,
    end: i,
    tagNameStart,
    tagNameEnd,
    isIncomplete
  };
}

function skipComment(content, tagStart, pos) {
  let i = pos;
  let dashCount = 0;

  while (i < content.length) {
    const char = content[i];
    if (char === '-') {
      dashCount++;
    } else if (char === '>' && dashCount >= 2) {
      return {
        tagName: '',
        isClosing: false,
        isSelfClosing: true,
        start: tagStart,
        end: i + 1,
        tagNameStart: -1,
        tagNameEnd: -1,
        isIncomplete: false,
        isComment: true
      };
    } else {
      dashCount = 0;
    }
    i++;
  }

  return null;
}

function skipCDATA(content, pos) {
  let i = pos;
  while (i < content.length) {
    if (content[i] === ']' && content.substr(i, 3) === ']]>') {
      return { skipped: true, end: i + 3 };
    }
    i++;
  }
  return null;
}

function skipToGt(content, tagStart, pos) {
  let i = pos;
  while (i < content.length) {
    if (content[i] === '>') {
      return {
        tagName: '',
        isClosing: false,
        isSelfClosing: true,
        start: tagStart,
        end: i + 1,
        tagNameStart: -1,
        tagNameEnd: -1,
        isIncomplete: false,
        isSkipped: true
      };
    }
    i++;
  }
  return null;
}

function findTagAtCursor(content, cursorOffset, isDeleteOp) {
  if (isDeleteOp === undefined) isDeleteOp = false;

  let tagStart = -1;
  let i = cursorOffset;
  const searchStart = Math.max(0, cursorOffset - 200);

  if (isDeleteOp && i > 0) {
    i = cursorOffset - 1;
  }

  while (i >= searchStart) {
    if (content[i] === '>') {
      return null;
    }
    if (content[i] === '<') {
      tagStart = i;
      break;
    }
    i--;
  }

  if (tagStart === -1) {
    return null;
  }

  const tagInfo = parseTagAt(content, tagStart);
  if (!tagInfo || tagInfo.isComment || tagInfo.isSkipped) {
    return null;
  }

  if (tagInfo.tagNameStart === -1) {
    return null;
  }

  const inTagNameRange = cursorOffset >= tagInfo.tagNameStart && cursorOffset <= tagInfo.tagNameEnd + 1;

  if (!inTagNameRange) {
    return null;
  }

  return tagInfo;
}

function isInRawTextBlock(content, offset) {
  let pos = offset;
  const searchStart = Math.max(0, offset - 10000);

  while (pos >= searchStart) {
    if (content[pos] === '<') {
      const tagInfo = parseTagAt(content, pos);
      if (tagInfo && !tagInfo.isClosing && !tagInfo.isSelfClosing) {
        const tagName = tagInfo.tagName.toLowerCase();
        if (RAW_TEXT_TAGS.has(tagName)) {
          const closeTagPattern = new RegExp('</' + tagName + '[^>]*>', 'gi');
          const afterBlock = content.substring(tagInfo.end, offset);
          if (!closeTagPattern.test(afterBlock)) {
            return true;
          }
        }
      }
      if (tagInfo) {
        pos = tagInfo.start - 1;
      } else {
        pos--;
      }
    } else {
      pos--;
    }
  }

  return false;
}

function isInJSXExpression(content, offset) {
  let braceDepth = 0;
  let pos = offset - 1;

  while (pos >= 0) {
    const char = content[pos];
    if (char === '}') {
      braceDepth++;
    } else if (char === '{') {
      braceDepth--;
      if (braceDepth < 0) {
        return true;
      }
    } else if (char === '>' && braceDepth === 0) {
      break;
    } else if (char === '<' && braceDepth === 0) {
      break;
    }
    pos--;
  }

  return false;
}

export { SELF_CLOSING_TAGS, RAW_TEXT_TAGS, parseTagAt, findTagAtCursor, isInRawTextBlock, isInJSXExpression };
