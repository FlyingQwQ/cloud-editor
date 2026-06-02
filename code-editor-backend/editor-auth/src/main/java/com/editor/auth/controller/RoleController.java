package com.editor.auth.controller;

import cn.dev33.satoken.annotation.SaCheckRole;
import com.editor.auth.entity.Permission;
import com.editor.auth.entity.Role;
import com.editor.auth.mapper.PermissionMapper;
import com.editor.auth.mapper.RoleMapper;
import com.editor.auth.mapper.RolePermissionMapper;
import com.editor.auth.common.ApiResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/roles")
public class RoleController {

    @Autowired
    private RoleMapper roleMapper;

    @Autowired
    private PermissionMapper permissionMapper;

    @Autowired
    private RolePermissionMapper rolePermissionMapper;

    @GetMapping
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<List<RoleDTO>> getAllRoles() {
        List<Role> roles = roleMapper.selectList(null);
        List<RoleDTO> dtos = roles.stream().map(this::toDTO).collect(Collectors.toList());
        return ApiResponse.success(dtos);
    }

    @GetMapping("/{id}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<RoleDTO> getRoleById(@PathVariable Long id) {
        Role role = roleMapper.selectById(id);
        if (role == null) {
            return ApiResponse.error("角色不存在");
        }
        return ApiResponse.success(toDTO(role));
    }

    @PostMapping
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<RoleDTO> createRole(@RequestBody CreateRoleRequest request) {
        Role role = new Role();
        role.setRoleName(request.getName());
        role.setRoleCode(request.getCode());
        role.setDescription(request.getDescription());
        role.setCreatedAt(LocalDateTime.now());
        roleMapper.insert(role);

        if (request.getPermissionIds() != null) {
            for (Long permId : request.getPermissionIds()) {
                rolePermissionMapper.insertRolePermission(role.getId(), permId);
            }
        }

        return ApiResponse.success(toDTO(role));
    }

    @PutMapping("/{id}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<RoleDTO> updateRole(@PathVariable Long id, @RequestBody UpdateRoleRequest request) {
        Role role = roleMapper.selectById(id);
        if (role == null) {
            return ApiResponse.error("角色不存在");
        }

        if (request.getName() != null) {
            role.setRoleName(request.getName());
        }
        if (request.getDescription() != null) {
            role.setDescription(request.getDescription());
        }
        roleMapper.updateById(role);

        if (request.getPermissionIds() != null) {
            rolePermissionMapper.deleteByRoleId(id);
            for (Long permId : request.getPermissionIds()) {
                rolePermissionMapper.insertRolePermission(id, permId);
            }
        }

        return ApiResponse.success(toDTO(role));
    }

    @DeleteMapping("/{id}")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<Void> deleteRole(@PathVariable Long id) {
        Role role = roleMapper.selectById(id);
        if (role == null) {
            return ApiResponse.error("角色不存在");
        }

        if (role.getRoleCode().equals("ROLE_ADMIN") ||
            role.getRoleCode().equals("ROLE_USER") ||
            role.getRoleCode().equals("ROLE_GUEST")) {
            return ApiResponse.error("系统内置角色不能删除");
        }

        rolePermissionMapper.deleteByRoleId(id);
        roleMapper.deleteById(id);
        return ApiResponse.success(null);
    }

    @GetMapping("/{id}/permissions")
    @SaCheckRole("ROLE_ADMIN")
    public ApiResponse<List<String>> getRolePermissions(@PathVariable Long id) {
        List<String> permissions = permissionMapper.selectPermissionCodesByRoleId(id);
        return ApiResponse.success(permissions);
    }

    private RoleDTO toDTO(Role role) {
        RoleDTO dto = new RoleDTO();
        dto.setId(role.getId());
        dto.setName(role.getRoleName());
        dto.setCode(role.getRoleCode());
        dto.setDescription(role.getDescription());
        return dto;
    }

    public static class RoleDTO {
        private Long id;
        private String name;
        private String code;
        private String description;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
    }

    public static class CreateRoleRequest {
        private String name;
        private String code;
        private String description;
        private List<Long> permissionIds;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public List<Long> getPermissionIds() { return permissionIds; }
        public void setPermissionIds(List<Long> permissionIds) { this.permissionIds = permissionIds; }
    }

    public static class UpdateRoleRequest {
        private String name;
        private String code; // 接收但不使用，角色代码不允许修改
        private String description;
        private List<Long> permissionIds;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public List<Long> getPermissionIds() { return permissionIds; }
        public void setPermissionIds(List<Long> permissionIds) { this.permissionIds = permissionIds; }
    }
}
