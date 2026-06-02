package com.editor.extensions.agent.tools;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import java.util.regex.PatternSyntaxException;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * 内容搜索工具 (Grep)
 */
@Slf4j
@Component
public class GrepTool implements Tool {
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public String getName() {
        return "grep";
    }

    @Override
    public String getDescription() {
        return "Search for text patterns in files. Supports regular expressions.";
    }

    @Override
    public ObjectNode getInputSchema() {
        ObjectNode schema = objectMapper.createObjectNode();
        ObjectNode properties = objectMapper.createObjectNode();

        // pattern property
        ObjectNode patternProp = objectMapper.createObjectNode();
        patternProp.put("type", "string");
        patternProp.put("description", "The pattern to search for (supports regex)");
        properties.set("pattern", patternProp);

        // path property (optional)
        ObjectNode pathProp = objectMapper.createObjectNode();
        pathProp.put("type", "string");
        pathProp.put("description", "The file or directory to search in (defaults to project root)");
        properties.set("path", pathProp);

        // type property (optional)
        ObjectNode typeProp = objectMapper.createObjectNode();
        typeProp.put("type", "string");
        typeProp.put("description", "File extension to filter (e.g., 'js', 'ts', 'java')");
        properties.set("type", typeProp);

        // ignore_case property (optional)
        ObjectNode ignoreCaseProp = objectMapper.createObjectNode();
        ignoreCaseProp.put("type", "boolean");
        ignoreCaseProp.put("description", "Case insensitive search (default: false)");
        properties.set("ignore_case", ignoreCaseProp);

        schema.set("properties", properties);

        ArrayNode required = objectMapper.createArrayNode();
        required.add("pattern");
        schema.set("required", required);

        return schema;
    }

    @Override
    public ToolResult execute(JsonNode input, ToolContext context) {
        // 检查参数是否存在
        if (input == null || !input.has("pattern") || input.get("pattern") == null) {
            return ToolResult.error("Missing required parameter: pattern");
        }

        String pattern = input.get("pattern").asText();
        if (pattern == null || pattern.trim().isEmpty()) {
            return ToolResult.error("Pattern cannot be empty");
        }

        String searchPath = input.has("path") && input.get("path") != null
                ? input.get("path").asText()
                : null;
        String fileType = input.has("type") && input.get("type") != null
                ? input.get("type").asText()
                : null;
        boolean ignoreCase = input.has("ignore_case") && input.get("ignore_case") != null
                && input.get("ignore_case").asBoolean();

        try {
            Path basePath = resolvePath(searchPath, context);

            if (!Files.exists(basePath)) {
                return ToolResult.error("Path not found: " + basePath);
            }

            // 编译正则表达式
            int flags = ignoreCase ? Pattern.CASE_INSENSITIVE : 0;
            Pattern regex;
            try {
                regex = Pattern.compile(pattern, flags);
            } catch (PatternSyntaxException e) {
                return ToolResult.error("Invalid regex pattern: " + e.getMessage());
            }

            List<SearchResult> results = new ArrayList<>();

            if (Files.isRegularFile(basePath)) {
                // 搜索单个文件
                searchInFile(basePath, regex, results);
            } else if (Files.isDirectory(basePath)) {
                // 搜索目录
                try (Stream<Path> paths = Files.walk(basePath)) {
                    paths.filter(Files::isRegularFile)
                            .filter(p -> fileType == null || p.toString().endsWith("." + fileType))
                            .forEach(p -> searchInFile(p, regex, results));
                }
            }

            log.info("Grep search '{}' found {} matches", pattern, results.size());

            if (results.isEmpty()) {
                return ToolResult.success("No matches found for pattern: " + pattern);
            }

            StringBuilder result = new StringBuilder();
            result.append("Found ").append(results.size()).append(" match(es):\n\n");

            for (SearchResult sr : results) {
                result.append(sr.filePath).append(":").append(sr.lineNumber).append(": ")
                        .append(sr.line).append("\n");
            }

            return ToolResult.success(result.toString());

        } catch (IOException e) {
            log.error("Failed to search for pattern: {}", pattern, e);
            return ToolResult.error("Failed to search: " + e.getMessage());
        }
    }

    /**
     * 在文件中搜索
     */
    private void searchInFile(Path file, Pattern pattern, List<SearchResult> results) {
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(Files.newInputStream(file), StandardCharsets.UTF_8))) {

            String line;
            int lineNumber = 0;
            while ((line = reader.readLine()) != null) {
                lineNumber++;
                if (pattern.matcher(line).find()) {
                    results.add(new SearchResult(file.toString(), lineNumber, line.trim()));
                }
            }

        } catch (IOException e) {
            // Skip files that can't be read
            log.debug("Cannot read file: {}", file);
        }
    }

    /**
     * 解析路径
     */
    private Path resolvePath(String path, ToolContext context) {
        if (path == null || path.isEmpty()) {
            return context.getProjectPath();
        }

        Path resolved = Path.of(path);
        if (!resolved.isAbsolute() && context.getProjectPath() != null) {
            resolved = context.getProjectPath().resolve(path);
        }

        return resolved.normalize();
    }

    /**
     * 搜索结果
     */
    private static class SearchResult {
        String filePath;
        int lineNumber;
        String line;

        SearchResult(String filePath, int lineNumber, String line) {
            this.filePath = filePath;
            this.lineNumber = lineNumber;
            this.line = line;
        }
    }
}
