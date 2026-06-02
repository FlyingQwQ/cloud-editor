package com.editor.extensions.agent.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.editor.extensions.agent.entity.AgentSession;
import org.apache.ibatis.annotations.Mapper;

/**
 * Agent 会话 Mapper
 */
@Mapper
public interface AgentSessionMapper extends BaseMapper<AgentSession> {
}
