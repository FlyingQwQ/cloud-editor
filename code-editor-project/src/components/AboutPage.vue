<template>
  <div class="about-page">
    <div class="about-header">
      <div class="logo-large">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
          <path d="M16 18l6-6-6-6M8 6l-6 6 6 6" stroke="#61afef" stroke-width="1.5"/>
        </svg>
      </div>
      <div class="header-info">
        <h1>{{ $t('about.productName') }}</h1>
        <div class="version-info">
          <span class="version">{{ $t('about.version') }} 1.0.0</span>
          <span class="commit" v-if="commitHash">{{ $t('about.commit') }} {{ commitHash }}</span>
        </div>
      </div>
    </div>

    <div class="about-content">
      <!-- Links -->
      <section class="info-section">
        <h2>Links</h2>
        <div class="links-list">
          <a href="#" class="link-item" @click.prevent="openLink('website')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="2" y1="12" x2="22" y2="12"/>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
            </svg>
            <span>{{ $t('about.website') }}</span>
          </a>
          <a href="#" class="link-item" @click.prevent="openLink('repository')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>
            </svg>
            <span>{{ $t('about.repository') }}</span>
          </a>
          <a href="#" class="link-item" @click.prevent="openLink('issues')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{{ $t('about.issues') }}</span>
          </a>
          <a href="#" class="link-item" @click.prevent="openLink('releaseNotes')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
            <span>{{ $t('about.releaseNotes') }}</span>
          </a>
        </div>
      </section>

      <!-- Legal -->
      <section class="info-section">
        <h2>Legal</h2>
        <div class="links-list">
          <a href="#" class="link-item" @click.prevent="openLink('license')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <path d="M14 2v6h6"/>
              <path d="M16 13H8"/>
              <path d="M16 17H8"/>
              <path d="M10 9H8"/>
            </svg>
            <span>{{ $t('about.license') }}</span>
          </a>
          <a href="#" class="link-item" @click.prevent="openLink('privacy')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <span>{{ $t('about.privacy') }}</span>
          </a>
          <a href="#" class="link-item" @click.prevent="openLink('terms')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            <span>{{ $t('about.terms') }}</span>
          </a>
        </div>
      </section>

      <!-- Credits -->
      <section class="info-section credits-section">
        <h2>{{ $t('about.credits') }}</h2>
        <div class="credits-content">
          <div class="tech-stack">
            <div class="tech-group">
              <h3>Frontend</h3>
              <ul>
                <li><strong>Vue.js 2</strong> - Progressive JavaScript framework</li>
                <li><strong>Monaco Editor</strong> - Code editor (VS Code's editor)</li>
                <li><strong>Vuex</strong> - State management</li>
                <li><strong>Vue Router</strong> - Routing</li>
                <li><strong>highlight.js</strong> - Syntax highlighting</li>
                <li><strong>marked</strong> - Markdown parser</li>
              </ul>
            </div>
            <div class="tech-group">
              <h3>Backend</h3>
              <ul>
                <li><strong>Spring Boot 3</strong> - Java web framework</li>
                <li><strong>MyBatis</strong> - SQL mapping framework</li>
                <li><strong>SQLite</strong> - Embedded database</li>
                <li><strong>Sa-Token</strong> - Authentication & authorization</li>
                <li><strong>WebSocket</strong> - Real-time communication</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AboutPage',

  data() {
    return {
      commitHash: ''
    };
  },

  methods: {
    openLink(type) {
      const links = {
        website: 'https://github.com/your-org/code-editor',
        repository: 'https://github.com/your-org/code-editor',
        issues: 'https://github.com/your-org/code-editor/issues',
        releaseNotes: 'https://github.com/your-org/code-editor/releases',
        license: 'https://github.com/your-org/code-editor/blob/main/LICENSE',
        privacy: 'https://github.com/your-org/code-editor/blob/main/PRIVACY.md',
        terms: 'https://github.com/your-org/code-editor/blob/main/TERMS.md'
      };

      const url = links[type];
      if (url) {
        window.open(url, '_blank');
      }
    }
  }
};
</script>

<style scoped>
.about-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-primary);
  overflow-y: auto;
}

.about-header {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 32px 24px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
}

.logo-large {
  width: 80px;
  height: 80px;
  background: var(--bg-tertiary);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.header-info h1 {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 8px 0;
}

.version-info {
  display: flex;
  gap: 16px;
}

.version-info .version {
  font-size: 14px;
  color: var(--accent-primary);
}

.version-info .commit {
  font-size: 12px;
  color: var(--text-secondary);
  font-family: 'JetBrains Mono', monospace;
}

.about-content {
  padding: 24px;
}

.info-section {
  margin-bottom: 24px;
}

.info-section h2 {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  margin: 0 0 12px 0;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.links-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.link-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  color: var(--text-primary);
  text-decoration: none;
  border-radius: 6px;
  transition: background 0.15s ease;
}

.link-item:hover {
  background: var(--bg-secondary);
  color: var(--accent-primary);
}

.link-item svg {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.link-item:hover svg {
  color: var(--accent-primary);
}

.credits-section {
  padding-top: 16px;
  border-top: 1px solid var(--border-primary);
}

.credits-content {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.credits-content p {
  margin: 0 0 8px 0;
}

.credits-content p:last-child {
  margin: 0;
}

.tech-stack {
  display: flex;
  gap: 40px;
  flex-wrap: wrap;
}

.tech-group {
  flex: 1;
  min-width: 200px;
}

.tech-group h3 {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 12px 0;
}

.tech-group ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.tech-group li {
  font-size: 12px;
  color: var(--text-secondary);
  padding: 6px 0;
  border-bottom: 1px solid var(--border-secondary);
}

.tech-group li:last-child {
  border-bottom: none;
}

.tech-group li strong {
  color: var(--accent-primary);
}
</style>