package com.editor.service;

import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.editor.entity.Project;
import com.editor.mapper.ProjectMapper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ProjectService extends ServiceImpl<ProjectMapper, Project> {

    public List<Project> getAllProjects() {
        return list();
    }

    public Project createProject(String name) {
        Project project = new Project();
        project.setName(name);
        project.setCreatedAt(LocalDateTime.now());
        project.setUpdatedAt(LocalDateTime.now());
        save(project);
        return project;
    }

    public Project updateProject(Long id, String name) {
        Project project = getById(id);
        if (project != null) {
            project.setName(name);
            project.setUpdatedAt(LocalDateTime.now());
            updateById(project);
        }
        return project;
    }

    public boolean deleteProject(Long id) {
        return removeById(id);
    }
}