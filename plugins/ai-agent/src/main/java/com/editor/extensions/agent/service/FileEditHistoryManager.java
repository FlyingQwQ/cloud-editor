package com.editor.extensions.agent.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.editor.extensions.agent.entity.FileEditHistory;
import com.editor.extensions.agent.mapper.FileEditHistoryMapper;
import com.editor.extensions.agent.dto.FileEditRecord;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

/**
 * 文件编辑历史管理服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class FileEditHistoryManager {
    private final FileEditHistoryMapper editHistoryMapper;

    /**
     * 编辑类型
     */
    public static final int EDIT_TYPE_CREATE = 1;
    public static final int EDIT_TYPE_MODIFY = 2;
    public static final int EDIT_TYPE_DELETE = 3;

    /**
     * 记录文件编辑
     */
    @Transactional
    public void recordEdit(String sessionId, String filePath, String oldContent, String newContent, int editType) {
        FileEditHistory history = new FileEditHistory();
        history.setId(UUID.randomUUID().toString());
        history.setSessionId(sessionId);
        history.setFilePath(filePath);
        history.setOldContent(oldContent != null ? encodeBase64(oldContent) : null);
        history.setNewContent(newContent != null ? encodeBase64(newContent) : null);
        history.setEditType(editType);
        history.setTimestamp(System.currentTimeMillis());
        history.setRolledBack(false);

        // 查找该会话该文件的最近编辑记录作为父记录
        FileEditHistory lastEdit = editHistoryMapper.selectOne(
                new LambdaQueryWrapper<FileEditHistory>()
                        .eq(FileEditHistory::getSessionId, sessionId)
                        .eq(FileEditHistory::getFilePath, filePath)
                        .eq(FileEditHistory::getRolledBack, false)
                        .orderByDesc(FileEditHistory::getTimestamp)
                        .last("LIMIT 1")
        );
        if (lastEdit != null) {
            history.setParentEditId(lastEdit.getId());
        }

        editHistoryMapper.insert(history);
        log.info("Recorded edit for session: {}, file: {}", sessionId, filePath);
    }

    /**
     * 获取编辑历史
     */
    public List<FileEditHistory> getHistory(String sessionId) {
        return editHistoryMapper.selectList(
                new LambdaQueryWrapper<FileEditHistory>()
                        .eq(FileEditHistory::getSessionId, sessionId)
                        .eq(FileEditHistory::getRolledBack, false)
                        .orderByDesc(FileEditHistory::getTimestamp)
        );
    }

    /**
     * 获取指定文件的编辑历史
     */
    public List<FileEditHistory> getFileHistory(String sessionId, String filePath) {
        return editHistoryMapper.selectList(
                new LambdaQueryWrapper<FileEditHistory>()
                        .eq(FileEditHistory::getSessionId, sessionId)
                        .eq(FileEditHistory::getFilePath, filePath)
                        .eq(FileEditHistory::getRolledBack, false)
                        .orderByDesc(FileEditHistory::getTimestamp)
        );
    }

    /**
     * 回滚最近的编辑
     */
    @Transactional
    public boolean rollbackLastEdit(String sessionId) {
        FileEditHistory lastEdit = editHistoryMapper.selectOne(
                new LambdaQueryWrapper<FileEditHistory>()
                        .eq(FileEditHistory::getSessionId, sessionId)
                        .eq(FileEditHistory::getRolledBack, false)
                        .orderByDesc(FileEditHistory::getTimestamp)
                        .last("LIMIT 1")
        );

        if (lastEdit == null) {
            log.warn("No edit history found for session: {}", sessionId);
            return false;
        }

        return rollbackEdit(lastEdit);
    }

    /**
     * 回滚指定文件的最近编辑
     */
    @Transactional
    public boolean rollbackFileEdit(String sessionId, String filePath) {
        FileEditHistory lastEdit = editHistoryMapper.selectOne(
                new LambdaQueryWrapper<FileEditHistory>()
                        .eq(FileEditHistory::getSessionId, sessionId)
                        .eq(FileEditHistory::getFilePath, filePath)
                        .eq(FileEditHistory::getRolledBack, false)
                        .orderByDesc(FileEditHistory::getTimestamp)
                        .last("LIMIT 1")
        );

        if (lastEdit == null) {
            log.warn("No edit history found for session: {}, file: {}", sessionId, filePath);
            return false;
        }

        return rollbackEdit(lastEdit);
    }

    /**
     * 回滚指定编辑
     */
    @Transactional
    public boolean rollbackEdit(FileEditHistory edit) {
        try {
            Path filePath = Path.of(edit.getFilePath());

            // 解码原始内容
            String oldContent = edit.getOldContent() != null ? decodeBase64(edit.getOldContent()) : null;

            if (oldContent != null) {
                Files.writeString(filePath, oldContent);
            } else if (edit.getEditType() == EDIT_TYPE_CREATE) {
                // 如果是创建的文件，删除它
                Files.deleteIfExists(filePath);
            }

            // 标记为已回滚
            edit.setRolledBack(true);
            editHistoryMapper.updateById(edit);

            log.info("Rolled back edit: {} for file: {}", edit.getId(), edit.getFilePath());
            return true;

        } catch (IOException e) {
            log.error("Failed to rollback edit: {}", edit.getId(), e);
            return false;
        }
    }

    /**
     * 回滚会话所有编辑
     */
    @Transactional
    public void rollbackAll(String sessionId) {
        List<FileEditHistory> edits = getHistory(sessionId);
        for (FileEditHistory edit : edits) {
            rollbackEdit(edit);
        }
        log.info("Rolled back all edits for session: {}", sessionId);
    }

    /**
     * Base64 编码
     */
    private String encodeBase64(String content) {
        if (content == null || content.isEmpty()) {
            return null;
        }
        return Base64.getEncoder().encodeToString(content.getBytes());
    }

    /**
     * Base64 解码
     */
    private String decodeBase64(String encoded) {
        if (encoded == null) {
            return null;
        }
        return new String(Base64.getDecoder().decode(encoded));
    }
}
