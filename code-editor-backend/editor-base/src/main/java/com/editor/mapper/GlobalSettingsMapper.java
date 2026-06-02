package com.editor.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.editor.entity.GlobalSettings;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface GlobalSettingsMapper extends BaseMapper<GlobalSettings> {

    @Select("SELECT * FROM global_settings WHERE id = 1")
    GlobalSettings selectOne();
}