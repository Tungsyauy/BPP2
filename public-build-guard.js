/**
 * UI + navigation guards when BPP_FEATURE_FLAGS.publicBuild is true.
 */
(function () {
    function flags() {
        return window.BPP_FEATURE_FLAGS || {};
    }

    function isPublicBuild() {
        return flags().publicBuild === true;
    }

    const PUBLIC_BLOCKED_SCREENS = new Set([
        "iv7-i7-type",
        "i7-sharp-i7-type",
        "ii7-v7-type",
        "i-dim-to-i-type",
        "biii-to-ii-type",
    ]);

    const PHRASE_TYPE_BUTTONS_TO_HIDE = [
        "iv7-i7-family-btn",
        "biii-to-ii-btn",
        "ii7-v7-family-btn",
    ];

    const BLOCKED_PHRASE_TYPE_PREFIXES = [
        "iv7_iv_sharp_i7",
        "i7_sharp_i7",
        "long_i7_sharp",
        "ii7_",
        "iii_to_biii",
        "long_iii_to_biii",
        "biii_to_ii",
        "long_biii_to_ii",
        "iv7_to_iv_sharp",
        "long_iv7_to_iv_sharp",
        "iv_sharp_half_dim",
        "long_iv_sharp_half",
    ];

    function isPhraseTypeBlocked(phraseType) {
        if (!isPublicBuild() || !phraseType) return false;
        return BLOCKED_PHRASE_TYPE_PREFIXES.some(
            (prefix) => phraseType === prefix || phraseType.startsWith(prefix)
        );
    }

    function applyHomePageRestrictions() {
        if (!isPublicBuild()) return;
        const voicingLink = document.querySelector(
            'a[href*="Chord Practice Program"], a[href*="messiaen-voicings"]'
        );
        if (voicingLink) {
            voicingLink.remove();
        }
        const title = document.querySelector(".title");
        if (title && /voicing/i.test(title.textContent)) {
            title.textContent = "Lines";
        }
    }

    function applyLinesPageRestrictions() {
        if (!isPublicBuild()) return;
        PHRASE_TYPE_BUTTONS_TO_HIDE.forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.classList.add("hidden");
        });
    }

    function guardVoicingAppEntry() {
        if (!isPublicBuild()) return;
        const linesHref = document.querySelector('a[href*="lines.html"]')?.getAttribute("href");
        const target = linesHref || "../lines.html";
        location.replace(target);
    }

    window.BPPPublicBuild = {
        isPublicBuild,
        isPhraseTypeBlocked,
        isScreenBlocked(screenName) {
            return isPublicBuild() && PUBLIC_BLOCKED_SCREENS.has(screenName);
        },
        applyHomePageRestrictions,
        applyLinesPageRestrictions,
        guardVoicingAppEntry,
    };

    function runPageGuards() {
        const page = document.body?.dataset?.bppPage;
        if (page === "home") applyHomePageRestrictions();
        // lines: applyLinesPageRestrictions runs from app.js after setupEventListeners
        if (page === "voicing") guardVoicingAppEntry();
    }

    if (document.body?.dataset?.bppPage === "voicing") {
        guardVoicingAppEntry();
    }
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", runPageGuards);
    } else {
        runPageGuards();
    }
})();