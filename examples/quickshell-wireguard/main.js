// Quickshell widget for wireguard-tui (Omarchy 4)
//
// Polls the shared status script `wireguard-status` (examples/wireguard-status,
// installed on PATH) via a long-lived shell loop and publishes the result to
// QML as the `wg` object:
//
//   wg.icon     string   glyph shown in the bar (change below)
//   wg.count    number   active tunnels
//   wg.text     string   icon + count
//   wg.tooltip  string   multi-line details from the status script
//   wg.cls      string   "connected" | "warning" | "disconnected"
//
// Clicking the widget launches wireguard-tui: it prefers
// ~/.local/bin/wireguard-tui-launch (floating terminal, see README) and falls
// back to xdg-terminal-exec + sudo.
//
// INSTALL
//   cp examples/quickshell-wireguard/main.js main.qml ~/.config/wireguard-tui/
//   cp examples/wireguard-status ~/.local/bin/wireguard-status && chmod +x ~/.local/bin/wireguard-status
//   cp examples/quickshell-wireguard/wireguard-tui-widget.service ~/.config/systemd/user/
//   systemctl --user daemon-reload && systemctl --user enable --now wireguard-tui-widget.service

const POLL_INTERVAL = 5; // seconds between status polls
const STATUS_CMD = "wireguard-status";
const ICON = "🛡"; // bar glyph; use "WG" if emoji fonts are not available

window.wg = {
    icon: ICON,
    count: 0,
    text: ICON,
    tooltip: "WireGuard: starting…",
    cls: "disconnected",
};

function applyState(obj) {
    const count = Number(obj.count) || 0;
    // Reassign a fresh object so QML bindings always pick up the change.
    window.wg = {
        icon: ICON,
        count: count,
        text: count > 1 ? ICON + " " + count : ICON,
        tooltip: obj.tooltip || "WireGuard",
        cls: obj.class || "disconnected",
    };
}

function startPoller() {
    // One long-lived process instead of re-spawning: avoids overlapping polls
    // and works with a plain QuickJS runtime (no timers needed).
    // If the status script is missing, emit a visible error line instead.
    const loop =
        "while :; do " +
        "if command -v " + STATUS_CMD + " >/dev/null 2>&1; then " +
        STATUS_CMD + " 2>/dev/null; " +
        "else " +
        'printf \'{"count":0,"class":"disconnected","tooltip":"WireGuard: status script not found","text":"?"}\\n\'; ' +
        "fi; sleep " + POLL_INTERVAL + "; done";

    let buffer = "";
    const proc = shell.spawn("sh", ["-c", loop], {
        stdout: "pipe",
        stderr: "null",
    });

    proc.onStdout((chunk) => {
        buffer += chunk;
        let i;
        while ((i = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, i).trim();
            buffer = buffer.slice(i + 1);
            if (!line) continue;
            try {
                applyState(JSON.parse(line));
            } catch (e) {
                // Ignore malformed lines (e.g. partial output).
            }
        }
    });

    proc.onExit(() => {
        window.wg = {
            icon: ICON,
            count: 0,
            text: ICON,
            tooltip: "WireGuard: status poller failed",
            cls: "disconnected",
        };
    });
}

startPoller();

window.launchTui = function () {
    try {
        shell.spawn(
            "sh",
            [
                "-c",
                "command -v wireguard-tui-launch >/dev/null 2>&1 && " +
                    "exec wireguard-tui-launch || " +
                    "exec xdg-terminal-exec --app-id=org.omarchy.wireguard-tui " +
                    "-e 'sudo wireguard-tui'",
            ],
            { stdout: "null", stderr: "null" }
        );
    } catch (e) {
        // Launch failed; nothing to do.
    }
};
