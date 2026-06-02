package com.editor.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.editor.auth.entity.UserTerminalSession;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface UserTerminalSessionMapper extends BaseMapper<UserTerminalSession> {

    @Select("SELECT * FROM user_terminal_sessions WHERE user_id = #{userId} ORDER BY last_activity_at DESC")
    List<UserTerminalSession> selectByUserId(Long userId);

    @Select("SELECT * FROM user_terminal_sessions WHERE session_id = #{sessionId}")
    UserTerminalSession selectBySessionId(String sessionId);
}
