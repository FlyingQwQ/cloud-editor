package com.editor.extensions.git;

import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Value;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.regex.*;
import java.text.SimpleDateFormat;

/**
 * Git 服务 - 执行 Git 命令并解析结果
 */
@Component
public class GitService {

    private static final SimpleDateFormat DATE_FORMAT = new SimpleDateFormat("yyyy-MM-dd HH:mm");

    /**
     * 检查目录是否是 Git 仓库
     */
    public GitStatus checkGitStatus(String workspacePath) {
        GitStatus status = new GitStatus();

        Path gitDir = Paths.get(workspacePath, ".git");
        if (!Files.exists(gitDir)) {
            status.setGitRepo(false);
            return status;
        }

        status.setGitRepo(true);

        try {
            // 获取当前分支
            String branch = executeCommand(workspacePath, "git", "rev-parse", "--abbrev-ref", "HEAD");
            if ("HEAD".equals(branch.trim())) {
                status.setDetachedHead(true);
                // 获取当前 commit hash 作为分支名
                String hash = executeCommand(workspacePath, "git", "rev-parse", "--short", "HEAD");
                status.setCurrentBranch(hash.trim());
            } else {
                status.setDetachedHead(false);
                status.setCurrentBranch(branch.trim());
            }

            // 检查是否有未提交的更改
            String porcelainStatus = executeCommand(workspacePath, "git", "status", "--porcelain");
            status.setUncommittedChanges(!porcelainStatus.trim().isEmpty());

            // 获取 ahead/behind 计数
            if (!status.isDetachedHead() && status.getCurrentBranch() != null) {
                try {
                    String counts = executeCommand(workspacePath, "git", "rev-list", "--left-right", "--count",
                            status.getCurrentBranch() + "...origin/" + status.getCurrentBranch());
                    String[] parts = counts.trim().split("\\s+");
                    if (parts.length >= 2) {
                        status.setAhead(Integer.parseInt(parts[0]));
                        status.setBehind(Integer.parseInt(parts[1]));
                    }
                } catch (Exception e) {
                    // 可能没有远程分支，忽略
                    status.setAhead(0);
                    status.setBehind(0);
                }
            }

        } catch (Exception e) {
            logError("Failed to check git status", e);
            status.setGitRepo(false);
        }

        return status;
    }

    /**
     * 获取提交历史
     */
    public GitCommitHistory getCommitHistory(String workspacePath, String branch, int limit, int offset) {
        GitCommitHistory history = new GitCommitHistory();
        List<GitCommit> commits = new ArrayList<>();

        try {
            // 构建命令
            List<String> args = new ArrayList<>();
            args.add("git");
            args.add("log");
            args.add("--pretty=format:%H|%h|%s|%an|%ae|%at|%P");
            args.add("--date=raw");
            args.add("-n");
            args.add(String.valueOf(limit));
            if (offset > 0) {
                args.add("--skip");
                args.add(String.valueOf(offset));
            }
            if (branch != null && !branch.isEmpty()) {
                args.add(branch);
            }

            String output = executeCommand(workspacePath, args.toArray(new String[0]));
            String[] lines = output.split("\n");

            for (String line : lines) {
                if (line.trim().isEmpty()) continue;

                String[] parts = line.split("\\|");
                if (parts.length >= 6) {
                    GitCommit commit = new GitCommit();
                    commit.setHash(parts[0].trim());
                    commit.setShortHash(parts[1].trim());
                    commit.setMessage(parts[2].trim());

                    GitAuthor author = new GitAuthor();
                    author.setName(parts[3].trim());
                    author.setEmail(parts[4].trim());
                    commit.setAuthor(author);

                    long timestamp = Long.parseLong(parts[5].trim()) * 1000;
                    commit.setTimestamp(timestamp);
                    commit.setDateRelative(getRelativeTime(timestamp));
                    commit.setDateFormatted(formatDate(timestamp));

                    if (parts.length >= 7 && !parts[6].trim().isEmpty()) {
                        String[] parents = parts[6].trim().split(" ");
                        commit.setParents(Arrays.asList(parents));
                        commit.setMerge(parents.length > 1);
                    } else {
                        commit.setParents(new ArrayList<>());
                        commit.setMerge(false);
                    }

                    commits.add(commit);
                }
            }

            // 检查是否还有更多提交
            history.setCommits(commits);
            history.setHasMore(commits.size() == limit);
            history.setTotalCount(getTotalCommitCount(workspacePath, branch));

        } catch (Exception e) {
            logError("Failed to get commit history", e);
        }

        return history;
    }

