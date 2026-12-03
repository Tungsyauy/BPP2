/**
 * Local dev (localhost / 127.0.0.1): full UI.
 * GitHub Pages and other hosts: hide Voicings + IV7–I7 family phrase types.
 */
(function () {
    const host = typeof location !== "undefined" ? location.hostname : "";
    const isLocalDev =
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "" ||
        host.endsWith(".local") ||
        host.startsWith("192.168.") ||
        host.startsWith("10.") ||
        host === "[::1]";

    window.BPP_FEATURE_FLAGS = {
        publicBuild: !isLocalDev,
        enableVoicings: isLocalDev,
        enableAdvancedPhraseTypes: isLocalDev,
    };
})();