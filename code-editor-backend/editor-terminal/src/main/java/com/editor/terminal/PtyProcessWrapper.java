package com.editor.terminal;

import com.pty4j.PtyProcess;
import com.pty4j.PtyProcessBuilder;
import com.pty4j.WinSize;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

public class PtyProcessWrapper {
    private static final Logger log = LoggerFactory.getLogger(PtyProcessWrapper.class);

    private PtyProcess process;
    private OutputStream outputStream;
    private InputStream inputStream;
    private volatile boolean running = false;

    public void start(String cwd, int cols, int rows) throws IOException {
        String[] command = detectShell();
        String workingDir = cwd != null ? cwd : System.getProperty("user.home");

        // 确保工作目录存在
        File workingDirFile = new File(workingDir);
        if (!workingDirFile.exists() || !workingDirFile.isDirectory()) {
            workingDir = System.getProperty("user.home");
            workingDirFile = new File(workingDir);
        }

        Map<String, String> env = new HashMap<>(System.getenv());
        env.put("TERM", "xterm-256color");
        env.put("COLORTERM", "truecolor");
        env.put("LANG", "en_US.UTF-8");

        String[] commandWithArgs;
        if (isWindows()) {
            if (command[0].contains("powershell") || command[0].contains("pwsh")) {
                commandWithArgs = new String[]{command[0], "-NoLogo"};
            } else {
                commandWithArgs = new String[]{command[0]};
            }
        } else {
            commandWithArgs = new String[]{command[0], "-l"};
        }

        PtyProcessBuilder builder = new PtyProcessBuilder(commandWithArgs)
                .setDirectory(workingDir)
                .setEnvironment(env)
                .setConsole(false);

        this.process = builder.start();

        // 设置初始窗口大小
        if (cols > 0 && rows > 0) {
            this.process.setWinSize(new WinSize(cols, rows));
        }

        this.outputStream = process.getOutputStream();
        this.inputStream = process.getInputStream();
        this.running = true;

        log.info("PTY process started: {} in {}", command[0], workingDir);
    }

    private String[] detectShell() {
        if (isWindows()) {
            String comSpec = System.getenv("ComSpec");
            if (comSpec != null && new File(comSpec).exists()) {
                return new String[]{comSpec};
            }
            if (new File("C:\\Windows\\System32\\cmd.exe").exists()) {
                return new String[]{"C:\\Windows\\System32\\cmd.exe"};
            }
            return new String[]{"cmd.exe"};
        } else {
            String shell = System.getenv("SHELL");
            if (shell != null && new File(shell).exists()) {
                return new String[]{shell};
            }
            String[] shells = {"/bin/bash", "/bin/zsh", "/bin/sh"};
            for (String s : shells) {
                if (new File(s).exists()) {
                    return new String[]{s};
                }
            }
            return new String[]{"/bin/sh"};
        }
    }

    private boolean isWindows() {
        return System.getProperty("os.name").toLowerCase().contains("win");
    }

    public void write(String data) throws IOException {
        if (outputStream != null && running) {
            outputStream.write(data.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        }
    }

    public void resize(int cols, int rows) {
        if (process != null && running) {
            process.setWinSize(new WinSize(cols, rows));
        }
    }

    public int waitFor() throws InterruptedException {
        return process != null ? process.waitFor() : -1;
    }

    public void destroy() {
        running = false;
        if (process != null) {
            process.destroy();
        }
    }

    public InputStream getInputStream() {
        return inputStream;
    }

    public boolean isRunning() {
        return running && process != null && process.isAlive();
    }
}
