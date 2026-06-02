package com.editor.controller;

import com.editor.dto.ApiResponse;
import com.editor.entity.GlobalSettings;
import com.editor.service.GlobalSettingsService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private static final Logger log = LoggerFactory.getLogger(SettingsController.class);

    private final GlobalSettingsService globalSettingsService;

    public SettingsController(GlobalSettingsService globalSettingsService) {
        this.globalSettingsService = globalSettingsService;
    }

    /**
     * 获取全局配置
     * GET /api/settings
     */
    @GetMapping
    public ApiResponse<GlobalSettings> getSettings() {
        log.info("Getting global settings");
        GlobalSettings settings = globalSettingsService.getSettings();
        if (settings == null) {
            // 返回空配置，前端使用默认值
            return ApiResponse.success(null);
        }
        return ApiResponse.success(settings);
    }

    /**
     * 保存全局配置
     * POST /api/settings
     * Body: { "settingsJson": "{...}" }
     */
    @PostMapping
    public ApiResponse<GlobalSettings> saveSettings(@RequestBody SaveSettingsRequest request) {
        log.info("Saving global settings");

        if (request.getSettingsJson() == null) {
            return ApiResponse.error("settingsJson is required");
        }

        GlobalSettings settings = globalSettingsService.saveSettings(request.getSettingsJson());
        return ApiResponse.success(settings);
    }

    // DTO
    public static class SaveSettingsRequest {
        private String settingsJson;

        public String getSettingsJson() { return settingsJson; }
        public void setSettingsJson(String settingsJson) { this.settingsJson = settingsJson; }
    }
}