    /**
     * 获取提交变更的文件列表
     */
    public GitCommitFiles getCommitFiles(String workspacePath, String commitHash) {
        GitCommitFiles result = new GitCommitFiles();
        List<GitChangedFile> files = new ArrayList<>();

        try {
            // 获取文件列表和状态
            String output = executeCommand(workspacePath,
                "git", "show", "--name-status", "--pretty=format:", commitHash);

            String[] lines = output.split("\n");
            for (String line : lines) {
                if (line.trim().isEmpty()) continue;

                String[] parts = line.trim().split("\\s+");
                if (parts.length >= 2) {
                    GitChangedFile file = new GitChangedFile();
                    String statusCode = parts[0];

                    file.setStatus(parseFileStatus(statusCode));

                    if (statusCode.startsWith("R") || statusCode.startsWith("C")) {
                        // 重命名或复制: R100 old_path new_path
                        file.setOldPath(parts.length >= 3 ? parts[1] : null);
                        file.setPath(parts.length >= 3 ? parts[2] : parts[1]);
                    } else {
                        file.setPath(parts[1]);
                        file.setOldPath(null);
                    }

                    // 获取行数统计
                    try {
                        String stats = executeCommand(workspacePath,
                            "git", "show", "--numstat", "--pretty=format:", commitHash, "--", file.getPath());
                        String[] statLines = stats.split("\n");
                        for (String statLine : statLines) {
                            if (statLine.trim().isEmpty()) continue;
                            String[] statParts = statLine.trim().split("\\s+");
                            if (statParts.length >= 2) {
                                if (!"-" .equals(statParts[0])) {
                                    file.setAdditions(Integer.parseInt(statParts[0]));
                                }
                                if (!"-" .equals(statParts[1])) {
                                    file.setDeletions(Integer.parseInt(statParts[1]));
                                }
                                break;
                            }
                        }
                    } catch (Exception e) {
                        file.setAdditions(0);
                        file.setDeletions(0);
                    }

                    // 检查是否是二进制文件
                    file.setBinary(isBinaryFile(workspacePath, file.getPath(), commitHash));

                    files.add(file);
                }
            }

            // 统计信息
            GitCommitStats stats = new GitCommitStats();
            stats.setFilesChanged(files.size());
            stats.setAdditions(files.stream().mapToInt(GitChangedFile::getAdditions).sum());
            stats.setDeletions(files.stream().mapToInt(GitChangedFile::getDeletions).sum());

            result.setFiles(files);
            result.setStats(stats);

        } catch (Exception e) {
            logError("Failed to get commit files", e);
        }

        return result;
    }

    /**
     * 获取文件差异
     */
    public GitFileDiff getFileDiff(String workspacePath, String commitHash, String filePath) {
        GitFileDiff diff = new GitFileDiff();
        diff.setFilePath(filePath);

        try {
            // 获取文件状态
            String statusOutput = executeCommand(workspacePath,
                "git", "show", "--name-status", "--pretty=format:", commitHash, "--", filePath);
            String[] statusLines = statusOutput.split("\n");
            for (String line : statusLines) {
                if (line.trim().isEmpty()) continue;
                String[] parts = line.trim().split("\\s+");
                if (parts.length >= 2) {
                    diff.setStatus(parseFileStatus(parts[0]));
                    break;
                }
            }

            // 检查是否是二进制文件
            if (isBinaryFile(workspacePath, filePath, commitHash)) {
                diff.setBinary(true);
                diff.setOldContent(null);
                diff.setNewContent(null);
                return diff;
            }

            diff.setBinary(false);

            // 获取旧内容（父提交）
            String parentHash = getParentHash(workspacePath, commitHash);
            if (parentHash != null && !diff.getStatus().equals("added")) {
                try {
                    diff.setOldContent(executeCommand(workspacePath,
                        "git", "show", parentHash + ":" + filePath));
                } catch (Exception e) {
                    // 文件可能在父提交中不存在
                    diff.setOldContent("");
                }
            } else {
                diff.setOldContent("");
            }

            // 获取新内容
            if (!diff.getStatus().equals("deleted")) {
                try {
                    diff.setNewContent(executeCommand(workspacePath,
                        "git", "show", commitHash + ":" + filePath));
                } catch (Exception e) {
                    diff.setNewContent("");
                }
            } else {
                diff.setNewContent("");
            }

            // 设置语言
            diff.setLanguage(detectLanguage(filePath));

        } catch (Exception e) {
            logError("Failed to get file diff", e);
        }

        return diff;
    }

