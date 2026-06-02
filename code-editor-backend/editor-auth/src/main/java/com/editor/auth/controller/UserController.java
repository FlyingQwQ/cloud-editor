package com.editor.auth.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import cn.dev33.satoken.annotation.SaCheckRole;
import com.editor.auth.dto.DirectoryPermissionDTO;
import com.editor.auth.dto.UserDTO;
import com.editor.auth.dto.UserInfoDTO;
import com.editor.auth.entity.User;
import com.editor.auth.entity.UserDirectoryPermission;
import com.editor.auth.service.UserService;
import com.editor.auth.common.ApiResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserService userService;

    @GetMapping
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<List<UserDTO>> getAllUsers() {
        return ApiResponse.success(userService.getAllUsers());
    }

    @GetMapping("/{id}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<UserDTO> getUserById(@PathVariable Long id) {
        UserDTO user = userService.getUserById(id);
        if (user == null) {
            return ApiResponse.error("用户不存在");
        }
        return ApiResponse.success(user);
    }

    @GetMapping("/{id}/info")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<UserInfoDTO> getUserInfoById(@PathVariable Long id) {
        UserInfoDTO user = userService.getUserInfoById(id);
        if (user == null) {
            return ApiResponse.error("用户不存在");
        }
        return ApiResponse.success(user);
    }

    @PostMapping
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<UserDTO> createUser(@RequestBody CreateUserRequest request) {
        User user = new User();
        user.setUsername(request.getUsername());
        user.setPasswordHash(request.getPassword());
        user.setEmail(request.getEmail());
        user.setDisplayName(request.getDisplayName());

        User created = userService.createUser(user, request.getRoleIds());
        return ApiResponse.success(userService.getUserById(created.getId()));
    }

    @PutMapping("/{id}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<UserDTO> updateUser(@PathVariable Long id, @RequestBody UpdateUserRequest request) {
        User updates = new User();
        updates.setUsername(request.getUsername());
        updates.setPasswordHash(request.getPassword());
        updates.setEmail(request.getEmail());
        updates.setDisplayName(request.getDisplayName());
        updates.setAvatar(request.getAvatar());
        updates.setStatus(request.getStatus());

        User updated = userService.updateUser(id, updates, request.getRoleIds());
        if (updated == null) {
            return ApiResponse.error("用户不存在");
        }
        return ApiResponse.success(userService.getUserById(id));
    }

    @DeleteMapping("/{id}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<Void> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ApiResponse.success(null);
    }

    @GetMapping("/{id}/directories")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<List<DirectoryPermissionDTO>> getUserDirectories(@PathVariable Long id) {
        List<UserDirectoryPermission> permissions = userService.getUserDirectories(id);
        List<DirectoryPermissionDTO> dtos = permissions.stream().map(p -> {
            DirectoryPermissionDTO dto = new DirectoryPermissionDTO();
            dto.setId(p.getId());
            dto.setPath(p.getDirectoryPath());
            dto.setPermissionType(p.getPermissionType());
            return dto;
        }).collect(Collectors.toList());
        return ApiResponse.success(dtos);
    }

    @PostMapping("/{id}/directories")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<Void> addDirectoryPermission(@PathVariable Long id, @RequestBody DirectoryPermissionDTO request) {
        userService.addDirectoryPermission(id, request.getPath(), request.getPermissionType());
        return ApiResponse.success(null);
    }

    @DeleteMapping("/{id}/directories/{dirId}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<Void> removeDirectoryPermission(@PathVariable Long id, @PathVariable Long dirId) {
        userService.removeDirectoryPermission(dirId);
        return ApiResponse.success(null);
    }

    public static class CreateUserRequest {
        private String username;
        private String password;
        private String email;
        private String displayName;
        private List<Long> roleIds;

        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getDisplayName() { return displayName; }
        public void setDisplayName(String displayName) { this.displayName = displayName; }
        public List<Long> getRoleIds() { return roleIds; }
        public void setRoleIds(List<Long> roleIds) { this.roleIds = roleIds; }
    }

    public static class UpdateUserRequest {
        private String username;
        private String password;
        private String email;
        private String displayName;
        private String avatar;
        private Integer status;
        private List<Long> roleIds;

        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getDisplayName() { return displayName; }
        public void setDisplayName(String displayName) { this.displayName = displayName; }
        public String getAvatar() { return avatar; }
        public void setAvatar(String avatar) { this.avatar = avatar; }
        public Integer getStatus() { return status; }
        public void setStatus(Integer status) { this.status = status; }
        public List<Long> getRoleIds() { return roleIds; }
        public void setRoleIds(List<Long> roleIds) { this.roleIds = roleIds; }
    }
}