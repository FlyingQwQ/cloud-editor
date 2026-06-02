package com.editor.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.editor.auth.entity.User;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface UserMapper extends BaseMapper<User> {

    @Select("SELECT * FROM users WHERE username = #{username}")
    User selectByUsername(String username);

    @Select("SELECT * FROM users WHERE id = #{id}")
    User selectById(Long id);
}
