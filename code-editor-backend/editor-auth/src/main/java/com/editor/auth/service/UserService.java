package com.editor.auth.service;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.editor.auth.dto.UserDTO;
import com.editor.auth.dto.UserInfoDTO;
import com.editor.auth.entity.User;
import com.editor.auth.entity.UserDirectoryPermission;
import com.editor.auth.entity.UserRole;
import com.editor.auth.mapper.PermissionMapper;
import com.editor.auth.mapper.RoleMapper;
import com.editor.auth.mapper.UserDirectoryPermissionMapper;
import com.editor.auth.mapper.UserMapper;
import com.editor.auth.mapper.UserRoleMapper;
import com.editor.auth.common.ApiResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class UserService {

    @Autowired
    private UserMapper userMapper;

    @Autowired
    private UserRoleMapper userRoleMapper;

    @Autowired
    private RoleMapper roleMapper;

    @Autowired
    private PermissionMapper permissionMapper;

    @Autowired
    private UserDirectoryPermissionMapper directoryPermissionMapper;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public List<UserDTO> getAllUsers() {
        List<User> users = userMapper.selectList(null);
        return users.stream().map(this::toDTO).collect(Collectors.toList());
    }

    public UserDTO getUserById(Long id) {
        User user = userMapper.selectById(id);
        return user != null ? toDTO(user) : null;
    }

    public UserInfoDTO getUserInfoById(Long id) {
        User user = userMapper.selectById(id);
        if (user == null) return null;

        UserInfoDTO dto = new UserInfoDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setDisplayName(user.getDisplayName());
        dto.setAvatar(user.getAvatar());
        dto.setStatus(user.getStatus());
        dto.setRoles(roleMapper.selectRoleCodesByUserId(id));
        dto.setPermissions(permissionMapper.selectPermissionCodesByUserId(id));

        List<UserDirectoryPermission> directories = directoryPermissionMapper.selectByUserId(id);
        List<com.editor.auth.dto.DirectoryPermissionDTO> dirDtos = directories.stream().map(dir -> {
            com.editor.auth.dto.DirectoryPermissionDTO dirDto = new com.editor.auth.dto.DirectoryPermissionDTO();
            dirDto.setPath(dir.getDirectoryPath());
            dirDto.setPermissionType(dir.getPermissionType());
            return dirDto;
        }).collect(Collectors.toList());
        dto.setAllowedDirectories(dirDtos);

        return dto;
    }

    public User createUser(User user, List<Long> roleIds) {
        user.setPasswordHash(passwordEncoder.encode(user.getPasswordHash()));
        user.setStatus(1);
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.insert(user);

        if (roleIds != null && !roleIds.isEmpty()) {
            for (Long roleId : roleIds) {
                UserRole ur = new UserRole();
                ur.setUserId(user.getId());
                ur.setRoleId(roleId);
                ur.setCreatedAt(LocalDateTime.now());
                userRoleMapper.insert(ur);
            }
        }

        return user;
    }

    public User updateUser(Long id, User updates, List<Long> roleIds) {
        User user = userMapper.selectById(id);
        if (user == null) return null;

        if (updates.getUsername() != null) user.setUsername(updates.getUsername());
        if (updates.getEmail() != null) user.setEmail(updates.getEmail());
        if (updates.getDisplayName() != null) user.setDisplayName(updates.getDisplayName());
        if (updates.getAvatar() != null) user.setAvatar(updates.getAvatar());
        if (updates.getStatus() != null) user.setStatus(updates.getStatus());
        if (updates.getPasswordHash() != null) {
            user.setPasswordHash(passwordEncoder.encode(updates.getPasswordHash()));
        }
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);

        if (roleIds != null) {
            QueryWrapper<UserRole> wrapper = new QueryWrapper<>();
            wrapper.eq("user_id", id);
            userRoleMapper.delete(wrapper);

            for (Long roleId : roleIds) {
                UserRole ur = new UserRole();
                ur.setUserId(id);
                ur.setRoleId(roleId);
                ur.setCreatedAt(LocalDateTime.now());
                userRoleMapper.insert(ur);
            }
        }

        return user;
    }

    public void deleteUser(Long id) {
        QueryWrapper<UserRole> urWrapper = new QueryWrapper<>();
        urWrapper.eq("user_id", id);
        userRoleMapper.delete(urWrapper);

        QueryWrapper<UserDirectoryPermission> dirWrapper = new QueryWrapper<>();
        dirWrapper.eq("user_id", id);
        directoryPermissionMapper.delete(dirWrapper);

        userMapper.deleteById(id);
    }

    public List<UserDirectoryPermission> getUserDirectories(Long userId) {
        return directoryPermissionMapper.selectByUserId(userId);
    }

    public void addDirectoryPermission(Long userId, String path, String permissionType) {
        UserDirectoryPermission perm = new UserDirectoryPermission();
        perm.setUserId(userId);
        perm.setDirectoryPath(path);
        perm.setPermissionType(permissionType);
        perm.setCreatedAt(LocalDateTime.now());
        directoryPermissionMapper.insert(perm);
    }

    public void removeDirectoryPermission(Long id) {
        directoryPermissionMapper.deleteById(id);
    }

    private UserDTO toDTO(User user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setEmail(user.getEmail());
        dto.setDisplayName(user.getDisplayName());
        dto.setAvatar(user.getAvatar());
        dto.setStatus(user.getStatus());
        dto.setCreatedAt(user.getCreatedAt());
        dto.setLastLoginAt(user.getLastLoginAt());
        return dto;
    }
}