    /**
     * 获取分支列表
     */
    public GitBranchList getBranches(String workspacePath) {
        GitBranchList result = new GitBranchList();
        List<GitBranch> branches = new ArrayList<>();

        try {
            // 获取当前分支
            String currentBranch = executeCommand(workspacePath, "git", "rev-parse", "--abbrev-ref", "HEAD").trim();

            // 获取本地分支
            String localOutput = executeCommand(workspacePath, "git", "branch", "--format=%(refname:short)|%(objectname:short)|%(subject)");
            String[] localLines = localOutput.split("\n");
            for (String line : localLines) {
                if (line.trim().isEmpty()) continue;
                String[] parts = line.split("\\|");
                if (parts.length >= 1) {
                    GitBranch branch = new GitBranch();
                    branch.setName(parts[0].trim());
                    branch.setCurrent(branch.getName().equals(currentBranch));
                    branch.setRemote(false);

                    if (parts.length >= 3) {
                        GitBranchCommit lastCommit = new GitBranchCommit();
                        lastCommit.setHash(parts[1].trim());
                        lastCommit.setMessage(parts[2].trim());
                        branch.setLastCommit(lastCommit);
                    }

                    branches.add(branch);
                }
            }

            // 获取远程分支
            String remoteOutput = executeCommand(workspacePath, "git", "branch", "-r", "--format=%(refname:short)|%(objectname:short)|%(subject)");
            String[] remoteLines = remoteOutput.split("\n");
            for (String line : remoteLines) {
                if (line.trim().isEmpty()) continue;
                String[] parts = line.split("\\|");
                if (parts.length >= 1) {
                    GitBranch branch = new GitBranch();
                    branch.setName(parts[0].trim());
                    branch.setCurrent(false);
                    branch.setRemote(true);

                    if (parts.length >= 3) {
                        GitBranchCommit lastCommit = new GitBranchCommit();
                        lastCommit.setHash(parts[1].trim());
                        lastCommit.setMessage(parts[2].trim());
                        branch.setLastCommit(lastCommit);
                    }

                    branches.add(branch);
                }
            }

            result.setBranches(branches);

        } catch (Exception e) {
            logError("Failed to get branches", e);
        }

        return result;
    }

    /**
     * 获取指定提交版本的文件内容
     */
    public String getFileContent(String workspacePath, String commitHash, String filePath) {
        try {
            return executeCommand(workspacePath, "git", "show", commitHash + ":" + filePath);
        } catch (Exception e) {
            logError("Failed to get file content", e);
            return null;
        }
    }

    // ==================== 辅助方法 ====================

