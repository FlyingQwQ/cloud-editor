/**
 * Bridge between ExtensionAPI terminal methods and TerminalPanel component.
 * TerminalPanel registers itself on mount so the API can call its methods.
 */

let terminalPanel = null;
const outputCallbacks = new Map(); // terminalId -> Set<callback>

export const terminalBridge = {
  setPanel(panel) {
    terminalPanel = panel;
  },

  clearPanel() {
    terminalPanel = null;
    outputCallbacks.clear();
  },

  getTerminals() {
    if (!terminalPanel) return [];
    return terminalPanel.getTerminalList();
  },

  getTerminalLogs(terminalId) {
    if (!terminalPanel) return '';
    return terminalPanel.getTerminalLogs(terminalId);
  },

  onTerminalOutput(terminalId, callback) {
    if (!outputCallbacks.has(terminalId)) {
      outputCallbacks.set(terminalId, new Set());
    }
    outputCallbacks.get(terminalId).add(callback);
    return () => {
      const cbs = outputCallbacks.get(terminalId);
      if (cbs) cbs.delete(callback);
    };
  },

  notifyOutput(terminalId, data) {
    const cbs = outputCallbacks.get(terminalId);
    if (cbs) {
      cbs.forEach(cb => {
        try { cb(data); } catch (e) { /* ignore */ }
      });
    }
  },

  sendCommand(terminalId, command) {
    if (!terminalPanel) return;
    terminalPanel.sendCommand(terminalId, command);
  }
};
