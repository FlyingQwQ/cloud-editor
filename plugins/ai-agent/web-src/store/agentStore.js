/**
 * AI Agent Vuex Store Module (Plugin version)
 *
 * Adapted from the built-in extension version.
 * Uses window.__pluginSandbox.httpApi for backend communication
 * instead of importing from ../../services/api.
 */

// Get the HTTP API client from the host sandbox
function getHttpApi() {
  const sandbox = window.__pluginSandbox || {};
  return sandbox.httpApi || null;
}

// Retry configuration
const MAX_RETRIES = 10;
const FAST_RETRY_DELAY = 2000;
const SLOW_RETRY_DELAY = 30000;

function isRetryableError(error) {
  const errorStr = error.message || error.error || String(error);
  const retryablePatterns = [
    /NotEnoughCvError/i,
    /rate.*limit/i,
    /too.*many.*requests/i,
    /service.*unavailable/i,
    /timeout/i,
    /ECONNRESET/i,
    /ETIMEDOUT/i,
    /5\d{2}/,
    /code:\s*\d{5}/i
  ];
  return retryablePatterns.some(pattern => pattern.test(errorStr));
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function createAgentStore() {
  return {
    namespaced: true,

    state: {
      sessions: [],
      currentSessionId: null,
      messages: {},
      isLoading: false,
      isLoadingSession: false,
      projectContext: null,
      editHistory: [],
      error: null,
      toolExecuting: null,
      retryCount: 0,
      lastUserMessage: null,
      abortController: null,
      thinkingMessage: null
    },

    getters: {
      currentSession: state => {
        const sessions = state.sessions || [];
        return sessions.find(s => s.id === state.currentSessionId);
      },

      currentMessages: state => {
        return state.messages[state.currentSessionId] || [];
      },

      hasMessages: state => {
        return (state.messages[state.currentSessionId] || []).length > 0;
      }
    },

    mutations: {
      SET_SESSIONS(state, sessions) {
        state.sessions = sessions;
      },
      SET_CURRENT_SESSION(state, sessionId) {
        state.currentSessionId = sessionId;
      },
      SET_MESSAGES(state, { sessionId, messages }) {
        state.messages = { ...state.messages, [sessionId]: [...messages] };
      },
      ADD_MESSAGE(state, { sessionId, message }) {
        if (!state.messages[sessionId]) {
          state.messages = { ...state.messages, [sessionId]: [] };
        }
        state.messages = {
          ...state.messages,
          [sessionId]: [...state.messages[sessionId], { ...message }]
        };
      },
      UPDATE_MESSAGE(state, { sessionId, messageId, updates }) {
        const messages = state.messages[sessionId];
        if (messages) {
          const newMessages = messages.map(msg => {
            if (msg.id === messageId) {
              return { ...msg, ...updates };
            }
            return msg;
          });
          state.messages = { ...state.messages, [sessionId]: newMessages };
        }
      },
      SET_LOADING(state, loading) {
        state.isLoading = loading;
      },
      SET_LOADING_SESSION(state, loading) {
        state.isLoadingSession = loading;
      },
      SET_PROJECT_CONTEXT(state, context) {
        state.projectContext = context;
      },
      SET_EDIT_HISTORY(state, history) {
        state.editHistory = history;
      },
      ADD_EDIT_RECORD(state, record) {
        state.editHistory.push(record);
      },
      SET_ERROR(state, error) {
        state.error = error;
      },
      SET_TOOL_EXECUTING(state, toolName) {
        state.toolExecuting = toolName;
      },
      SET_RETRY_COUNT(state, count) {
        state.retryCount = count;
      },
      SET_LAST_USER_MESSAGE(state, message) {
        state.lastUserMessage = message;
      },
      SET_ABORT_CONTROLLER(state, controller) {
        state.abortController = controller;
      },
      CLEAR_SESSION_MESSAGES(state, sessionId) {
        state.messages = { ...state.messages, [sessionId]: [] };
      },
      REMOVE_LAST_MESSAGE(state, sessionId) {
        const messages = state.messages[sessionId];
        if (messages && messages.length > 0) {
          state.messages = {
            ...state.messages,
            [sessionId]: messages.slice(0, -1)
          };
        }
      },
      SET_THINKING_MESSAGE(state, message) {
        state.thinkingMessage = message;
      },
      CLEAR_THINKING_MESSAGE(state) {
        state.thinkingMessage = null;
      },
      MARK_THINKING_DONE(state) {
        if (state.thinkingMessage) {
          state.thinkingMessage = { ...state.thinkingMessage, isDone: true };
        }
      }
    },

    actions: {
      async initialize({ commit, dispatch, rootGetters }) {
        const projectPath = rootGetters && rootGetters.rootPath ? rootGetters.rootPath : null;
        if (projectPath) {
          commit('SET_PROJECT_CONTEXT', { projectPath });
        }
        await dispatch('loadSessions');
      },

      async loadSessions({ commit }) {
        const httpApi = getHttpApi();
        if (!httpApi) {
          console.warn('No HTTP API available for agent sessions');
          return;
        }
        try {
          const sessions = await httpApi.get('/agent/sessions');
          commit('SET_SESSIONS', sessions);
        } catch (error) {
          console.error('Failed to load sessions:', error);
        }
      },

      async createSession({ commit, state, rootGetters }) {
        const httpApi = getHttpApi();
        if (!httpApi) return;
        try {
          const projectPath = rootGetters && rootGetters.rootPath ? rootGetters.rootPath : null;
          const session = await httpApi.post('/agent/sessions', { projectPath });
          const sessions = state.sessions || [];
          commit('SET_SESSIONS', [session, ...sessions]);
          commit('SET_CURRENT_SESSION', session.id);
          commit('SET_MESSAGES', { sessionId: session.id, messages: [] });
          if (projectPath) {
            commit('SET_PROJECT_CONTEXT', { projectPath });
          }
        } catch (error) {
          console.error('Failed to create session:', error);
          commit('SET_ERROR', 'Failed to create session');
        }
      },

      async selectSession({ commit, state }, sessionId) {
        const httpApi = getHttpApi();
        commit('SET_CURRENT_SESSION', sessionId);

        const session = state.sessions.find(s => s.id === sessionId);
        if (session && session.projectPath) {
          commit('SET_PROJECT_CONTEXT', { projectPath: session.projectPath });
        }

        if (!state.messages[sessionId]) {
          commit('SET_LOADING_SESSION', true);
          try {
            const messages = await httpApi.get(`/agent/sessions/${sessionId}/messages`);
            const processedMessages = [];
            const toolResultMap = new Map();

            for (const msg of messages) {
              if (msg.isToolResult === true && msg.toolCallId) {
                toolResultMap.set(msg.toolCallId, {
                  content: msg.content,
                  isError: msg.isError || false
                });
              }
            }

            for (const msg of messages) {
              if (msg.isToolResult === true) {
                continue;
              } else if (msg.toolCalls && msg.toolCalls.length > 0) {
                try {
                  const toolCallsData = typeof msg.toolCalls === 'string'
                    ? JSON.parse(msg.toolCalls)
                    : msg.toolCalls;
                  const toolCallsArray = Array.isArray(toolCallsData) ? toolCallsData : [toolCallsData];

                  for (const tc of toolCallsArray) {
                    const toolUseId = tc.id || msg.id;
                    const toolResult = toolResultMap.get(toolUseId);

                    processedMessages.push({
                      id: toolUseId,
                      sessionId: msg.sessionId,
                      role: 'tool_use',
                      toolName: tc.name,
                      toolInput: tc.input,
                      content: '',
                      resultContent: toolResult ? toolResult.content : null,
                      isError: toolResult ? toolResult.isError : false,
                      createdAt: msg.createdAt
                    });
                  }
                } catch (e) {
                  console.warn('Failed to parse toolCalls:', e);
                  processedMessages.push(msg);
                }
              } else if (msg.role === 'assistant' && msg.content) {
                processedMessages.push(msg);
              } else if (msg.role === 'user' && !msg.isToolResult) {
                processedMessages.push(msg);
              }
            }

            commit('SET_MESSAGES', { sessionId, messages: processedMessages });
          } catch (error) {
            console.error('Failed to load messages:', error);
          } finally {
            commit('SET_LOADING_SESSION', false);
          }
        }
      },

      async sendMessage({ commit, state, rootGetters, dispatch }, content) {
        if (!content || !content.trim()) return;

        let sessionId = state.currentSessionId;

        let projectPath = state.projectContext?.projectPath;
        if (!projectPath && rootGetters && rootGetters.rootPath) {
          projectPath = rootGetters.rootPath;
        }

        const httpApi = getHttpApi();
        if (!httpApi) return;

        if (!sessionId) {
          try {
            const session = await httpApi.post('/agent/sessions', { projectPath });
            const sessions = state.sessions || [];
            commit('SET_SESSIONS', [session, ...sessions]);
            sessionId = session.id;
            commit('SET_CURRENT_SESSION', sessionId);
            if (projectPath) {
              commit('SET_PROJECT_CONTEXT', { projectPath });
            }
          } catch (error) {
            console.error('Failed to create session:', error);
            commit('SET_ERROR', 'Failed to create session');
            return;
          }
        }

        commit('SET_LAST_USER_MESSAGE', content);

        const userMessageId = Date.now().toString();
        commit('ADD_MESSAGE', {
          sessionId,
          message: {
            id: userMessageId,
            sessionId,
            role: 'user',
            content,
            createdAt: Date.now()
          }
        });

        commit('SET_LOADING', true);
        commit('SET_ERROR', null);
        commit('SET_RETRY_COUNT', 0);
        commit('CLEAR_THINKING_MESSAGE');

        const abortController = new AbortController();
        commit('SET_ABORT_CONTROLLER', abortController);

        const assistantMessageId = (Date.now() + 1).toString();
        commit('ADD_MESSAGE', {
          sessionId,
          message: {
            id: assistantMessageId,
            sessionId,
            role: 'assistant',
            content: '',
            createdAt: Date.now()
          }
        });

        await dispatch('executeChatRequest', {
          sessionId,
          content,
          assistantMessageId
        });
      },

      async executeChatRequest({ commit, state, rootGetters, dispatch }, { sessionId, content, assistantMessageId, retryAttempt = 0 }) {
        let projectPath = state.projectContext?.projectPath;
        if (!projectPath && rootGetters && rootGetters.rootPath) {
          projectPath = rootGetters.rootPath;
        }
        let assistantContent = '';

        try {
          const token = localStorage.getItem('authToken');

          const response = await fetch(`http://localhost:2026/api/agent/chat`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token || ''
            },
            body: JSON.stringify({
              sessionId,
              content,
              projectPath
            }),
            signal: state.abortController?.signal
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Request failed: ${response.status} - ${errorText}`);
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (line.startsWith('data:')) {
                try {
                  const jsonStr = line.substring(5).trim();
                  if (!jsonStr) continue;
                  const data = JSON.parse(jsonStr);

                  if (data.type === 'message') {
                    assistantContent += data.data;

                    const thinkingMatch = assistantContent.match(/<think>([\s\S]*?)<\/think>/);
                    if (thinkingMatch) {
                      dispatch('updateThinking', thinkingMatch[1].trim());
                      const displayContent = assistantContent.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
                      commit('UPDATE_MESSAGE', {
                        sessionId,
                        messageId: assistantMessageId,
                        updates: { content: displayContent }
                      });
                    } else {
                      commit('UPDATE_MESSAGE', {
                        sessionId,
                        messageId: assistantMessageId,
                        updates: { content: assistantContent }
                      });
                    }
                  } else if (data.type === 'thinking') {
                    dispatch('updateThinking', data.data);
                  } else if (data.type === 'tool_use') {
                    const toolCallData = data.data;
                    const uniqueId = `${toolCallData.id || 'tool'}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                    commit('ADD_MESSAGE', {
                      sessionId,
                      message: {
                        id: uniqueId,
                        toolUseId: toolCallData.id,
                        sessionId,
                        role: 'tool_use',
                        toolName: toolCallData.name,
                        toolInput: toolCallData.input,
                        content: '',
                        createdAt: Date.now()
                      }
                    });
                  } else if (data.type === 'tool_executing') {
                    commit('SET_TOOL_EXECUTING', data.data);
                  } else if (data.type === 'tool_result') {
                    commit('SET_TOOL_EXECUTING', null);
                    const toolResultData = data.data;
                    const messages = state.messages[sessionId];
                    const targetMessage = messages?.find(m => m.toolUseId === toolResultData.toolUseId);

                    if (targetMessage) {
                      commit('UPDATE_MESSAGE', {
                        sessionId,
                        messageId: targetMessage.id,
                        updates: {
                          resultContent: toolResultData.content,
                          isError: toolResultData.isError || false
                        }
                      });
                    }

                    const newAssistantId = (Date.now() + 1).toString();
                    commit('ADD_MESSAGE', {
                      sessionId,
                      message: {
                        id: newAssistantId,
                        sessionId,
                        role: 'assistant',
                        content: '',
                        createdAt: Date.now()
                      }
                    });
                    assistantMessageId = newAssistantId;
                    assistantContent = '';
                  } else if (data.type === 'error') {
                    if (isRetryableError(data) && retryAttempt < MAX_RETRIES) {
                      commit('UPDATE_MESSAGE', {
                        sessionId,
                        messageId: assistantMessageId,
                        updates: {
                          content: '',
                          isError: true,
                          errorMessage: data.error || data.data,
                          canRetry: true,
                          retryAttempt: retryAttempt + 1
                        }
                      });
                      await dispatch('handleRetry', {
                        sessionId,
                        content,
                        assistantMessageId,
                        retryAttempt: retryAttempt + 1
                      });
                      return;
                    } else {
                      commit('UPDATE_MESSAGE', {
                        sessionId,
                        messageId: assistantMessageId,
                        updates: {
                          content: '',
                          isError: true,
                          errorMessage: data.error || data.data,
                          canRetry: retryAttempt < MAX_RETRIES,
                          retryAttempt: retryAttempt + 1
                        }
                      });
                    }
                  } else if (data.type === 'done') {
                    dispatch('clearThinking');
                    const msgs = state.messages[sessionId];
                    if (msgs && msgs.length > 0) {
                      const lastMsg = msgs[msgs.length - 1];
                      if (lastMsg.role === 'assistant' && !lastMsg.content) {
                        commit('REMOVE_LAST_MESSAGE', sessionId);
                      }
                    }
                  }
                } catch (e) {
                  console.debug('Parse error:', e, line);
                }
              }
            }
          }

          // Handle remaining buffer
          if (buffer.startsWith('data:')) {
            try {
              const jsonStr = buffer.substring(5).trim();
              if (jsonStr) {
                const data = JSON.parse(jsonStr);
                if (data.type === 'message') {
                  assistantContent += data.data;
                  const thinkingMatch = assistantContent.match(/<think>([\s\S]*?)<\/think>/);
                  if (thinkingMatch) {
                    dispatch('updateThinking', thinkingMatch[1].trim());
                    const displayContent = assistantContent.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
                    commit('UPDATE_MESSAGE', {
                      sessionId,
                      messageId: assistantMessageId,
                      updates: { content: displayContent }
                    });
                  } else {
                    commit('UPDATE_MESSAGE', {
                      sessionId,
                      messageId: assistantMessageId,
                      updates: { content: assistantContent }
                    });
                  }
                } else if (data.type === 'done') {
                  dispatch('markThinkingDone');
                }
              }
            } catch (e) {
              console.debug('Final buffer parse error:', e);
            }
          }

          commit('SET_RETRY_COUNT', 0);

        } catch (error) {
          if (error.name === 'AbortError') {
            console.log('Request aborted by user');
            return;
          }

          console.error('Failed to send message:', error);

          if (isRetryableError(error) && retryAttempt < MAX_RETRIES) {
            commit('UPDATE_MESSAGE', {
              sessionId,
              messageId: assistantMessageId,
              updates: {
                content: '',
                isError: true,
                errorMessage: error.message,
                canRetry: true,
                retryAttempt: retryAttempt + 1
              }
            });
            await dispatch('handleRetry', {
              sessionId,
              content,
              assistantMessageId,
              retryAttempt: retryAttempt + 1
            });
          } else {
            commit('UPDATE_MESSAGE', {
              sessionId,
              messageId: assistantMessageId,
              updates: {
                content: '',
                isError: true,
                errorMessage: error.message,
                canRetry: retryAttempt < MAX_RETRIES,
                retryAttempt: retryAttempt + 1
              }
            });
            commit('SET_ERROR', 'Failed to send message: ' + error.message);
          }
        } finally {
          commit('SET_LOADING', false);
          commit('SET_TOOL_EXECUTING', null);
          commit('SET_ABORT_CONTROLLER', null);
          commit('CLEAR_THINKING_MESSAGE');
        }
      },

      stopGeneration({ commit, state }) {
        if (state.abortController) {
          state.abortController.abort();
          commit('SET_ABORT_CONTROLLER', null);
          commit('SET_LOADING', false);
          commit('SET_TOOL_EXECUTING', null);
          commit('SET_RETRY_COUNT', 0);
        }
      },

      async handleRetry({ commit, dispatch }, { sessionId, content, assistantMessageId, retryAttempt }) {
        commit('SET_RETRY_COUNT', retryAttempt);
        const delayMs = retryAttempt <= 5 ? FAST_RETRY_DELAY : SLOW_RETRY_DELAY;
        await delay(delayMs);
        await dispatch('executeChatRequest', {
          sessionId,
          content,
          assistantMessageId,
          retryAttempt
        });
      },

      async retryMessage({ commit, state, dispatch }, messageId) {
        const sessionId = state.currentSessionId;
        const messages = state.messages[sessionId] || [];
        const message = messages.find(m => m.id === messageId);

        if (!message || !message.canRetry) return;

        commit('UPDATE_MESSAGE', {
          sessionId,
          messageId,
          updates: {
            isError: false,
            errorMessage: null,
            content: ''
          }
        });

        commit('SET_LOADING', true);

        await dispatch('executeChatRequest', {
          sessionId,
          content: state.lastUserMessage,
          assistantMessageId: messageId,
          retryAttempt: message.retryAttempt || 0
        });
      },

      async clearCurrentSession({ commit, state }) {
        const httpApi = getHttpApi();
        if (!httpApi) return;
        const sessionId = state.currentSessionId;
        if (!sessionId) return;

        try {
          await httpApi.post(`/agent/sessions/${sessionId}/clear`);
          commit('CLEAR_SESSION_MESSAGES', sessionId);
        } catch (error) {
          console.error('Failed to clear session:', error);
          commit('SET_ERROR', 'Failed to clear session');
        }
      },

      async rollbackLastEdit({ commit, state }) {
        const httpApi = getHttpApi();
        if (!httpApi) return;
        const sessionId = state.currentSessionId;
        if (!sessionId) return;

        try {
          const result = await httpApi.post(`/agent/sessions/${sessionId}/rollback`);
          if (!result.success) {
            commit('SET_ERROR', 'Rollback failed');
          }
        } catch (error) {
          console.error('Failed to rollback:', error);
          commit('SET_ERROR', 'Failed to rollback');
        }
      },

      updateProjectContext({ commit, rootGetters }) {
        const projectPath = rootGetters && rootGetters.rootPath ? rootGetters.rootPath : null;
        if (projectPath) {
          commit('SET_PROJECT_CONTEXT', { projectPath });
        }
      },

      async deleteSession({ commit, state }, sessionId) {
        const httpApi = getHttpApi();
        if (!httpApi) return;
        try {
          await httpApi.delete(`/agent/sessions/${sessionId}`);
          const sessions = state.sessions || [];
          commit('SET_SESSIONS', sessions.filter(s => s.id !== sessionId));

          if (state.currentSessionId === sessionId) {
            commit('SET_CURRENT_SESSION', null);
          }

          const newMessages = { ...state.messages };
          delete newMessages[sessionId];
          state.messages = newMessages;
        } catch (error) {
          console.error('Failed to delete session:', error);
        }
      },

      updateThinking({ commit }, content) {
        commit('SET_THINKING_MESSAGE', {
          id: 'thinking-' + Date.now(),
          role: 'thinking',
          content: content,
          timestamp: Date.now()
        });
      },

      clearThinking({ commit }) {
        commit('CLEAR_THINKING_MESSAGE');
      },

      markThinkingDone({ commit }) {
        commit('MARK_THINKING_DONE');
      }
    }
  };
}