    /**
     * 执行 Git 命令
     */
    private String executeCommand(String workingDir, String... command) throws Exception {
        ProcessBuilder pb = new ProcessBuilder(command);
        pb.directory(new File(workingDir));
        pb.redirectErrorStream(true);

        Process process = pb.start();

        StringBuilder output = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream(), "UTF-8"))) {
            String line;
            while ((line = reader.readLine()) != null) {
                output.append(line).append("\n");
            }
        }

        int exitCode = process.waitFor();
        if (exitCode != 0 && output.length() == 0) {
            throw new RuntimeException("Git command failed with exit code: " + exitCode);
        }

        return output.toString();
    }

    /**
     * 获取总提交数
     */
    private int getTotalCommitCount(String workspacePath, String branch) {
        try {
            String count = executeCommand(workspacePath, "git", "rev-list", "--count",
                branch != null ? branch : "HEAD");
            return Integer.parseInt(count.trim());
        } catch (Exception e) {
            return 0;
        }
    }

    /**
     * 解析文件状态
     */
    private String parseFileStatus(String statusCode) {
        if (statusCode.startsWith("A")) return "added";
        if (statusCode.startsWith("M")) return "modified";
        if (statusCode.startsWith("D")) return "deleted";
        if (statusCode.startsWith("R")) return "renamed";
        if (statusCode.startsWith("C")) return "copied";
        if (statusCode.startsWith("?")) return "untracked";
        return "modified";
    }

    /**
     * 检查是否是二进制文件
     */
    private boolean isBinaryFile(String workspacePath, String filePath, String commitHash) {
        try {
            String output = executeCommand(workspacePath,
                "git", "diff", "--numstat", commitHash + "^", commitHash, "--", filePath);
            // 二进制文件显示为 "- - filename"
            return output.trim().startsWith("-\t-");
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * 获取父提交 hash
     */
    private String getParentHash(String workspacePath, String commitHash) {
        try {
            String output = executeCommand(workspacePath, "git", "rev-parse", commitHash + "^");
            return output.trim();
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * 检测文件语言
     */
    private String detectLanguage(String filePath) {
        String ext = filePath.substring(filePath.lastIndexOf('.') + 1).toLowerCase();
        Map<String, String> langMap = new HashMap<>();
        langMap.put("js", "javascript");
        langMap.put("jsx", "javascript");
        langMap.put("ts", "typescript");
        langMap.put("tsx", "typescript");
        langMap.put("vue", "vue");
        langMap.put("html", "html");
        langMap.put("htm", "html");
        langMap.put("css", "css");
        langMap.put("scss", "scss");
        langMap.put("sass", "scss");
        langMap.put("less", "less");
        langMap.put("json", "json");
        langMap.put("md", "markdown");
        langMap.put("py", "python");
        langMap.put("java", "java");
        langMap.put("go", "go");
        langMap.put("rs", "rust");
        langMap.put("c", "c");
        langMap.put("cpp", "cpp");
        langMap.put("h", "c");
        langMap.put("hpp", "cpp");
        langMap.put("sh", "shell");
        langMap.put("bash", "shell");
        langMap.put("yml", "yaml");
        langMap.put("yaml", "yaml");
        langMap.put("xml", "xml");
        langMap.put("sql", "sql");
        langMap.put("rb", "ruby");
        langMap.put("php", "php");
        langMap.put("swift", "swift");
        langMap.put("kt", "kotlin");
        langMap.put("scala", "scala");
        langMap.put("lua", "lua");
        langMap.put("r", "r");

        return langMap.getOrDefault(ext, "plaintext");
    }

    /**
     * 获取相对时间
     */
    private String getRelativeTime(long timestamp) {
        long now = System.currentTimeMillis();
        long diff = now - timestamp;

        long seconds = diff / 1000;
        long minutes = seconds / 60;
        long hours = minutes / 60;
        long days = hours / 24;
        long weeks = days / 7;
        long months = days / 30;
        long years = days / 365;

        if (years > 0) return years + " year" + (years > 1 ? "s" : "") + " ago";
        if (months > 0) return months + " month" + (months > 1 ? "s" : "") + " ago";
        if (weeks > 0) return weeks + " week" + (weeks > 1 ? "s" : "") + " ago";
        if (days > 0) return days + " day" + (days > 1 ? "s" : "") + " ago";
        if (hours > 0) return hours + " hour" + (hours > 1 ? "s" : "") + " ago";
        if (minutes > 0) return minutes + " minute" + (minutes > 1 ? "s" : "") + " ago";
        return "just now";
    }

    /**
     * 格式化日期
     */
    private String formatDate(long timestamp) {
        return DATE_FORMAT.format(new Date(timestamp));
    }

    /**
     * 记录错误日志
     */
    private void logError(String message, Exception e) {
        System.err.println("[GitService] " + message + ": " + e.getMessage());
    }
}