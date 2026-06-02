<template>
  <div class="project-list-page">
    <div class="project-list-header">
      <h1>Cloud Editor</h1>
      <button class="btn-primary" @click="showCreateDialog = true">
        + New Project
      </button>
    </div>

    <div class="project-list" v-if="projects.length > 0">
      <div
        class="project-card"
        v-for="project in projects"
        :key="project.id"
        @click="openProject(project.id)"
      >
        <div class="project-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
          </svg>
        </div>
        <div class="project-info">
          <h3>{{ project.name }}</h3>
          <span class="project-date">{{ formatDate(project.updatedAt) }}</span>
        </div>
        <div class="project-actions" @click.stop>
          <button class="btn-icon" @click="confirmDelete(project)" title="Delete">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <div class="empty-state" v-else>
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
        <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
      </svg>
      <p>No projects yet</p>
      <button class="btn-primary" @click="showCreateDialog = true">Create Your First Project</button>
    </div>

    <!-- Create Dialog -->
    <div class="dialog-overlay" v-if="showCreateDialog" @click="showCreateDialog = false">
      <div class="dialog" @click.stop>
        <h2>Create New Project</h2>
        <input
          type="text"
          v-model="newProjectName"
          placeholder="Project name"
          @keyup.enter="createNewProject"
          ref="projectNameInput"
        />
        <div class="dialog-actions">
          <button class="btn-secondary" @click="showCreateDialog = false">Cancel</button>
          <button class="btn-primary" @click="createNewProject" :disabled="!newProjectName.trim()">Create</button>
        </div>
      </div>
    </div>

    <!-- Delete Confirmation -->
    <div class="dialog-overlay" v-if="projectToDelete" @click="projectToDelete = null">
      <div class="dialog" @click.stop>
        <h2>Delete Project</h2>
        <p>Are you sure you want to delete "{{ projectToDelete.name }}"? This action cannot be undone.</p>
        <div class="dialog-actions">
          <button class="btn-secondary" @click="projectToDelete = null">Cancel</button>
          <button class="btn-danger" @click="deleteProject">Delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex';

export default {
  name: 'ProjectList',
  data() {
    return {
      showCreateDialog: false,
      newProjectName: '',
      projectToDelete: null
    };
  },
  computed: {
    ...mapState(['projects'])
  },
  async created() {
    await this.fetchProjects();
  },
  methods: {
    ...mapActions(['fetchProjects', 'createProject', 'deleteProject', 'openProject']),

    async createNewProject() {
      if (!this.newProjectName.trim()) return;

      const project = await this.createProject(this.newProjectName.trim());
      if (project) {
        this.showCreateDialog = false;
        this.newProjectName = '';
        this.$router.push(`/editor/${project.id}`);
      }
    },

    async deleteProjectConfirm() {
      if (this.projectToDelete) {
        await this.deleteProject(this.projectToDelete.id);
        this.projectToDelete = null;
      }
    },

    openProjectEditor(projectId) {
      this.$router.push(`/editor/${projectId}`);
    },

    confirmDelete(project) {
      this.projectToDelete = project;
    },

    formatDate(date) {
      if (!date) return '';
      const d = new Date(date);
      return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  },
  watch: {
    showCreateDialog(val) {
      if (val) {
        this.$nextTick(() => {
          this.$refs.projectNameInput?.focus();
        });
      }
    }
  }
};
</script>

<style scoped>
.project-list-page {
  min-height: 100vh;
  background: #1e1e1e;
  color: #fff;
  padding: 40px;
}

.project-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40px;
}

.project-list-header h1 {
  font-size: 28px;
  font-weight: 600;
  margin: 0;
}

.project-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.project-card {
  background: #252526;
  border-radius: 8px;
  padding: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: background 0.2s;
}

.project-card:hover {
  background: #2d2d30;
}

.project-icon {
  color: #007acc;
}

.project-info {
  flex: 1;
}

.project-info h3 {
  margin: 0 0 4px 0;
  font-size: 16px;
  font-weight: 500;
}

.project-date {
  font-size: 12px;
  color: #888;
}

.project-actions {
  opacity: 0;
  transition: opacity 0.2s;
}

.project-card:hover .project-actions {
  opacity: 1;
}

.empty-state {
  text-align: center;
  padding: 80px 20px;
  color: #888;
}

.empty-state svg {
  margin-bottom: 20px;
  opacity: 0.5;
}

.empty-state p {
  margin-bottom: 20px;
  font-size: 16px;
}

.btn-primary {
  background: #007acc;
  color: #fff;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
}

.btn-primary:hover {
  background: #005a9e;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-secondary {
  background: transparent;
  color: #fff;
  border: 1px solid #444;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.btn-secondary:hover {
  background: #333;
}

.btn-danger {
  background: #d32f2f;
  color: #fff;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.btn-danger:hover {
  background: #b71c1c;
}

.btn-icon {
  background: transparent;
  border: none;
  color: #888;
  cursor: pointer;
  padding: 8px;
  border-radius: 4px;
}

.btn-icon:hover {
  background: #333;
  color: #fff;
}

.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.dialog {
  background: #252526;
  border-radius: 8px;
  padding: 24px;
  min-width: 400px;
  max-width: 90vw;
}

.dialog h2 {
  margin: 0 0 16px 0;
  font-size: 18px;
  font-weight: 500;
}

.dialog input {
  width: 100%;
  padding: 12px;
  border: 1px solid #444;
  border-radius: 4px;
  background: #1e1e1e;
  color: #fff;
  font-size: 14px;
  box-sizing: border-box;
}

.dialog input:focus {
  outline: none;
  border-color: #007acc;
}

.dialog p {
  color: #aaa;
  margin-bottom: 20px;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}
</style>
