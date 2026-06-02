package com.editor.extensions.agent.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.editor.extensions.agent.entity.FileEditHistory;
import org.apache.ibatis.annotations.Mapper;

/**
 * 文件编辑历史 Mapper
 */
@Mapper
public interface FileEditHistoryMapper extends BaseMapper<FileEditHistory> {
}
