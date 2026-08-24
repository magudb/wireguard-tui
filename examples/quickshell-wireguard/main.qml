// Quickshell widget: WireGuard status (wireguard-tui)
//
// A minimal panel widget for the top-right corner:
//   - glyph + tunnel count, colored by state (green / amber / dim)
//   - hover expands a flyout tooltip with per-tunnel throughput and
//     handshake age (data from the wireguard-status script, see main.js)
//   - click launches the wireguard-tui TUI
//
// Tune the corner via `position` ("top-left", "top-right", "bottom", ...),
// the bar height via the `headerHeight` property, and colors below.

import QtQuick 2.15
import org.quickshell 0.1

QsWindow {
    id: root
    name: "wireguard-tui"
    layer: "layer-shell-top-layer"
    flags: ["panel"]
    position: "top-right"
    preventFocus: true
    preventMove: true

    readonly property real headerHeight: 36

    width: Math.max(headerBand.width, content.expanded ? flyout.width : 0, 44)
    height: headerHeight + (content.expanded ? 4 + flyout.height : 0)

    Rectangle {
        id: content
        anchors.fill: parent
        color: "transparent"

        property bool expanded: false

        Column {
            id: col
            anchors.left: parent.left
            anchors.top: parent.top
            spacing: 4

            // Header band: fixed height so the glyph stays vertically
            // centered even while the flyout expands the window.
            Item {
                id: headerBand
                width: headerText.implicitWidth + 24
                height: root.headerHeight
                Text {
                    id: headerText
                    anchors.centerIn: parent
                    text: wg.text
                    font.pixelSize: 14
                    color: wg.cls === "connected" ? "#8bc34a"
                          : wg.cls === "warning"   ? "#ffb74d"
                          : "#888"
                }
            }

            // Tooltip flyout, shown on hover.
            Rectangle {
                id: flyout
                visible: content.expanded
                width: flyoutText.width + 16
                height: flyoutText.implicitHeight + 12
                radius: 6
                color: "#16161e"
                border.color: "#2f2f3a"
                border.width: 1

                Text {
                    id: flyoutText
                    x: 8
                    y: (parent.height - implicitHeight) / 2
                    width: Math.min(implicitWidth, 280)
                    color: "#c8c8d0"
                    font.pixelSize: 11
                    text: wg.tooltip
                }
            }
        }

        Timer {
            id: hideTimer
            interval: 350
            onTriggered: content.expanded = false
        }

        MouseArea {
            anchors.fill: parent
            hoverEnabled: true
            onClicked: launchTui()
            onEntered: {
                hideTimer.stop();
                content.expanded = true;
            }
            onExited: {
                if (content.expanded)
                    hideTimer.start();
            }
        }
    }
}
