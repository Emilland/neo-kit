// Neo Kit panel for After Effects (ExtendScript + ScriptUI).
(function (thisObj) {
    var LABELS = [
        ["luts", "LUT-lar"],
        ["transitions", "Ke\u00e7idl\u0259r"],
        ["text", "Text boxlar"],
        ["subtitles", "Altyaz\u0131lar"],
        ["effects", "Effektl\u0259r"]
    ];

    function readStatus() {
        var file = new File(Folder.userData.fsName + "/Neo Kit/status.txt");
        if (!file.exists) return null;
        file.encoding = "UTF-8";
        if (!file.open("r")) return null;
        var lines = file.read().split("\n");
        file.close();
        var status = {};
        for (var i = 0; i < lines.length; i++) {
            var at = lines[i].indexOf("=");
            if (at > 0) status[lines[i].substring(0, at)] = lines[i].substring(at + 1).replace(/\r$/, "");
        }
        return status;
    }

    // The app refreshes the file every 10 seconds, so an old time means that it is closed.
    function isRunning(status) {
        return status.running === "1" && new Date().getTime() - Number(status.time) < 30000;
    }

    function build(container) {
        var win = container instanceof Panel
            ? container
            : new Window("palette", "Neo Kit", undefined, { resizeable: true });
        win.orientation = "column";
        win.alignChildren = ["fill", "top"];
        win.margins = 14;
        var state = win.add("statictext", undefined, "", { multiline: true });
        state.preferredSize = [240, 34];
        var counts = win.add("statictext", undefined, "", { multiline: true });
        counts.preferredSize = [240, 90];
        var button = win.add("button", undefined, "Yenil\u0259");

        function refresh() {
            var status = readStatus();
            if (!status) {
                state.text = "Neo Kit t\u0259tbiqi h\u0259l\u0259 a\u00e7\u0131lmay\u0131b.";
                counts.text = "";
                return;
            }
            state.text = isRunning(status) ? "Neo Kit " + status.version + " a\u00e7\u0131qd\u0131r." : "Neo Kit ba\u011fl\u0131d\u0131r. T\u0259tbiqi a\u00e7.";
            var text = [];
            for (var i = 0; i < LABELS.length; i++) {
                text.push(LABELS[i][1] + ": " + (status["count." + LABELS[i][0]] || "0"));
            }
            counts.text = text.join("\n");
        }

        button.onClick = refresh;
        refresh();
        win.layout.layout(true);
        win.onResizing = win.onResize = function () { this.layout.resize(); };
        if (win instanceof Window) {
            win.center();
            win.show();
        }
        return win;
    }

    build(thisObj);
})(this);
