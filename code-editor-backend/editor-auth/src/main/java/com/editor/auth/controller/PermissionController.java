package com.editor.auth.controller;

import cn.dev33.satoken.annotation.SaCheckRole;
import com.editor.auth.entity.Permission;
import com.editor.auth.mapper.PermissionMapper;
import com.editor.auth.common.ApiResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/permissions")
public class PermissionController {

    @Autowired
    private PermissionMapper permissionMapper;

    @GetMapping
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<List<PermissionDTO>> getAllPermissions() {
        List<Permission> permissions = permissionMapper.selectList(null);
        List<PermissionDTO> dtos = permissions.stream().map(this::toDTO).collect(Collectors.toList());
        return ApiResponse.success(dtos);
    }

    @GetMapping("/{id}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<PermissionDTO> getPermissionById(@PathVariable Long id) {
        Permission perm = permissionMapper.selectById(id);
        if (perm == null) {
            return ApiResponse.error("权限不存在");
        }
        return ApiResponse.success(toDTO(perm));
    }

    @PostMapping
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<PermissionDTO> createPermission(@RequestBody CreatePermissionRequest request) {
        Permission perm = new Permission();
        perm.setPermissionName(request.getName());
        perm.setPermissionCode(request.getCode());
        perm.setResourceType(request.getType());
        perm.setDescription(request.getDescription());
        perm.setCreatedAt(LocalDateTime.now());
        permissionMapper.insert(perm);
        return ApiResponse.success(toDTO(perm));
    }

    @PutMapping("/{id}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<PermissionDTO> updatePermission(@PathVariable Long id, @RequestBody UpdatePermissionRequest request) {
        Permission perm = permissionMapper.selectById(id);
        if (perm == null) {
            return ApiResponse.error("权限不存在");
        }

        if (request.getName() != null) {
            perm.setPermissionName(request.getName());
        }
        if (request.getType() != null) {
            perm.setResourceType(request.getType());
        }
        if (request.getDescription() != null) {
            perm.setDescription(request.getDescription());
        }
        permissionMapper.updateById(perm);
        return ApiResponse.success(toDTO(perm));
    }

    @DeleteMapping("/{id}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<Void> deletePermission(@PathVariable Long id) {
        Permission perm = permissionMapper.selectById(id);
        if (perm == null) {
            return ApiResponse.error("权限不存在");
        }

        String code = perm.getPermissionCode();
        if (isSystemPermission(code)) {
            return ApiResponse.error("系统内置权限不能删除");
        }

        permissionMapper.deleteById(id);
        return ApiResponse.success(null);
    }

    private boolean isSystemPermission(String code) {
        return code.startsWith("file:") ||
               code.startsWith("terminal:") ||
               code.equals("settings:manage") ||
               code.equals("user:manage") ||
               code.equals("role:manage") ||
               code.equals("permission:manage");
    }

    private PermissionDTO toDTO(Permission perm) {
        PermissionDTO dto = new PermissionDTO();
        dto.setId(perm.getId());
        dto.setName(perm.getPermissionName());
        dto.setCode(perm.getPermissionCode());
        dto.setType(perm.getResourceType());
        dto.setDescription(perm.getDescription());
        return dto;
    }

    public static class PermissionDTO {
        private Long id;
        private String name;
        private String code;
        private String type;
        private String description;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
    }

    public static class CreatePermissionRequest {
        private String name;
        private String code;
        private String type;
        private String description;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
    }

    public static class UpdatePermissionRequest {
        private String name;
        private String type;
        private String description;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
    }
}
