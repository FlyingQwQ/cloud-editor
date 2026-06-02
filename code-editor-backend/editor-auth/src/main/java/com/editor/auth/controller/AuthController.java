package com.editor.auth.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.editor.auth.dto.LoginRequest;
import com.editor.auth.dto.LoginResponse;
import com.editor.auth.dto.UserInfoDTO;
import com.editor.auth.service.AuthService;
import com.editor.auth.common.ApiResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout() {
        return authService.logout();
    }

    @GetMapping("/check")
    public ApiResponse<UserInfoDTO> checkLogin() {
        return authService.checkLogin();
    }

    @GetMapping("/info")
    public ApiResponse<UserInfoDTO> getUserInfo() {
        Long userId = StpUtil.getLoginIdAsLong();
        return authService.getUserInfo(userId);
    }

    @GetMapping("/permissions")
    public ApiResponse<UserInfoDTO> getPermissions() {
        Long userId = StpUtil.getLoginIdAsLong();
        return authService.getUserInfo(userId);
    }

    @GetMapping("/directories")
    public ApiResponse<UserInfoDTO> getAllowedDirectories() {
        Long userId = StpUtil.getLoginIdAsLong();
        return authService.getUserInfo(userId);
    }
}
