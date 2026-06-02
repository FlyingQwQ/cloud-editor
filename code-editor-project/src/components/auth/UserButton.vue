<template>
  <div class="user-button" :title="userDisplayName" @click="handleClick">
    <div class="user-avatar" v-if="userAvatar">
      <img :src="userAvatar" alt="avatar" />
    </div>
    <div class="user-avatar-default" v-else>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M20 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    </div>
  </div>
</template>

<script>
import { mapGetters } from 'vuex';

export default {
  name: 'UserButton',
  computed: {
    ...mapGetters('auth', ['isLoggedIn', 'userDisplayName', 'userAvatar'])
  },
  methods: {
    handleClick() {
      this.$emit('click');
    }
  }
};
</script>

<style scoped>
.user-button {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
}

.user-button:hover {
  background: var(--bg-hover);
}

.user-avatar, .user-avatar-default {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-hover);
  color: var(--text-secondary);
  overflow: hidden;
}

.user-button:hover .user-avatar-default {
  background: var(--bg-active);
  color: var(--text-primary);
}

.user-avatar img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}
</style>
