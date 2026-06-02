package com.editor.controller;

import com.editor.dto.ApiResponse;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * 健康检查控制器
 * 用于前端检测后端服务状态
 */
@RestController
@RequestMapping("/api")
public class HealthController {

    /**
     * Ping 接口 - 检测服务是否存活
     * GET /api/ping
     * 无需认证
     */
    @GetMapping("/ping")
    public ApiResponse<Map<String, Object>> ping() {
        Map<String, Object> data = new HashMap<>();
        data.put("status", "ok");
        data.put("timestamp", System.currentTimeMillis());
        return ApiResponse.success(data);
    }

    /**
     * 健康检查接口
     * GET /api/health
     * 无需认证
     */
    @GetMapping("/health")
    public ApiResponse<Map<String, Object>> health() {
        Map<String, Object> data = new HashMap<>();
        data.put("status", "healthy");
        data.put("service", "code-editor-backend");
        data.put("timestamp", System.currentTimeMillis());
        return ApiResponse.success(data);
    }
}
