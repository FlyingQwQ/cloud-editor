/**
 * AgentService - WebSocket-based communication with the AI agent backend
 * (Plugin version - uses eventBus from sandbox instead of importing)
 */

export class AgentService {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
  }

  connect(sessionId) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      const wsUrl = `ws://localhost:2026/ws/agent?sessionId=${sessionId}`;
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('Agent WebSocket connected');
        this.reconnectAttempts = 0;
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (this.eventBus) {
            this.eventBus.$emit('agent:message', data);
          }
        } catch (e) {
          console.error('Failed to parse agent message:', e);
        }
      };

      this.ws.onclose = () => {
        console.log('Agent WebSocket closed');
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          setTimeout(() => this.connect(sessionId), this.reconnectDelay);
        }
      };

      this.ws.onerror = (error) => {
        console.error('Agent WebSocket error:', error);
      };
    } catch (e) {
      console.error('Failed to connect agent WebSocket:', e);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.reconnectAttempts = this.maxReconnectAttempts;
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}