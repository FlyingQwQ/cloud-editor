export default class TerminalService {
  constructor() {
    this.ws = null;
    this.sessionId = null;
    this.onOutput = null;
    this.onReady = null;
    this.onHistory = null;
    this.onClose = null;
    this.onError = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  getToken() {
    return localStorage.getItem('authToken');
  }

  connect(cwd) {
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = 'localhost';
      const port = '2026';

      let url = `${protocol}//${host}:${port}/ws/terminal`;
      const token = this.getToken();

      // Add token to URL params
      if (token) {
        url += `?token=${encodeURIComponent(token)}`;
      }
      if (cwd) {
        url += `${token ? '&' : '?'}cwd=${encodeURIComponent(cwd)}`;
      }

      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log('Terminal WebSocket connected');
        this.reconnectAttempts = 0;

        this.send({
          type: 'init',
          cols: 80,
          rows: 24
        });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('WebSocket message received:', data.type, data.type === 'output' ? `(${data.data?.length || 0} bytes)` : '');

          switch (data.type) {
            case 'ready':
              this.sessionId = data.sessionId;
              if (this.onReady) {
                this.onReady(data.sessionId, data.cwd, data.history, data.name);
              }
              resolve(data);
              break;
            case 'output':
              if (this.onOutput) {
                this.onOutput(data.data);
              }
              break;
            case 'history':
              if (this.onHistory) {
                this.onHistory(data.data);
              }
              break;
            case 'exit':
              if (this.onClose) {
                this.onClose({ code: data.code });
              }
              break;
            case 'error':
              console.error('Terminal error:', data.message);
              if (this.onError) {
                this.onError(data.message);
              }
              reject(new Error(data.message));
              break;
          }
        } catch (e) {
          console.error('Error parsing terminal message:', e);
        }
      };

      this.ws.onclose = (event) => {
        console.log('Terminal WebSocket closed:', event.code, event.reason);
        if (this.onClose) {
          this.onClose(event);
        }
      };

      this.ws.onerror = (error) => {
        console.error('Terminal WebSocket error:', error);
        reject(error);
      };
    });
  }

  // 恢复会话
  restore(sessionId, cwd) {
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = 'localhost';
      const port = '2026';

      let url = `${protocol}//${host}:${port}/ws/terminal`;
      const token = this.getToken();

      // Add token to URL params
      if (token) {
        url += `?token=${encodeURIComponent(token)}`;
      }
      if (cwd) {
        url += `${token ? '&' : '?'}cwd=${encodeURIComponent(cwd)}`;
      }

      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        console.log('Terminal WebSocket connected for restore');
        this.send({
          type: 'restore',
          sessionId: sessionId,
          cols: 80,
          rows: 24
        });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('WebSocket message received (restore):', data.type, data.type === 'output' ? `(${data.data?.length || 0} bytes)` : '');

          switch (data.type) {
            case 'ready':
              this.sessionId = data.sessionId;
              if (this.onReady) {
                this.onReady(data.sessionId, data.cwd, data.history, data.name);
              }
              resolve(data);
              break;
            case 'output':
              if (this.onOutput) {
                this.onOutput(data.data);
              }
              break;
            case 'history':
              if (this.onHistory) {
                this.onHistory(data.data);
              }
              break;
            case 'exit':
              if (this.onClose) {
                this.onClose({ code: data.code });
              }
              break;
            case 'error':
              console.error('Terminal error:', data.message);
              if (this.onError) {
                this.onError(data.message);
              }
              reject(new Error(data.message));
              break;
          }
        } catch (e) {
          console.error('Error parsing terminal message:', e);
        }
      };

      this.ws.onclose = (event) => {
        console.log('Terminal WebSocket closed:', event.code, event.reason);
        if (this.onClose) {
          this.onClose(event);
        }
      };

      this.ws.onerror = (error) => {
        console.error('Terminal WebSocket error:', error);
        reject(error);
      };
    });
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  input(data) {
    this.send({ type: 'input', data });
  }

  resize(cols, rows) {
    this.send({ type: 'resize', cols, rows });
  }

  // 隐藏终端（保留历史）
  hide() {
    this.send({ type: 'hide' });
  }

  // 关闭终端（删除历史）
  close() {
    this.send({ type: 'close' });
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.sessionId = null;
  }

  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}