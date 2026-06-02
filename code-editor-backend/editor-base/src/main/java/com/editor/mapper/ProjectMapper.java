package com.editor.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.editor.entity.Project;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface ProjectMapper extends BaseMapper<Project> {
}
