package com.editor.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DatabaseInitializer {

    private static final Logger log = LoggerFactory.getLogger(DatabaseInitializer.class);

    private final JdbcTemplate jdbcTemplate;

    public DatabaseInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void init() {
        log.info("Initializing database tables...");

        initGlobalSettings();
        initUsersTable();
        initRolesTable();
        initPermissionsTable();
        initUserRolesTable();
        initRolePermissionsTable();
        initUserSettingsTable();
        initUserDirectoryPermissionsTable();
        initUserTerminalSessionsTable();
        initAgentTables();
        initDefaultData();

        log.info("Database tables initialized");
    }

    private void initGlobalSettings() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS global_settings (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                settings_json TEXT NOT NULL,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """);
    }

    private void initUsersTable() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username VARCHAR(50) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                email VARCHAR(100) UNIQUE,
                display_name VARCHAR(100),
                avatar VARCHAR(255),
                status INTEGER DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_login_at DATETIME,
                last_login_ip VARCHAR(50)
            )
        """);
    }

    private void initRolesTable() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS roles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                role_name VARCHAR(50) NOT NULL UNIQUE,
                role_code VARCHAR(50) NOT NULL UNIQUE,
                description VARCHAR(255),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """);
    }

    private void initPermissionsTable() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS permissions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                permission_name VARCHAR(100) NOT NULL UNIQUE,
                permission_code VARCHAR(100) NOT NULL UNIQUE,
                resource_type VARCHAR(50),
                description VARCHAR(255),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """);
    }

    private void initUserRolesTable() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS user_roles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                role_id INTEGER NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (role_id) REFERENCES roles(id),
                UNIQUE(user_id, role_id)
            )
        """);
    }

    private void initRolePermissionsTable() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS role_permissions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                role_id INTEGER NOT NULL,
                permission_id INTEGER NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (role_id) REFERENCES roles(id),
                FOREIGN KEY (permission_id) REFERENCES permissions(id),
                UNIQUE(role_id, permission_id)
            )
        """);
    }

    private void initUserSettingsTable() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS user_settings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL UNIQUE,
                settings_json TEXT NOT NULL,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """);
    }

    private void initUserDirectoryPermissionsTable() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS user_directory_permissions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                directory_path VARCHAR(500) NOT NULL,
                permission_type VARCHAR(20) NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id),
                UNIQUE(user_id, directory_path)
            )
        """);
    }

    private void initUserTerminalSessionsTable() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS user_terminal_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                session_id VARCHAR(100) NOT NULL UNIQUE,
                session_name VARCHAR(100),
                cwd VARCHAR(500),
                history_file VARCHAR(255),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_activity_at DATETIME,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """);

        // Migration: Check if user_id column has NOT NULL constraint and fix it
        try {
            // SQLite doesn't support ALTER COLUMN, so we need to recreate the table if needed
            // Check if there's any constraint issue by trying to describe the table
            var columns = jdbcTemplate.queryForList("PRAGMA table_info(user_terminal_sessions)");
            for (var col : columns) {
                if ("user_id".equals(col.get("name"))) {
                    Integer notnull = (Integer) col.get("notnull");
                    if (notnull != null && notnull == 1) {
                        log.info("Migrating user_terminal_sessions table to allow null user_id...");
                        // Recreate table with nullable user_id
                        jdbcTemplate.execute("ALTER TABLE user_terminal_sessions RENAME TO user_terminal_sessions_old");
                        jdbcTemplate.execute("""
                            CREATE TABLE user_terminal_sessions (
                                id INTEGER PRIMARY KEY AUTOINCREMENT,
                                user_id INTEGER,
                                session_id VARCHAR(100) NOT NULL UNIQUE,
                                session_name VARCHAR(100),
                                cwd VARCHAR(500),
                                history_file VARCHAR(255),
                                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                last_activity_at DATETIME,
                                FOREIGN KEY (user_id) REFERENCES users(id)
                            )
                        """);
                        jdbcTemplate.execute("""
                            INSERT INTO user_terminal_sessions (id, user_id, session_id, session_name, cwd, history_file, created_at, last_activity_at)
                            SELECT id, user_id, session_id, session_name, cwd, history_file, created_at, last_activity_at
                            FROM user_terminal_sessions_old
                        """);
                        jdbcTemplate.execute("DROP TABLE user_terminal_sessions_old");
                        log.info("Migration completed successfully");
                    }
                    break;
                }
            }
        } catch (Exception e) {
            log.warn("Could not check/migrate user_terminal_sessions table: {}", e.getMessage());
        }
    }

    private void initAgentTables() {
        // Agent Session 表
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS agent_session (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                title TEXT DEFAULT 'New Chat',
                project_path TEXT,
                message_count INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                deleted INTEGER DEFAULT 0
            )
        """);

        // Agent Message 表
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS agent_message (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT,
                tool_calls TEXT,
                tool_call_id TEXT,
                is_tool_result INTEGER DEFAULT 0,
                created_at INTEGER NOT NULL,
                FOREIGN KEY (session_id) REFERENCES agent_session(id) ON DELETE CASCADE
            )
        """);

        // File Edit History 表
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS file_edit_history (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                file_path TEXT NOT NULL,
                old_content TEXT,
                new_content TEXT,
                edit_type INTEGER NOT NULL,
                timestamp INTEGER NOT NULL,
                parent_edit_id TEXT,
                rolled_back INTEGER DEFAULT 0,
                FOREIGN KEY (session_id) REFERENCES agent_session(id) ON DELETE CASCADE
            )
        """);

        // 创建索引
        try {
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_agent_session_user ON agent_session(user_id)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_agent_session_updated ON agent_session(updated_at)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_agent_message_session ON agent_message(session_id)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_file_edit_session ON file_edit_history(session_id)");
            jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_file_edit_file ON file_edit_history(file_path)");
        } catch (Exception e) {
            log.warn("Could not create agent indexes: {}", e.getMessage());
        }

        // Migration: 检查 file_edit_history 表的 old_content/new_content 列类型
        migrateFileEditHistoryTable();

        log.info("Agent tables initialized");
    }

    /**
     * 迁移 file_edit_history 表，将 BLOB 列改为 TEXT
     */
    private void migrateFileEditHistoryTable() {
        try {
            var columns = jdbcTemplate.queryForList("PRAGMA table_info(file_edit_history)");
            boolean needMigration = false;

            for (var col : columns) {
                String name = (String) col.get("name");
                String type = (String) col.get("type");
                if (("old_content".equals(name) || "new_content".equals(name)) && "BLOB".equalsIgnoreCase(type)) {
                    needMigration = true;
                    break;
                }
            }

            if (needMigration) {
                log.info("Migrating file_edit_history table: changing BLOB columns to TEXT...");

                // SQLite 不支持 ALTER COLUMN，需要重建表
                jdbcTemplate.execute("ALTER TABLE file_edit_history RENAME TO file_edit_history_old");

                jdbcTemplate.execute("""
                    CREATE TABLE file_edit_history (
                        id TEXT PRIMARY KEY,
                        session_id TEXT NOT NULL,
                        file_path TEXT NOT NULL,
                        old_content TEXT,
                        new_content TEXT,
                        edit_type INTEGER NOT NULL,
                        timestamp INTEGER NOT NULL,
                        parent_edit_id TEXT,
                        rolled_back INTEGER DEFAULT 0,
                        FOREIGN KEY (session_id) REFERENCES agent_session(id) ON DELETE CASCADE
                    )
                """);

                // 迁移数据（BLOB 数据会被丢弃，因为无法直接转换）
                jdbcTemplate.execute("""
                    INSERT INTO file_edit_history (id, session_id, file_path, old_content, new_content, edit_type, timestamp, parent_edit_id, rolled_back)
                    SELECT id, session_id, file_path, NULL, NULL, edit_type, timestamp, parent_edit_id, rolled_back
                    FROM file_edit_history_old
                """);

                jdbcTemplate.execute("DROP TABLE file_edit_history_old");

                // 重建索引
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_file_edit_session ON file_edit_history(session_id)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_file_edit_file ON file_edit_history(file_path)");

                log.info("file_edit_history table migration completed");
            }
        } catch (Exception e) {
            log.warn("Could not migrate file_edit_history table: {}", e.getMessage());
        }
    }

    private void initDefaultData() {
        Integer roleCount = jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM roles", Integer.class);
        if (roleCount != null && roleCount == 0) {
            log.info("Inserting default roles...");
            jdbcTemplate.execute("""
                INSERT INTO roles (role_name, role_code, description) VALUES
                ('管理员', 'ROLE_ADMIN', '系统管理员，拥有所有权限'),
                ('用户', 'ROLE_USER', '普通用户，拥有基本权限'),
                ('访客', 'ROLE_GUEST', '访客用户，只读权限')
            """);
        }

        Integer permCount = jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM permissions", Integer.class);
        if (permCount != null && permCount == 0) {
            log.info("Inserting default permissions...");
            jdbcTemplate.execute("""
                INSERT INTO permissions (permission_name, permission_code, resource_type, description) VALUES
                ('文件读取', 'file:read', 'file', '读取文件和目录'),
                ('文件写入', 'file:write', 'file', '创建、修改、删除文件'),
                ('终端访问', 'terminal:access', 'terminal', '使用终端'),
                ('设置管理', 'settings:manage', 'settings', '管理系统设置'),
                ('用户管理', 'user:manage', 'admin', '管理用户')
            """);
        }

        Integer rolePermCount = jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM role_permissions", Integer.class);
        if (rolePermCount != null && rolePermCount == 0) {
            log.info("Inserting default role permissions...");
            jdbcTemplate.execute("""
                INSERT INTO role_permissions (role_id, permission_id) VALUES
                (1, 1), (1, 2), (1, 3), (1, 4), (1, 5),
                (2, 1), (2, 2), (2, 3), (2, 4),
                (3, 1), (3, 3)
            """);
        }

        Integer userCount = jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM users", Integer.class);
        if (userCount != null && userCount == 0) {
            log.info("Inserting default admin user...");
            BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
            String passwordHash = encoder.encode("admin123");
            jdbcTemplate.update(
                "INSERT INTO users (username, password_hash, display_name, status) VALUES (?, ?, ?, ?)",
                "admin", passwordHash, "管理员", 1
            );

            jdbcTemplate.execute("""
                INSERT INTO user_roles (user_id, role_id) VALUES (1, 1)
            """);

            String userHome = System.getProperty("user.home");
            jdbcTemplate.update(
                "INSERT INTO user_directory_permissions (user_id, directory_path, permission_type) VALUES (?, ?, ?)",
                1, userHome, "full"
            );
        }
    }
}
