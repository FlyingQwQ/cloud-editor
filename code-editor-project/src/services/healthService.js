import api from './api';

/**
 * 健康检查服务
 * 用于检测后端服务状态
 */
export const healthService = {
  /**
   * Ping 后端服务
   * @returns {Promise<boolean>} 服务是否可用
   */
  async ping() {
    try {
      const response = await api.get('/ping');
      return response && response.success === true;
    } catch (error) {
      return false;
    }
  },

  /**
   * 获取健康状态
   * @returns {Promise<Object|null>} 健康状态信息
   */
  async getHealth() {
    try {
      const response = await api.get('/health');
      if (response && response.success === true) {
        return response.data;
      }
      return null;
    } catch (error) {
      return null;
    }
  }
};

export default healthService;
