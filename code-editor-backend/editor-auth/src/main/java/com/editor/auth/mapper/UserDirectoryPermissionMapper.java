package com.editor.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.editor.auth.entity.UserDirectoryPermission;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface UserDirectoryPermissionMapper extends BaseMapper<UserDirectoryPermission> {

    @Select("SELECT * FROM user_directory_permissions WHERE user_id = #{userId}")
    List<UserDirectoryPermission> selectByUserId(Long userId);
}
