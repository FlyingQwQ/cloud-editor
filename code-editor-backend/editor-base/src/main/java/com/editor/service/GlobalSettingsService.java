package com.editor.service;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.editor.entity.GlobalSettings;
import com.editor.mapper.GlobalSettingsMapper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class GlobalSettingsService extends ServiceImpl<GlobalSettingsMapper, GlobalSettings> {

    /**
     * 获取全局配置
     */
    public GlobalSettings getSettings() {
        return getBaseMapper().selectOne();
    }

    /**
     * 保存或更新全局配置
     */
    public GlobalSettings saveSettings(String settingsJson) {
        GlobalSettings settings = getSettings();

        if (settings == null) {
            // 创建新记录
            settings = new GlobalSettings();
            settings.setId(1);
            settings.setSettingsJson(settingsJson);
            settings.setUpdatedAt(LocalDateTime.now());
            save(settings);
        } else {
            // 更新现有记录
            settings.setSettingsJson(settingsJson);
            settings.setUpdatedAt(LocalDateTime.now());
            updateById(settings);
        }

        return settings;
    }
}