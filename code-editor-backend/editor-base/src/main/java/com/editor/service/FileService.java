package com.editor.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.editor.dto.FileTreeDTO;
import com.editor.entity.File;
import com.editor.mapper.FileMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class FileService extends ServiceImpl<FileMapper, File> {

    public List<FileTreeDTO> getFileTree(Long projectId) {
        List<File> allFiles = baseMapper.findByProjectId(projectId);
        return buildFileTree(allFiles, null);
    }

    private List<FileTreeDTO> buildFileTree(List<File> allFiles, Long parentId) {
        List<FileTreeDTO> tree = new ArrayList<>();

        List<File> files = allFiles.stream()
                .filter(f -> (parentId == null && f.getParentId() == null) ||
                        (parentId != null && parentId.equals(f.getParentId())))
                .collect(Collectors.toList());

        for (File file : files) {
            FileTreeDTO node = new FileTreeDTO(file.getId(), file.getName(), file.getPath(), file.getType());

            if ("FOLDER".equals(file.getType())) {
                node.setChildren(buildFileTree(allFiles, file.getId()));
            }

            tree.add(node);
        }

        return tree;
    }

    public File getFile(Long id) {
        return getById(id);
    }

    @Transactional
    public File createFile(Long projectId, String path, String name, String type, Long parentId, String content) {
        File file = new File();
        file.setProjectId(projectId);
        file.setPath(path);
        file.setName(name);
        file.setType(type);
        file.setParentId(parentId);
        file.setContent("FILE".equals(type) ? (content != null ? content : "") : null);
        file.setCreatedAt(LocalDateTime.now());
        file.setUpdatedAt(LocalDateTime.now());
        save(file);
        return file;
    }

    @Transactional
    public File saveFile(Long id, String content) {
        File file = getById(id);
        if (file != null && "FILE".equals(file.getType())) {
            file.setContent(content);
            file.setUpdatedAt(LocalDateTime.now());
            updateById(file);
        }
        return file;
    }

    @Transactional
    public File renameFile(Long id, String newName) {
        File file = getById(id);
        if (file != null) {
            String oldPath = file.getPath();
            String newPath = oldPath.substring(0, oldPath.lastIndexOf('/') + 1) + newName;

            file.setName(newName);
            file.setPath(newPath);
            file.setUpdatedAt(LocalDateTime.now());
            updateById(file);

            // 如果是文件夹，需要更新子文件的路径
            if ("FOLDER".equals(file.getType())) {
                updateChildrenPaths(file.getProjectId(), oldPath, newPath);
            }
        }
        return file;
    }

    private void updateChildrenPaths(Long projectId, String oldParentPath, String newParentPath) {
        List<File> children = list(new LambdaQueryWrapper<File>()
                .eq(File::getProjectId, projectId)
                .likeRight(File::getPath, oldParentPath + "/"));

        for (File child : children) {
            child.setPath(child.getPath().replaceFirst(oldParentPath, newParentPath));
            updateById(child);
        }
    }

    @Transactional
    public boolean deleteFile(Long id) {
        File file = getById(id);
        if (file != null) {
            if ("FOLDER".equals(file.getType())) {
                // 删除所有子文件
                deleteChildren(file.getProjectId(), file.getPath());
            }
            return removeById(id);
        }
        return false;
    }

    private void deleteChildren(Long projectId, String parentPath) {
        List<File> children = list(new LambdaQueryWrapper<File>()
                .eq(File::getProjectId, projectId)
                .likeRight(File::getPath, parentPath + "/"));
        removeByIds(children.stream().map(File::getId).collect(Collectors.toList()));
    }

    @Transactional
    public void deleteByProjectId(Long projectId) {
        baseMapper.deleteByProjectId(projectId);
    }
}