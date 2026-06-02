package com.editor.auth.service;

import cn.dev33.satoken.stp.StpUtil;
import com.editor.auth.common.ApiResponse;
import com.editor.auth.common.FileNodeDTO;
import com.editor.auth.dto.*;
import com.editor.auth.entity.User;
import com.editor.auth.entity.UserDirectoryPermission;
import com.editor.auth.event.UserLogoutEvent;
import com.editor.auth.mapper.PermissionMapper;
import com.editor.auth.mapper.RoleMapper;
import com.editor.auth.mapper.UserDirectoryPermissionMapper;
import com.editor.auth.mapper.UserMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.io.File;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AuthService {

    @Autowired
    private UserMapper userMapper;

    @Autowired
    private RoleMapper roleMapper;

    @Autowired
    private PermissionMapper permissionMapper;

    @Autowired
    private UserDirectoryPermissionMapper directoryPermissionMapper;

    @Autowired
    private ApplicationEventPublisher eventPublisher;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public ApiResponse<LoginResponse> login(LoginRequest request) {
        User user = userMapper.selectByUsername(request.getUsername());

        if (user == null) {
            return ApiResponse.error("用户不存在");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            return ApiResponse.error("密码错误");
        }

        if (user.getStatus() == 0) {
            return ApiResponse.error("用户已被禁用");
        }

        StpUtil.login(user.getId());
        String token = StpUtil.getTokenValue();

        user.setLastLoginAt(LocalDateTime.now());
        userMapper.updateById(user);

        LoginResponse response = new LoginResponse();
        response.setToken(token);
        response.setUserId(user.getId());
        response.setUsername(user.getUsername());
        response.setDisplayName(user.getDisplayName());
        response.setAvatar(user.getAvatar());
        response.setRoles(roleMapper.selectRoleCodesByUserId(user.getId()));
        response.setPermissions(permissionMapper.selectPermissionCodesByUserId(user.getId()));

        return ApiResponse.success(response);
    }

    public ApiResponse<Void> logout() {
        // Get user ID before logout
        Long userId = null;
        try {
            if (StpUtil.isLogin()) {
                userId = StpUtil.getLoginIdAsLong();
            }
        } catch (Exception e) {
            // Ignore
        }

        // 发布用户登出事件，让 terminal 模块处理断开连接
        if (userId != null) {
            eventPublisher.publishEvent(new UserLogoutEvent(this, userId));
        }

        StpUtil.logout();
        return ApiResponse.success(null);
    }

    public ApiResponse<UserInfoDTO> getUserInfo(Long userId) {
        User user = userMapper.selectById(userId);
        if (user == null) {
            return ApiResponse.error("用户不存在");
        }

        UserInfoDTO dto = new UserInfoDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setDisplayName(user.getDisplayName());
        dto.setAvatar(user.getAvatar());
        dto.setStatus(user.getStatus());
        dto.setRoles(roleMapper.selectRoleCodesByUserId(userId));
        dto.setPermissions(permissionMapper.selectPermissionCodesByUserId(userId));

        List<UserDirectoryPermission> directories = directoryPermissionMapper.selectByUserId(userId);
        List<DirectoryPermissionDTO> dirDtos = directories.stream().map(dir -> {
            DirectoryPermissionDTO dirDto = new DirectoryPermissionDTO();
            dirDto.setPath(dir.getDirectoryPath());
            dirDto.setPermissionType(dir.getPermissionType());
            return dirDto;
        }).collect(Collectors.toList());
        dto.setAllowedDirectories(dirDtos);

        return ApiResponse.success(dto);
    }

    public ApiResponse<UserInfoDTO> checkLogin() {
        if (!StpUtil.isLogin()) {
            return ApiResponse.error("未登录");
        }
        Long userId = StpUtil.getLoginIdAsLong();
        return getUserInfo(userId);
    }

    public boolean hasPermission(Long userId, String permission) {
        List<String> permissions = permissionMapper.selectPermissionCodesByUserId(userId);
        return permissions.contains(permission);
    }

    public boolean hasAccess(Long userId, String path, String requiredPermission) {
        List<UserDirectoryPermission> permissions = directoryPermissionMapper.selectByUserId(userId);

        for (UserDirectoryPermission perm : permissions) {
            if (path.startsWith(perm.getDirectoryPath())) {
                String permType = perm.getPermissionType();
                if ("full".equals(permType)) return true;
                if ("write".equals(permType) && ("read".equals(requiredPermission) || "write".equals(requiredPermission)))
                    return true;
                if ("read".equals(permType) && "read".equals(requiredPermission)) return true;
            }
        }

        return false;
    }

    /**
     * 获取用户允许访问的目录列表（用于文件浏览器根目录）
     */
    public List<FileNodeDTO> getAllowedDirectoriesForUser(Long userId) {
        List<UserDirectoryPermission> permissions = directoryPermissionMapper.selectByUserId(userId);
        List<FileNodeDTO> result = new ArrayList<>();

        for (UserDirectoryPermission perm : permissions) {
            File dir = new File(perm.getDirectoryPath());
            if (dir.exists() && dir.isDirectory()) {
                FileNodeDTO node = new FileNodeDTO();
                node.setName(dir.getName());
                node.setPath(dir.getAbsolutePath());
                node.setType("FOLDER");
                node.setChildren(new ArrayList<>());
                result.add(node);
            }
        }

        return result;
    }
}
