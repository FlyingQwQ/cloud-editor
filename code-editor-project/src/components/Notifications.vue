<template>
  <div class="notifications-container">
    <TransitionGroup name="notification">
      <div
        v-for="notification in notifications"
        :key="notification.id"
        class="notification"
        :class="[notification.severity, { 'has-progress': notification.progress !== null }]"
      >
        <div class="notification-icon">
          <span v-html="getIcon(notification.severity)"></span>
        </div>
        <div class="notification-content">
          <div class="notification-header">
            <span v-if="notification.source" class="notification-source">{{ notification.source }}</span>
          </div>
          <span class="notification-message">{{ notification.message }}</span>
          <div v-if="notification.progress !== null" class="notification-progress">
            <div class="progress-bar" :style="{ width: notification.progress + '%' }"></div>
          </div>
          <div v-if="notification.actions.length" class="notification-actions">
            <button
              v-for="(action, index) in notification.actions"
              :key="index"
              class="notification-action"
              @click="handleAction(notification, action)"
            >
              {{ action.label }}
            </button>
          </div>
        </div>
        <button
          v-if="notification.closable"
          class="notification-close"
          @click="close(notification)"
          title="Close"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<script>
import { NotificationRegistry, NotificationSeverity } from '../extensions/registries/NotificationRegistry';
import { CommandRegistry } from '../extensions/registries/CommandRegistry';

export default {
  name: 'Notifications',

  data() {
    return {
      notifications: []
    };
  },

  created() {
    // Load initial notifications
    this.notifications = NotificationRegistry.getNotifications();

    // Listen for notification changes
    NotificationRegistry.onDidAddNotification((notification) => {
      this.notifications = NotificationRegistry.getNotifications();
    });

    NotificationRegistry.onDidRemoveNotification(() => {
      this.notifications = NotificationRegistry.getNotifications();
    });
  },

  methods: {
    getIcon(severity) {
      const icons = {
        [NotificationSeverity.Info]: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
        [NotificationSeverity.Warning]: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        [NotificationSeverity.Error]: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        [NotificationSeverity.Progress]: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>'
      };
      return icons[severity] || icons[NotificationSeverity.Info];
    },

    handleAction(notification, action) {
      if (action.command) {
        const args = action.arguments || [];
        CommandRegistry.executeCommand(action.command, ...args);
      }
      if (action.closeOnClick !== false) {
        this.close(notification);
      }
    },

    close(notification) {
      NotificationRegistry.close(notification.id);
    }
  }
};
</script>

<style scoped>
.notifications-container {
  position: fixed;
  bottom: 32px;
  right: 16px;
  z-index: 10000;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 400px;
  pointer-events: none;
}

.notification {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 16px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  pointer-events: auto;
  min-width: 280px;
  max-width: 400px;
  margin-bottom: 10px;
}

.notification.info {
  border-left: 3px solid var(--accent-info, #61afef);
}

.notification.warning {
  border-left: 3px solid var(--accent-warning, #e5c07b);
}

.notification.error {
  border-left: 3px solid var(--accent-error, #e06c75);
}

.notification.progress {
  border-left: 3px solid var(--accent-primary);
}

.notification-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
}

.notification.info .notification-icon {
  color: var(--accent-info, #61afef);
}

.notification.warning .notification-icon {
  color: var(--accent-warning, #e5c07b);
}

.notification.error .notification-icon {
  color: var(--accent-error, #e06c75);
}

.notification.progress .notification-icon {
  color: var(--accent-primary);
}

.notification-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.notification-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.notification-source {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.notification-message {
  font-size: 13px;
  color: var(--text-primary);
  line-height: 1.4;
  word-wrap: break-word;
}

.notification-progress {
  height: 3px;
  background: var(--bg-tertiary);
  border-radius: 2px;
  overflow: hidden;
  margin-top: 4px;
}

.notification-progress .progress-bar {
  height: 100%;
  background: var(--accent-primary);
  transition: width 0.2s ease;
}

.notification-actions {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.notification-action {
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 500;
  color: var(--accent-primary);
  background: transparent;
  border: 1px solid var(--border-secondary);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.notification-action:hover {
  background: var(--bg-hover);
  border-color: var(--accent-primary);
}

.notification-close {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.15s ease;
}

.notification-close:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

/* Transition animations */
.notification-enter-active,
.notification-leave-active {
  transition: all 0.3s ease;
}

.notification-enter-from {
  opacity: 0;
  transform: translateX(100%);
}

.notification-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
</style>