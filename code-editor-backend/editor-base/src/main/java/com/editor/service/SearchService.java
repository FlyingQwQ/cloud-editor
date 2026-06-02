package com.editor.service;

import com.editor.dto.SearchRequest;
import com.editor.dto.SearchResult;
import com.editor.dto.ReplaceRequest;
import com.editor.dto.ReplaceResult;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.charset.Charset;
import java.nio.charset.MalformedInputException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class SearchService {

    // 默认排除的目录
    private static final Set<String> DEFAULT_EXCLUDES = Set.of(
        "node_modules", ".git", ".svn", ".hg",
        "dist", "build", "target", "out",
        "__pycache__", ".idea", ".vscode",
        ".next", ".nuxt", "vendor", "Pods"
    );

    // 二进制文件扩展名（跳过）
    private static final Set<String> BINARY_EXTENSIONS = Set.of(
        "exe", "dll", "so", "dylib", "class", "jar", "war",
        "zip", "tar", "gz", "rar", "7z", "npm",
        "png", "jpg", "jpeg", "gif", "ico", "svg", "webp", "bmp",
        "mp3", "mp4", "wav", "avi", "mkv", "mov", "wmv",
        "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx",
        "sqlite", "db", "lock", "woff", "woff2", "ttf", "eot"
    );

    public List<SearchResult> searchInFiles(SearchRequest request) throws IOException {
        List<SearchResult> results = new ArrayList<>();
        Path rootPath = Paths.get(request.getPath());

        if (!Files.exists(rootPath) || !Files.isDirectory(rootPath)) {
            return results;
        }

        // 构建搜索模式
        Pattern pattern = buildSearchPattern(
            request.getQuery(),
            request.isMatchCase(),
            request.isMatchWholeWord(),
            request.isUseRegex()
        );

        // 合并排除模式
        Set<String> excludeSet = new HashSet<>(DEFAULT_EXCLUDES);
        if (request.getExcludePatterns() != null) {
            excludeSet.addAll(request.getExcludePatterns());
        }

        // 遍历文件
        Files.walkFileTree(rootPath, new SimpleFileVisitor<Path>() {
            @Override
            public FileVisitResult preVisitDirectory(Path dir, BasicFileAttributes attrs) {
                String dirName = dir.getFileName().toString();
                if (excludeSet.contains(dirName)) {
                    return FileVisitResult.SKIP_SUBTREE;
                }
                return FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                if (isTextFile(file) && matchesIncludePattern(file, request.getIncludePatterns())) {
                    searchInFile(file, pattern, results);
                }
                return FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult visitFileFailed(Path file, IOException exc) {
                return FileVisitResult.CONTINUE;
            }
        });

        return results;
    }

    private Pattern buildSearchPattern(String query, boolean matchCase,
                                        boolean wholeWord, boolean useRegex) {
        int flags = matchCase ? 0 : Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
        String patternStr;

        if (useRegex) {
            patternStr = query;
        } else if (wholeWord) {
            patternStr = "\\b" + Pattern.quote(query) + "\\b";
        } else {
            patternStr = Pattern.quote(query);
        }

        return Pattern.compile(patternStr, flags);
    }

    private boolean isTextFile(Path path) {
        String fileName = path.getFileName().toString();
        int dotIndex = fileName.lastIndexOf('.');
        if (dotIndex > 0 && dotIndex < fileName.length() - 1) {
            String ext = fileName.substring(dotIndex + 1).toLowerCase();
            return !BINARY_EXTENSIONS.contains(ext);
        }
        return true;
    }

    private boolean matchesIncludePattern(Path file, List<String> includePatterns) {
        if (includePatterns == null || includePatterns.isEmpty()) {
            return true;
        }

        String fileName = file.getFileName().toString();
        for (String pattern : includePatterns) {
            if (matchesGlobPattern(fileName, pattern)) {
                return true;
            }
        }
        return false;
    }

    private boolean matchesGlobPattern(String fileName, String pattern) {
        // 简单的 glob 模式匹配
        if (pattern.startsWith("*.")) {
            String ext = pattern.substring(2);
            return fileName.endsWith("." + ext);
        }
        return fileName.equals(pattern);
    }

    private void searchInFile(Path filePath, Pattern pattern, List<SearchResult> results) {
        try {
            List<String> lines = Files.readAllLines(filePath, StandardCharsets.UTF_8);
            for (int lineNum = 0; lineNum < lines.size(); lineNum++) {
                String line = lines.get(lineNum);
                Matcher matcher = pattern.matcher(line);
                while (matcher.find()) {
                    results.add(new SearchResult(
                        filePath.toString(),
                        filePath.getFileName().toString(),
                        lineNum + 1,
                        line,
                        matcher.start(),
                        matcher.end() - matcher.start()
                    ));
                }
            }
        } catch (MalformedInputException e) {
            // 忽略编码错误的文件（可能是二进制）
        } catch (IOException e) {
            // 忽略无法读取的文件
        }
    }

    public ReplaceResult replaceInFiles(ReplaceRequest request) throws IOException {
        int filesModified = 0;
        int replacementsCount = 0;

        Path rootPath = Paths.get(request.getPath());
        if (!Files.exists(rootPath) || !Files.isDirectory(rootPath)) {
            return new ReplaceResult(0, 0);
        }

        Pattern pattern = buildSearchPattern(
            request.getSearchQuery(),
            request.isMatchCase(),
            request.isMatchWholeWord(),
            request.isUseRegex()
        );

        String replacement = request.getReplaceQuery() != null ? request.getReplaceQuery() : "";

        List<Path> filesToModify = new ArrayList<>();

        // 先收集需要修改的文件
        Files.walkFileTree(rootPath, new SimpleFileVisitor<Path>() {
            @Override
            public FileVisitResult preVisitDirectory(Path dir, BasicFileAttributes attrs) {
                String dirName = dir.getFileName().toString();
                if (DEFAULT_EXCLUDES.contains(dirName)) {
                    return FileVisitResult.SKIP_SUBTREE;
                }
                return FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                if (isTextFile(file)) {
                    try {
                        String content = Files.readString(file, StandardCharsets.UTF_8);
                        Matcher matcher = pattern.matcher(content);
                        if (matcher.find()) {
                            filesToModify.add(file);
                        }
                    } catch (IOException e) {
                        // 忽略
                    }
                }
                return FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult visitFileFailed(Path file, IOException exc) {
                return FileVisitResult.CONTINUE;
            }
        });

        // 执行替换
        for (Path file : filesToModify) {
            try {
                String content = Files.readString(file, StandardCharsets.UTF_8);
                Matcher matcher = pattern.matcher(content);
                StringBuffer sb = new StringBuffer();
                int count = 0;

                while (matcher.find()) {
                    matcher.appendReplacement(sb, Matcher.quoteReplacement(replacement));
                    count++;
                }
                matcher.appendTail(sb);

                if (count > 0) {
                    Files.writeString(file, sb.toString(), StandardCharsets.UTF_8);
                    filesModified++;
                    replacementsCount += count;
                }
            } catch (IOException e) {
                // 忽略
            }
        }

        return new ReplaceResult(filesModified, replacementsCount);
    }
}
