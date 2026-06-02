package com.editor.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("global_settings")
public class GlobalSettings {

    @TableId(type = IdType.INPUT)
    private Integer id;

    @TableField(value = "settings_json", jdbcType = org.apache.ibatis.type.JdbcType.LONGVARCHAR)
    private String settingsJson;

    @TableField("updated_at")
    private LocalDateTime updatedAt;
}