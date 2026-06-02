/**
 * TagRenameSession - 编辑会话状态管理
 * 管理编辑会话状态，防止递归触发
 */

export class TagRenameSession {
  constructor() {
    this._appliedVersionIds = new Set();
    this._maxVersionIds = 50;
    this._ownEditDepth = 0;
    this._editingSessions = new Map();
  }

  shouldProcessChange(model) {
    if (this._ownEditDepth > 0) {
      return false;
    }

    const versionId = model.getAlternativeVersionId();

    if (this._appliedVersionIds.has(versionId)) {
      this._appliedVersionIds.delete(versionId);
      return false;
    }

    return true;
  }

  applyEdit(model, edit) {
    this._ownEditDepth++;
    try {
      model.pushEditOperations([], [edit], function() { return null; });
    } finally {
      this._ownEditDepth--;
    }

    const afterVersionId = model.getAlternativeVersionId();
    this._appliedVersionIds.add(afterVersionId);

    if (this._appliedVersionIds.size > this._maxVersionIds) {
      const toDelete = Array.from(this._appliedVersionIds).slice(0, 20);
      toDelete.forEach(function(id) { this._appliedVersionIds.delete(id); }.bind(this));
    }
  }

  getOriginalTagName(model, tagInfo, change, cursorOffset) {
    const modelUri = model.uri ? model.uri.toString() : 'default';
    const isClosing = tagInfo.isClosing;
    const currentTagName = tagInfo.tagName;

    const newText = change.text || '';
    const rangeLength = change.rangeLength || 0;
    const isInsert = rangeLength === 0 && newText.length > 0;
    const isDelete = newText === '' && rangeLength > 0;

    let session = this._editingSessions.get(modelUri);
    const hasSession = session && session.isClosing === isClosing;

    if (isInsert) {
      if (hasSession) {
        const nameBeforeEdit = session.lastTagName;
        session.lastTagName = currentTagName;
        return nameBeforeEdit;
      }

      const insertPos = cursorOffset - tagInfo.tagNameStart;
      if (insertPos >= 0 && insertPos <= currentTagName.length) {
        const before = currentTagName.substring(0, insertPos);
        const after = currentTagName.substring(insertPos + newText.length);
        const original = before + after;

        if (original.length > 0) {
          session = {
            originalTagName: original,
            isClosing: isClosing,
            lastTagName: currentTagName
          };
          this._editingSessions.set(modelUri, session);
          return original;
        }
      }
    }

    if (isDelete) {
      if (hasSession) {
        const nameBeforeEdit = session.lastTagName;
        session.lastTagName = currentTagName;
        return nameBeforeEdit;
      }
      return currentTagName;
    }

    if (hasSession) {
      const nameBeforeEdit = session.lastTagName;
      session.lastTagName = currentTagName;
      return nameBeforeEdit;
    }

    session = {
      originalTagName: currentTagName,
      isClosing: isClosing,
      lastTagName: currentTagName
    };
    this._editingSessions.set(modelUri, session);

    return currentTagName;
  }

  clearEditingTag(model) {
    const modelUri = model.uri ? model.uri.toString() : 'default';
    this._editingSessions.delete(modelUri);
  }

  dispose() {
    this._appliedVersionIds.clear();
    this._editingSessions.clear();
    this._ownEditDepth = 0;
  }
}
