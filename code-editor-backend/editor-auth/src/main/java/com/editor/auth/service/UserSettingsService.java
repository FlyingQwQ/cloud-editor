package com.editor.auth.service;

import com.editor.auth.entity.UserSettings;
import com.editor.auth.mapper.UserSettingsMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class UserSettingsService {

    @Autowired
    private UserSettingsMapper userSettingsMapper;

    public UserSettings getUserSettings(Long userId) {
        return userSettingsMapper.selectByUserId(userId);
    }

    public UserSettings saveUserSettings(Long userId, String settingsJson) {
        UserSettings settings = userSettingsMapper.selectByUserId(userId);

        if (settings == null) {
            settings = new UserSettings();
            settings.setUserId(userId);
            settings.setSettingsJson(settingsJson);
            settings.setUpdatedAt(LocalDateTime.now());
            userSettingsMapper.insert(settings);
        } else {
            settings.setSettingsJson(settingsJson);
            settings.setUpdatedAt(LocalDateTime.now());
            userSettingsMapper.updateById(settings);
        }

        return settings;
    }
}
