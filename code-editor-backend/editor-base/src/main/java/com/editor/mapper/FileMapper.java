package com.editor.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.editor.entity.File;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface FileMapper extends BaseMapper<File> {

    @Select("SELECT * FROM files WHERE project_id = #{projectId} ORDER BY type DESC, name ASC")
    List<File> findByProjectId(@Param("projectId") Long projectId);

    @Select("SELECT * FROM files WHERE project_id = #{projectId} AND parent_id IS NULL ORDER BY type DESC, name ASC")
    List<File> findRootFiles(@Param("projectId") Long projectId);

    @Select("SELECT * FROM files WHERE project_id = #{projectId} AND parent_id = #{parentId} ORDER BY type DESC, name ASC")
    List<File> findByParentId(@Param("projectId") Long projectId, @Param("parentId") Long parentId);

    @Delete("DELETE FROM files WHERE project_id = #{projectId}")
    void deleteByProjectId(@Param("projectId") Long projectId);

    @Select("SELECT * FROM files WHERE project_id = #{projectId} AND path = #{path}")
    File findByPath(@Param("projectId") Long projectId, @Param("path") String path);
}
