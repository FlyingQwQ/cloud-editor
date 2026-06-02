package com.editor.controller;

import com.editor.dto.ApiResponse;
import com.editor.entity.Project;
import com.editor.service.FileService;
import com.editor.service.ProjectService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private static final Logger log = LoggerFactory.getLogger(ProjectController.class);

    private final ProjectService projectService;
    private final FileService fileService;

    public ProjectController(ProjectService projectService, FileService fileService) {
        this.projectService = projectService;
        this.fileService = fileService;
    }

    @GetMapping
    public ApiResponse<List<Project>> getAllProjects() {
        log.info("Getting all projects");
        List<Project> projects = projectService.getAllProjects();
        log.info("Found {} projects", projects.size());
        return ApiResponse.success(projects);
    }

    @GetMapping("/{id}")
    public ApiResponse<Project> getProject(@PathVariable Long id) {
        log.info("Getting project with id: {}", id);
        Project project = projectService.getById(id);
        if (project == null) {
            return ApiResponse.error("Project not found");
        }
        return ApiResponse.success(project);
    }

    @PostMapping
    public ApiResponse<Project> createProject(@RequestBody(required = false) CreateProjectRequest request) {
        log.info("Creating project, request: {}", request);
        if (request == null || request.getName() == null || request.getName().trim().isEmpty()) {
            log.warn("Invalid request: request is null or name is empty");
            return ApiResponse.error("Project name is required");
        }
        Project project = projectService.createProject(request.getName().trim());
        log.info("Created project: {}", project);
        return ApiResponse.success(project);
    }

    @PutMapping("/{id}")
    public ApiResponse<Project> updateProject(@PathVariable Long id, @RequestBody(required = false) UpdateProjectRequest request) {
        log.info("Updating project {} with request: {}", id, request);
        if (request == null || request.getName() == null || request.getName().trim().isEmpty()) {
            return ApiResponse.error("Project name is required");
        }
        Project project = projectService.updateProject(id, request.getName().trim());
        if (project == null) {
            return ApiResponse.error("Project not found");
        }
        return ApiResponse.success(project);
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteProject(@PathVariable Long id) {
        log.info("Deleting project {}", id);
        fileService.deleteByProjectId(id);
        boolean success = projectService.deleteProject(id);
        if (!success) {
            return ApiResponse.error("Project not found");
        }
        return ApiResponse.success(null);
    }

    // DTO classes
    public static class CreateProjectRequest {
        private String name;

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        @Override
        public String toString() {
            return "CreateProjectRequest{name='" + name + "'}";
        }
    }

    public static class UpdateProjectRequest {
        private String name;

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        @Override
        public String toString() {
            return "UpdateProjectRequest{name='" + name + "'}";
        }
    }
}