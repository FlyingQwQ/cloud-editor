package com.editor.terminal;

import com.editor.auth.entity.UserTerminalSession;
import com.editor.auth.mapper.UserTerminalSessionMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class TerminalSessionDatabaseService {
    private static final Logger log = LoggerFactory.getLogger(TerminalSessionDatabaseService.class);

    private static final String HISTORY_DIR = "./data/terminal_sessions";
    private static final int MAX_HISTORY_SIZE = 100 * 1024; // 100KB per session

    @Autowired
    private UserTerminalSessionMapper sessionMapper;

    private final Map<String, StringBuilder> outputBuffers = new ConcurrentHashMap<>();
    private final Map<String, String> sessionCwds = new ConcurrentHashMap<>();
    private final Map<String, String> sessionNames = new ConcurrentHashMap<>();
    private final Set<Integer> usedNumbers = ConcurrentHashMap.newKeySet();
    private final Queue<Integer> availableNumbers = new LinkedList<>();
    private int sessionCounter = 0;

    public TerminalSessionDatabaseService() {
        initHistoryDir();
    }

    private void initHistoryDir() {
        try {
            Path dir = Paths.get(HISTORY_DIR);
            if (!Files.exists(dir)) {
                Files.createDirectories(dir);
                log.info("Created terminal history directory: {}", dir.toAbsolutePath());
            }
        } catch (Exception e) {
            log.error("Error creating terminal history directory", e);
        }
    }

    private Path getSessionFile(String sessionId) {
        return Paths.get(HISTORY_DIR, sessionId + ".log");
    }

    public void createHistory(String sessionId, String cwd, Long userId) {
        if (outputBuffers.containsKey(sessionId)) {
            log.info("History already exists for session: {}, skipping creation", sessionId);
            return;
        }

        // Check if session already exists in database (for restore after server restart)
        try {
            UserTerminalSession existingSession = sessionMapper.selectBySessionId(sessionId);
            if (existingSession != null) {
                // Session exists in database, restore to memory
                outputBuffers.put(sessionId, new StringBuilder());
                sessionCwds.put(sessionId, existingSession.getCwd());
                sessionNames.put(sessionId, existingSession.getSessionName());

                // Restore number tracking
                int num = extractNumber(existingSession.getSessionName());
                usedNumbers.add(num);
                if (num > sessionCounter) {
                    sessionCounter = num;
                }

                log.info("Restored terminal session from database: sessionId={}, name={}, cwd={}",
                    sessionId, existingSession.getSessionName(), existingSession.getCwd());
                return;
            }
        } catch (Exception e) {
            log.warn("Error checking existing session in database: {}", e.getMessage());
        }

        // New session
        outputBuffers.put(sessionId, new StringBuilder());
        sessionCwds.put(sessionId, cwd);

        int number;
        synchronized (availableNumbers) {
            if (!availableNumbers.isEmpty()) {
                number = availableNumbers.poll();
            } else {
                sessionCounter++;
                number = sessionCounter;
            }
            usedNumbers.add(number);
        }

        String name = "Terminal " + number;
        sessionNames.put(sessionId, name);

        // Always save session to database for persistence
        try {
            UserTerminalSession session = new UserTerminalSession();
            session.setUserId(userId);
            session.setSessionId(sessionId);
            session.setSessionName(name);
            session.setCwd(cwd);
            session.setHistoryFile(getSessionFile(sessionId).toString());
            session.setCreatedAt(LocalDateTime.now());
            session.setLastActivityAt(LocalDateTime.now());
            sessionMapper.insert(session);
            log.info("Saved terminal session to database: sessionId={}, userId={}", sessionId, userId);
        } catch (Exception e) {
            log.error("Failed to save terminal session to database: sessionId={}, userId={}", sessionId, userId, e);
        }

        log.info("Created terminal history for session: {} in {}, name: {}, userId: {}", sessionId, cwd, name, userId);
    }

    public void appendOutput(String sessionId, String output) {
        StringBuilder buffer = outputBuffers.get(sessionId);
        if (buffer != null) {
            buffer.append(output);
            if (buffer.length() > MAX_HISTORY_SIZE) {
                buffer.delete(0, buffer.length() - MAX_HISTORY_SIZE);
            }
        }

        try {
            Path logFile = getSessionFile(sessionId);
            Files.writeString(logFile, output, StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (Exception e) {
            log.error("Error appending output to file for session: {}", sessionId, e);
        }

        updateLastActivity(sessionId);
    }

    private void updateLastActivity(String sessionId) {
        try {
            UserTerminalSession session = sessionMapper.selectBySessionId(sessionId);
            if (session != null) {
                session.setLastActivityAt(LocalDateTime.now());
                sessionMapper.updateById(session);
            }
        } catch (Exception e) {
            log.debug("Could not update last activity for session: {}", sessionId);
        }
    }

    public String getHistory(String sessionId) {
        try {
            Path logFile = getSessionFile(sessionId);
            if (Files.exists(logFile)) {
                return Files.readString(logFile, StandardCharsets.UTF_8);
            }
        } catch (Exception e) {
            log.error("Error reading terminal history from file", e);
        }

        StringBuilder buffer = outputBuffers.get(sessionId);
        if (buffer != null && buffer.length() > 0) {
            return buffer.toString();
        }

        return null;
    }

    public TerminalHistoryMeta getHistoryMeta(String sessionId) {
        TerminalHistoryMeta meta = new TerminalHistoryMeta();
        meta.setId(sessionId);

        String cwd = sessionCwds.get(sessionId);
        String name = sessionNames.get(sessionId);
        if (cwd != null) {
            meta.setCwd(cwd);
            meta.setName(name);
            return meta;
        }

        try {
            UserTerminalSession session = sessionMapper.selectBySessionId(sessionId);
            if (session != null) {
                meta.setCwd(session.getCwd());
                meta.setName(session.getSessionName());

                usedNumbers.add(extractNumber(session.getSessionName()));
                return meta;
            }
        } catch (Exception e) {
            log.error("Error reading session from database: {}", sessionId, e);
        }

        return null;
    }

    private int extractNumber(String name) {
        if (name == null) return 0;
        try {
            String numStr = name.replace("Terminal ", "");
            int num = Integer.parseInt(numStr);
            if (num > sessionCounter) {
                sessionCounter = num;
            }
            return num;
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    public List<TerminalHistoryMeta> getAllActiveSessions(Long userId) {
        List<TerminalHistoryMeta> sessions = new ArrayList<>();

        try {
            List<UserTerminalSession> dbSessions;
            if (userId != null) {
                dbSessions = sessionMapper.selectByUserId(userId);
            } else {
                // If no userId, get all sessions (for backward compatibility or anonymous users)
                dbSessions = sessionMapper.selectList(null);
            }

            for (UserTerminalSession s : dbSessions) {
                TerminalHistoryMeta meta = new TerminalHistoryMeta();
                meta.setId(s.getSessionId());
                meta.setCwd(s.getCwd());
                meta.setName(s.getSessionName());
                sessions.add(meta);
            }
        } catch (Exception e) {
            log.error("Error getting sessions from database for user: {}", userId, e);
        }

        return sessions;
    }

    public void deleteHistory(String sessionId) {
        outputBuffers.remove(sessionId);
        sessionCwds.remove(sessionId);

        String name = sessionNames.remove(sessionId);
        if (name != null) {
            try {
                String numStr = name.replace("Terminal ", "");
                int num = Integer.parseInt(numStr);
                usedNumbers.remove(num);
                synchronized (availableNumbers) {
                    availableNumbers.add(num);
                }
                log.info("Recycled terminal number: {}", num);
            } catch (NumberFormatException e) {
                // ignore
            }
        }

        try {
            Path logFile = getSessionFile(sessionId);
            if (Files.exists(logFile)) {
                Files.delete(logFile);
            }
        } catch (Exception e) {
            log.error("Error deleting log file for session: {}", sessionId, e);
        }

        try {
            UserTerminalSession session = sessionMapper.selectBySessionId(sessionId);
            if (session != null) {
                sessionMapper.deleteById(session.getId());
            }
        } catch (Exception e) {
            log.error("Error deleting session from database: {}", sessionId, e);
        }

        log.info("Deleted history for session: {}", sessionId);
    }

    public void removeBuffer(String sessionId) {
        outputBuffers.remove(sessionId);
    }

    public boolean hasHistory(String sessionId) {
        return Files.exists(getSessionFile(sessionId));
    }

    public String getSessionName(String sessionId) {
        String name = sessionNames.get(sessionId);
        if (name != null) {
            return name;
        }

        try {
            UserTerminalSession session = sessionMapper.selectBySessionId(sessionId);
            if (session != null) {
                return session.getSessionName();
            }
        } catch (Exception e) {
            log.error("Error reading session name for: {}", sessionId, e);
        }
        return "Terminal";
    }
}
