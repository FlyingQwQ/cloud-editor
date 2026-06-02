import api from './api';

export default {
  /**
   * 从后端获取全局配置
   */
  async getSettings() {
    try {
      const response = await api.get('/settings');
      return response;
    } catch (error) {
      console.error('Failed to fetch settings from backend:', error);
      return { success: false, data: null };
    }
  },

  /**
   * 保存配置到后端
   * @param {object} settings - 配置对象
   */
  async saveSettings(settings) {
    try {
      const response = await api.post('/settings', {
        settingsJson: JSON.stringify(settings)
      });
      return response;
    } catch (error) {
      console.error('Failed to save settings to backend:', error);
      return { success: false };
    }
  }
};