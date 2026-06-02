/**
 * Git Service (Plugin version)
 * Uses window.__pluginSandbox.httpApi for backend communication.
 */

function getHttpApi() {
  const sandbox = window.__pluginSandbox || {};
  return sandbox.httpApi || null;
}

class GitService {
  async getStatus(projectPath) {
    const httpApi = getHttpApi();
    if (!httpApi) return null;
    return httpApi.post('/git/status', { projectPath });
  }

  async getLog(projectPath, count = 50) {
    const httpApi = getHttpApi();
    if (!httpApi) return [];
    return httpApi.post('/git/log', { projectPath, count });
  }

  async getDiff(projectPath, commitHash, filePath) {
    const httpApi = getHttpApi();
    if (!httpApi) return null;
    return httpApi.post('/git/diff', { projectPath, commitHash, filePath });
  }

  async getBranches(projectPath) {
    const httpApi = getHttpApi();
    if (!httpApi) return [];
    return httpApi.post('/git/branches', { projectPath });
  }

  async getFileContent(projectPath, commitHash, filePath) {
    const httpApi = getHttpApi();
    if (!httpApi) return null;
    return httpApi.post('/git/file-content', { projectPath, commitHash, filePath });
  }
}

export const gitService = new GitService();
export default gitService;