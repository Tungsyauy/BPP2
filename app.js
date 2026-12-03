// app.js - Main application logic for the Bebop Practice Program

// Application state
let skipHistoryPush = false;

let appState = {
    currentScreen: null,
    screenHistory: [],
    mode: null,              // 'random' or 'designate'
    selectedKey: null,       // Selected key for designate mode
    phraseType: null,        // Selected phrase type
    chordType: null,         // For 7sus4 phrases
    length: null,            // 'short' or 'long'
    useRandomCycling: false, // For random mode
    currentPhrase: null,     // Current generated phrase
    isPartialShown: false,   // Whether partial phrase is shown
    isFullShown: false       // Whether full phrase is shown
};

// Global variables for phrase display
let currentPhraseData = null;
let currentPhraseType = null;
let showingPartialPhrase = true;

// Add orientation change handling
let currentOrientation = window.orientation || 0;
let notationRendered = false;

function handleOrientationChange() {
    const newOrientation = window.orientation || 0;
    if (newOrientation !== currentOrientation) {
        currentOrientation = newOrientation;
        console.log('Orientation changed to:', newOrientation);
        
        // Re-render notation if it's currently displayed
        if (notationRendered && currentPhraseData) {
            // Longer delay to ensure orientation change is complete
            setTimeout(() => {
                console.log('Re-rendering notation after orientation change');
                updatePhraseDisplay();
            }, 300); // Increased delay for better stability
        }
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    preventZoomAndScaling();
});

// Comprehensive zoom and scaling prevention
function preventZoomAndScaling() {
    // Prevent pinch zoom on the entire document
    document.addEventListener('touchstart', function(event) {
        if (event.touches.length > 1) {
            event.preventDefault();
        }
    }, { passive: false });

    document.addEventListener('touchmove', function(event) {
        if (event.touches.length > 1) {
            event.preventDefault();
        }
    }, { passive: false });

    document.addEventListener('touchend', function(event) {
        if (event.touches.length > 1) {
            event.preventDefault();
        }
    }, { passive: false });

    // Prevent double-tap zoom
    let lastTouchEnd = 0;
    document.addEventListener('touchend', function(event) {
        const now = (new Date()).getTime();
        if (now - lastTouchEnd <= 300) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    }, { passive: false });

    // Prevent zoom with keyboard shortcuts
    document.addEventListener('keydown', function(event) {
        if ((event.ctrlKey || event.metaKey) && (event.key === '+' || event.key === '-' || event.key === '0')) {
            event.preventDefault();
        }
    });

    // Prevent context menu on long press
    document.addEventListener('contextmenu', function(event) {
        event.preventDefault();
    });
}

function initializeApp() {
    setupEventListeners();
    window.BPPPublicBuild?.applyLinesPageRestrictions?.();

    // Add orientation change event listeners
    window.addEventListener('orientationchange', handleOrientationChange);
    window.addEventListener('resize', handleOrientationChange);

    // Initialize orientation detection
    currentOrientation = window.orientation || 0;

    showScreen('mode', { recordHistory: false });
}

function navigateBack() {
    if (!appState.screenHistory.length) {
        return;
    }
    const previous = appState.screenHistory.pop();
    skipHistoryPush = true;
    showScreen(previous, { recordHistory: false });
}

function setupEventListeners() {
    // Mode selection screen is now the first screen

    // Mode selection
    document.getElementById('random-btn').addEventListener('click', () => {
        appState.mode = 'random';
        appState.useRandomCycling = true;
        showScreen('phrase-type');
    });

    document.getElementById('designate-btn').addEventListener('click', () => {
        appState.mode = 'designate';
        appState.useRandomCycling = false;
        showScreen('key');
    });

    // Key selection
    document.querySelectorAll('.key-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            appState.selectedKey = btn.dataset.key;
            showScreen('phrase-type');
        });
    });

    // Phrase type selection
    document.getElementById('7sus4-btn').addEventListener('click', () => {
        console.log('7sus4 button clicked');
        appState.phraseType = '7sus4';
        appState.chordType = null; // Reset chord type
        console.log('App state after 7sus4 selection:', appState);
        showScreen('chord-type');
    });

    document.getElementById('major-btn').addEventListener('click', () => {
        console.log('major button clicked');
        appState.phraseType = 'major';
        appState.chordType = null; // Reset chord type
        console.log('App state after major selection:', appState);
        showScreen('length');
    });

    document.getElementById('25s-btn').addEventListener('click', () => {
        console.log('25s button clicked');
        showScreen('25-type');
    });

    document.getElementById('iv7-i7-family-btn').addEventListener('click', () => {
        appState.phraseType = null;
        showScreen('iv7-i7-type');
    });

    document.getElementById('biii-to-ii-btn').addEventListener('click', () => {
        appState.phraseType = 'biii_to_ii';
        appState.length = 'long';
        navigateToGenerator();
    });

    document.getElementById('ii7-v7-family-btn').addEventListener('click', () => {
        appState.phraseType = null;
        showScreen('ii7-v7-type');
    });

    document.getElementById('ii7-v7-type-return').addEventListener('click', navigateBack);

    document.getElementById('ii7-v7-i7-btn').addEventListener('click', () => {
        appState.phraseType = 'ii7_v7_i7';
        appState.length = 'long';
        navigateToGenerator();
    });

    document.getElementById('ii7-bii7-i7-btn').addEventListener('click', () => {
        appState.phraseType = 'ii7_bii7_i7';
        appState.length = 'long';
        navigateToGenerator();
    });

    document.getElementById('ii7-bii7-ii7-btn').addEventListener('click', () => {
        appState.phraseType = 'ii7_bii7_ii7';
        appState.length = 'long';
        navigateToGenerator();
    });

    document.getElementById('ii7-bvii-i-i-btn').addEventListener('click', () => {
        appState.phraseType = 'ii7_bvii_i_i';
        appState.length = 'long';
        navigateToGenerator();
    });

    document.getElementById('iv7-i7-type-return').addEventListener('click', navigateBack);
    document.getElementById('i7-sharp-i7-type-return').addEventListener('click', navigateBack);

    document.getElementById('iv7-iv-sharp-i7-btn').addEventListener('click', () => {
        appState.phraseType = 'iv7_iv_sharp_i7';
        showScreen('length');
    });

    document.getElementById('i7-sharp-i7-family-btn').addEventListener('click', () => {
        showScreen('i7-sharp-i7-type');
    });

    document.getElementById('i7-sharp-i7-hash-btn').addEventListener('click', () => {
        appState.phraseType = 'i7_sharp_i7_hash';
        appState.length = 'long';
        navigateToGenerator();
    });

    document.getElementById('i7-sharp-i7-ii7-btn').addEventListener('click', () => {
        appState.phraseType = 'i7_sharp_i7_ii7';
        appState.length = 'long';
        navigateToGenerator();
    });

    document.getElementById('i7-sharp-i7-land-i7-btn').addEventListener('click', () => {
        appState.phraseType = 'i7_sharp_i7_i7';
        appState.length = 'long';
        navigateToGenerator();
    });

    document.getElementById('major-25-btn').addEventListener('click', () => {
        console.log('major-25 button clicked');
        appState.phraseType = 'major_25';
        appState.chordType = null; // Reset chord type
        console.log('App state after major-25 selection:', appState);
        showScreen('length');
    });

    document.getElementById('minor-25-btn').addEventListener('click', () => {
        console.log('minor-25 button clicked');
        appState.phraseType = 'minor_25';
        appState.chordType = null; // Reset chord type
        console.log('App state after minor-25 selection:', appState);
        showScreen('length');
    });

    // Chord type selection (7sus4)
    document.getElementById('minor-chord-btn').addEventListener('click', () => {
        console.log('minor chord button clicked');
        appState.chordType = 'minor';
        console.log('App state after minor chord selection:', appState);
        showScreen('length');
    });

    document.getElementById('dominant-chord-btn').addEventListener('click', () => {
        console.log('dominant chord button clicked');
        appState.chordType = 'dominant';
        console.log('App state after dominant chord selection:', appState);
        showScreen('length');
    });

    document.getElementById('half-dim-chord-btn').addEventListener('click', () => {
        console.log('half-dim chord button clicked');
        appState.chordType = 'half_dim';
        console.log('App state after half-dim chord selection:', appState);
        showScreen('length');
    });

    document.getElementById('random-chord-btn').addEventListener('click', () => {
        console.log('random chord button clicked');
        appState.chordType = 'random';
        console.log('App state after random chord selection:', appState);
        showScreen('length');
    });

    // Length selection
    document.getElementById('short-btn').addEventListener('click', () => {
        console.log('short button clicked');
        appState.length = 'short';
        console.log('App state after short selection:', appState);
        console.log('About to navigate to generator');
        navigateToGenerator();
    });

    document.getElementById('long-btn').addEventListener('click', () => {
        console.log('long button clicked');
        appState.length = 'long';
        console.log('App state after long selection:', appState);
        console.log('About to navigate to generator');
        navigateToGenerator();
    });

    // Phrase generator controls - now handled by toggle button

    // Toggle phrase button
    const toggleButton = document.getElementById('toggle-phrase-btn');
    if (toggleButton) {
        toggleButton.addEventListener('click', handleTogglePhrase);
    }

    // Return arrows (mode-return uses link to index.html)
    document.getElementById('key-return').addEventListener('click', navigateBack);
    document.getElementById('phrase-type-return').addEventListener('click', navigateBack);
    document.getElementById('chord-type-return').addEventListener('click', navigateBack);
    document.getElementById('25-type-return').addEventListener('click', navigateBack);
    document.getElementById('tritone-sub-25-type-return').addEventListener('click', navigateBack);
    document.getElementById('biii-to-ii-type-return').addEventListener('click', navigateBack);
    document.getElementById('i-dim-to-i-type-return').addEventListener('click', navigateBack);
    document.getElementById('length-return').addEventListener('click', navigateBack);
    document.getElementById('phrase-generator-return').addEventListener('click', navigateBack);

    // Keyboard navigation (PC mode)
    document.addEventListener('keydown', handleKeyPress);
}

// Handle keyboard input for PC mode
function handleKeyPress(event) {
    if (event.key === 'Escape' || event.key === 'Delete' || event.key === 'Backspace') {
        handleBackNavigation();
    } else if (event.key === 'Enter' || event.key === ' ') {
        if (appState.currentScreen === 'phrase-generator') {
            if (!appState.isFullShown) {
                showFullPhrase();
            } else {
                generateNextPhrase();
            }
        }
    }
}

function handleBackNavigation() {
    console.log('Back navigation triggered from screen:', appState.currentScreen);
    navigateBack();
}

function showScreen(screenName, options = {}) {
    if (window.BPPPublicBuild?.isScreenBlocked?.(screenName)) {
        console.warn("Screen blocked on public build:", screenName);
        if (screenName !== "phrase-type") {
            showScreen("phrase-type", { ...options, recordHistory: false });
        }
        return;
    }
    const recordHistory = options.recordHistory !== false;
    if (recordHistory && !skipHistoryPush &&
        appState.currentScreen && appState.currentScreen !== screenName) {
        appState.screenHistory.push(appState.currentScreen);
    }
    skipHistoryPush = false;

    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.add('hidden');
    });

    const screenEl = document.getElementById(screenName + '-screen');
    if (!screenEl) {
        console.error('Unknown screen:', screenName);
        return;
    }
    screenEl.classList.remove('hidden');
    appState.currentScreen = screenName;

    updateScreenTitles();
}

function updateScreenTitles() {
    // Update phrase type screen title
    if (appState.mode === 'designate' && appState.selectedKey) {
        document.getElementById('phrase-type-title').textContent = 
            `Key of ${appState.selectedKey}: Choose Phrase Type`;
    } else if (appState.mode === 'random') {
        document.getElementById('phrase-type-title').textContent = 'Random Key: Choose Phrase Type';
    } else {
        document.getElementById('phrase-type-title').textContent = 'Choose Phrase Type';
    }

    // Update chord type screen title
    if (appState.mode === 'designate' && appState.selectedKey) {
        document.getElementById('chord-type-title').textContent = 
            `Key of ${appState.selectedKey}: Choose 7sus4 Chord Type`;
    } else if (appState.mode === 'random') {
        document.getElementById('chord-type-title').textContent = 'Random Key: Choose 7sus4 Chord Type';
    } else {
        document.getElementById('chord-type-title').textContent = 'Choose 7sus4 Chord Type';
    }

    // Update 25-type screen title
    if (appState.mode === 'designate' && appState.selectedKey) {
        document.getElementById('25-type-title').textContent = 
            `Key of ${appState.selectedKey}: Choose 25 Type`;
    } else if (appState.mode === 'random') {
        document.getElementById('25-type-title').textContent = 'Random Key: Choose 25 Type';
    } else {
        document.getElementById('25-type-title').textContent = 'Choose 25 Type';
    }

    // Update tritone-sub-25-type screen title
    if (appState.mode === 'designate' && appState.selectedKey) {
        document.getElementById('tritone-sub-25-type-title').textContent = 
            `Key of ${appState.selectedKey}: Choose Tritone-sub 25 Type`;
    } else if (appState.mode === 'random') {
        document.getElementById('tritone-sub-25-type-title').textContent = 'Random Key: Choose Tritone-sub 25 Type';
    } else {
        document.getElementById('tritone-sub-25-type-title').textContent = 'Choose Tritone-sub 25 Type';
    }

    const iv7I7TypeTitle = document.getElementById('iv7-i7-type-title');
    if (iv7I7TypeTitle) {
        if (appState.mode === 'designate' && appState.selectedKey) {
            iv7I7TypeTitle.textContent = `Key of ${appState.selectedKey}: Choose IV7 – I7 Type`;
        } else if (appState.mode === 'random') {
            iv7I7TypeTitle.textContent = 'Random Key: Choose IV7 – I7 Type';
        } else {
            iv7I7TypeTitle.textContent = 'Choose IV7 – I7 Type';
        }
    }

    const i7SharpTypeTitle = document.getElementById('i7-sharp-i7-type-title');
    if (i7SharpTypeTitle) {
        if (appState.mode === 'designate' && appState.selectedKey) {
            i7SharpTypeTitle.textContent = `Key of ${appState.selectedKey}: Choose I7 – #I7 Type`;
        } else if (appState.mode === 'random') {
            i7SharpTypeTitle.textContent = 'Random Key: Choose I7 – #I7 Type';
        } else {
            i7SharpTypeTitle.textContent = 'Choose I7 – #I7 Type';
        }
    }

    const ii7V7TypeTitle = document.getElementById('ii7-v7-type-title');
    if (ii7V7TypeTitle) {
        if (appState.mode === 'designate' && appState.selectedKey) {
            ii7V7TypeTitle.textContent = `Key of ${appState.selectedKey}: Choose II7 – V7 Type`;
        } else if (appState.mode === 'random') {
            ii7V7TypeTitle.textContent = 'Random Key: Choose II7 – V7 Type';
        } else {
            ii7V7TypeTitle.textContent = 'Choose II7 – V7 Type';
        }
    }

    // Update length screen title
    if (appState.mode === 'designate' && appState.selectedKey) {
        let phraseTypeDisplay = getChordProgressionDisplayForTitle(appState.phraseType, appState.selectedKey);
        document.getElementById('length-title').textContent = 
            `Key of ${appState.selectedKey}: ${phraseTypeDisplay}`;
    } else if (appState.mode === 'random') {
        let phraseTypeDisplay = getPhraseTypeDisplay(appState.phraseType);
        document.getElementById('length-title').textContent = `Random Key: ${phraseTypeDisplay}`;
    } else {
        let phraseTypeDisplay = getPhraseTypeDisplay(appState.phraseType);
        document.getElementById('length-title').textContent = `Choose ${phraseTypeDisplay} Length`;
    }
}

function getPhraseTypeDisplay(phraseType) {
    switch (phraseType) {
        case 'major': return 'Major';
        case 'major_25': return 'Major 25';
        case 'minor_25': return 'Minor 25';
        case 'side_step_25': return 'Side-step 25';
        case 'backdoor_25': return 'Backdoor 25';
        case 'tritone_sub_25_major': return 'Tritone-sub 25 Major';
        case 'tritone_sub_25_minor': return 'Tritone-sub 25 Minor';
        case 'd7_to_db': return 'II7 to bII';
        case 'iv_iv': return 'IV to iv';
        case 'short_iv_iv': return 'IV to iv';
        case 'ii7_to_v7': return 'II7 to ii';
        case 'iii_to_biii': return 'iii to biii°';
        case 'biii_to_ii_old': return 'vi to II7b9';
        case 'iv7_to_iv_sharp_dim': return 'IV7 to #iv°';
        case 'long_iv7_to_iv_sharp_dim': return 'IV7 to #iv°';
        case 'iv_sharp_half_dim_to_vii7': return '#ivø7 to VII7';
        case 'long_iv_sharp_half_dim_to_vii7': return '#ivø7 to VII7';
        case 'iv7_iv_sharp_i7': return 'IV7 – I7';
        case 'i7_sharp_i7_hash': return 'I7 – #I7 – (#I7)';
        case 'i7_sharp_i7_ii7': return 'I7 – #I7 – (II7)';
        case 'i7_sharp_i7_i7': return 'I7 – #I7 – (I7)';
        case 'biii_to_ii': return 'biii° – ii';
        case 'ii7_v7_i7': return 'II7 – V7 – (I7)';
        case 'ii7_bii7_i7': return 'II7 – bII7 – (I7)';
        case 'ii7_bii7_ii7': return 'II7 – bII7 – (II7)';
        case 'ii7_bvii_i_i': return 'bVII7 – I – (I)';
        case '7sus4': return getChordTypeDisplay(appState.chordType);
        default: return phraseType;
    }
}

function getChordProgressionDisplayForTitle(phraseType, key) {
    if (phraseType === 'iv7_to_iv_sharp_dim' || phraseType === 'long_iv7_to_iv_sharp_dim') {
        return getIV7ToIvSharpDimChordProgression(key);
    } else if (phraseType === 'iv_sharp_half_dim_to_vii7' || phraseType === 'long_iv_sharp_half_dim_to_vii7') {
        return getIvSharpHalfDimToVii7ChordProgression(key);
    } else if (phraseType === 'd7_to_db') {
        return window.KEY_CHORD_MAP["d7_to_db"][key];
    } else if (phraseType === 'iv7_iv_sharp_i7') {
        return getIv7IvSharpI7ChordProgression(key);
    } else if (phraseType === 'i7_sharp_i7_hash') {
        return getI7SharpI7HashChordProgression(key);
    } else if (phraseType === 'i7_sharp_i7_ii7') {
        return getI7SharpI7Ii7ChordProgression(key);
    } else if (phraseType === 'i7_sharp_i7_i7') {
        return getI7SharpI7I7ChordProgression(key);
    } else if (ii7V7FamilyPhraseType(phraseType)) {
        return getIi7V7FamilyChordProgression(phraseType, key);
    }
    return getPhraseTypeDisplay(phraseType);
}

function getChordTypeDisplay(chordType) {
    switch (chordType) {
        case 'minor': return 'Minor';
        case 'dominant': return 'Dominant';
        case 'half_dim': return 'ø7';
        case 'altered': return 'Altered';
        case 'random': return 'Random';
        default: return '7sus4';
    }
}

function navigateToGenerator() {
    console.log('navigateToGenerator called');
    console.log('Final app state:', appState);
    
    // Determine the final phrase type string based on length and type
    // For random 7sus4, use cycling from the first phrase
    const useRandomCycling = (appState.phraseType === '7sus4' && appState.chordType === 'random');
    let finalPhraseType = getFinalPhraseType(useRandomCycling);
    console.log('Final phrase type:', finalPhraseType);

    if (window.BPPPublicBuild?.isPhraseTypeBlocked?.(finalPhraseType)) {
        showError("This phrase type is not available on the public site.");
        showScreen("phrase-type", { recordHistory: false });
        return;
    }
    
    // Determine the key to use based on mode
    let keyToUse = null;
    if (appState.mode === 'designate') {
        keyToUse = appState.selectedKey;
        console.log('Using selected key for designate mode:', keyToUse);
    } else {
        // For random mode, let the phrase generator handle key generation
        keyToUse = null;
        console.log('Using random key generation for random mode');
    }
    
    // Generate the phrase with automatic retry
    const maxAttempts = 10;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        try {
            const phraseData = generatePhraseData(finalPhraseType, keyToUse);
            console.log('Generated phrase data:', phraseData);
            
            // Store the phrase data globally
            currentPhraseData = phraseData;
            currentPhraseType = finalPhraseType;
            
            // Set initial state to show partial phrase
            showingPartialPhrase = true;
            
            // Show the generator screen
            showScreen('phrase-generator');
            
            // Update the display
            updatePhraseDisplay();
            
            // Success - exit the retry loop
            return;
            
        } catch (error) {
            console.error(`Attempt ${attempts + 1} failed to generate initial phrase:`, error);
            attempts++;
            
            // If this was the last attempt, show error briefly
            if (attempts >= maxAttempts) {
                showError('Unable to generate phrase after multiple attempts. Please try again.');
                return;
            }
            
            // Continue to next attempt
        }
    }
}

function updatePhraseDisplay() {
    console.log('updatePhraseDisplay called');
    console.log('Current phrase data:', currentPhraseData);
    console.log('Showing partial phrase:', showingPartialPhrase);
    
    // Reset notation rendered flag
    notationRendered = false;
    
    if (!currentPhraseData) {
        console.error('No phrase data available');
        return;
    }
    
    // Generate the appropriate ABC notation
    let abcNotation;
    let buttonText;
    
    if (showingPartialPhrase) {
        // Show partial phrase with rests (exactly like Python LilyPond)
        abcNotation = generateABCScore(
            currentPhraseData.phrase,
            true,
            currentPhraseData.phrase.length,
            currentPhraseType
        );
        buttonText = "Show Full";
    } else {
        // Show full phrase
        abcNotation = generateABCScore(
            currentPhraseData.phrase,
            false,
            currentPhraseData.phrase.length,
            currentPhraseType
        );
        buttonText = "Generate Next";
    }
    
    console.log('ABC notation:', abcNotation);
    console.log('Button text:', buttonText);
    
    // Update the musical staff
    renderABCNotation(abcNotation);
    
    // Update the key display
    const keyDisplay = document.getElementById('key-display');
    if (keyDisplay) {
        keyDisplay.textContent = currentPhraseData.keyDisplay;
    }
    
    // Update the button
    const toggleButton = document.getElementById('toggle-phrase-btn');
    if (toggleButton) {
        toggleButton.textContent = buttonText;
    }
}

/** Eighth-note slots in the ABC music line (notes, rests, beams). */
function countEighthsInAbcMusicLine(abcNotation) {
    const lines = abcNotation.trim().split('\n');
    const musicLine = lines[lines.length - 1] || '';
    let count = 0;
    for (const group of musicLine.trim().split(/\s+/)) {
        if (!group || group === '|' || group === '|]') continue;
        let i = 0;
        while (i < group.length) {
            const ch = group[i];
            if (ch === '-' || ch === '(' || ch === ')') {
                i++;
                continue;
            }
            if (ch === 'z' || ch === 'Z') {
                count++;
                const numMatch = group.slice(i).match(/^[zZ](\d+)?/);
                if (numMatch) {
                    count += (numMatch[1] ? parseInt(numMatch[1], 10) : 1) - 1;
                    i += numMatch[0].length;
                } else {
                    i++;
                }
                continue;
            }
            if (/[\^_=']/.test(ch)) {
                i++;
                while (i < group.length && /[\^_=']/.test(group[i])) i++;
            }
            if (i < group.length && /[a-gA-G]/.test(group[i])) {
                count++;
                i++;
                while (i < group.length && (group[i] === "'" || group[i] === ',')) i++;
                continue;
            }
            i++;
        }
    }
    return Math.max(count, 1);
}

/** Long 25 layout grid (17 eighths) for dynamic staff width. */
const TWENTY_FIVE_LAYOUT_EIGHTHS = 17;

function usesTwentyFiveUniformStaff(phraseType) {
    return Boolean(phraseType && phraseType.includes("25"));
}

/** GitHub Pages v2.12: fixed staffwidth/padding for Short length (all phrase types). */
function computeStaffLayoutOnlineShort(isPC, isLandscape) {
    const pad = isPC ? 40 : isLandscape ? 20 : 15;
    const staffwidth = isPC || isLandscape ? 450 : 400;
    return {
        staffwidth,
        paddingLeft: pad,
        paddingRight: pad,
        paddingTop: pad,
        paddingBottom: pad,
    };
}

function computeStaffLayoutForAbc(abcNotation, viewportWidth, isPC, isLandscape, phraseType) {
    const eighths = countEighthsInAbcMusicLine(abcNotation);
    const musicLine = (abcNotation.trim().split('\n').pop() || '');
    const accidentalCount = (musicLine.match(/[\^_=]/g) || []).length;
    const uniform25 = usesTwentyFiveUniformStaff(phraseType);
    const layoutEighths = uniform25 ? TWENTY_FIVE_LAYOUT_EIGHTHS : eighths;

    let clefMargin, perEighth, accidentalExtra, maxW, minW;
    let paddingLeftBase, paddingRightBase;
    if (isPC) {
        clefMargin = 64;
        perEighth = 24;
        accidentalExtra = 10;
        maxW = Math.min(480, Math.floor(viewportWidth * 0.78));
        minW = 200;
        paddingLeftBase = 20;
        paddingRightBase = 20;
    } else if (isLandscape) {
        clefMargin = 52;
        perEighth = 22;
        accidentalExtra = 9;
        maxW = Math.min(450, Math.floor(viewportWidth * 0.82));
        minW = 180;
        paddingLeftBase = 14;
        paddingRightBase = 14;
    } else {
        clefMargin = 48;
        perEighth = 20;
        accidentalExtra = 8;
        maxW = Math.min(400, Math.floor(viewportWidth * 0.88));
        minW = 160;
        paddingLeftBase = 12;
        paddingRightBase = 12;
    }

    const layoutAccidentals = uniform25
        ? Math.round(accidentalCount * (layoutEighths / Math.max(eighths, 1)))
        : accidentalCount;
    const raw =
        clefMargin +
        layoutEighths * perEighth +
        layoutAccidentals * accidentalExtra;
    const staffwidth = Math.max(minW, Math.min(maxW, raw));

    return {
        staffwidth,
        paddingLeft: paddingLeftBase,
        paddingRight: paddingRightBase,
    };
}

function renderABCNotation(abcNotation) {
    console.log('renderABCNotation called with:', abcNotation);
    
    const notationDiv = document.getElementById('notation');
    if (!notationDiv) {
        console.error('Notation div not found');
        return;
    }
    
    try {
        // Clear previous content
        notationDiv.innerHTML = '';
        
        // Get current orientation and viewport dimensions
        const isLandscape = window.orientation === 90 || window.orientation === -90;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // Detect if we're on PC (no orientation property) or mobile
        const isPC = typeof window.orientation === 'undefined';
        
        // Use original working parameters with device detection
        let staffwidth, scale, paddingLeft, paddingRight, paddingTop, paddingBottom;
        scale = 1.0;
        if (appState.length === "short") {
            const shortLayout = computeStaffLayoutOnlineShort(isPC, isLandscape);
            staffwidth = shortLayout.staffwidth;
            paddingLeft = shortLayout.paddingLeft;
            paddingRight = shortLayout.paddingRight;
            paddingTop = shortLayout.paddingTop;
            paddingBottom = shortLayout.paddingBottom;
        } else {
            const staffLayout = computeStaffLayoutForAbc(
                abcNotation,
                viewportWidth,
                isPC,
                isLandscape,
                currentPhraseType
            );
            staffwidth = staffLayout.staffwidth;
            paddingLeft = staffLayout.paddingLeft;
            paddingRight = staffLayout.paddingRight;
            if (isPC) {
                paddingTop = 52;
                paddingBottom = 62;
            } else if (isLandscape) {
                paddingTop = 28;
                paddingBottom = 36;
            } else {
                paddingTop = 22;
                paddingBottom = 30;
            }
        }
        
        // Use fixed measures per line like the original version
        const measuresPerLine = 16;
        
        // Render the ABC notation with responsive parameters
        ABCJS.renderAbc(notationDiv, abcNotation, {
            responsive: "resize",
            scale: scale,
            staffwidth: staffwidth,
            paddingleft: paddingLeft,
            paddingright: paddingRight,
            paddingtop: paddingTop,
            paddingbottom: paddingBottom,
            viewportHorizontal: true,
            viewportVertical: true,
            add_classes: true,
            format: {
                titlefont: "serif 14",
                gchordfont: "serif 10",
                vocalfont: "serif 11",
                annotationfont: "serif 10",
                historyfont: "serif 14",
                infofont: "serif 10",
                measurefont: "serif 10",
                partsfont: "serif 10",
                repeatfont: "serif 10",
                textfont: "serif 10",
                voicefont: "serif 10",
                wordsfont: "serif 10"
            },
            wrap: {
                minSpacing: 1.6,
                maxSpacing: 2.4,
                preferredMeasuresPerLine: measuresPerLine
            }
        });
        
        // Additional centering and comprehensive scaling prevention
        setTimeout(() => {
            const svg = notationDiv.querySelector('svg');
            if (svg) {
                svg.style.margin = '0 auto';
                svg.style.display = 'block';
                svg.style.width = 'auto';
                svg.style.height = 'auto';
                
                // Comprehensive scaling prevention for SVG
                svg.style.touchAction = 'manipulation';
                svg.style.webkitTouchCallout = 'none';
                svg.style.webkitUserSelect = 'none';
                svg.style.webkitTapHighlightColor = 'transparent';
                svg.style.pointerEvents = 'none';
                svg.style.webkitUserZoom = 'fixed';
                svg.style.mozUserZoom = 'fixed';
                svg.style.userZoom = 'fixed';
                svg.style.webkitTextSizeAdjust = 'none';
                svg.style.msTextSizeAdjust = 'none';
                svg.style.textSizeAdjust = 'none';
                
                // Prevent zoom events specifically on SVG
                svg.addEventListener('touchstart', function(e) {
                    if (e.touches.length > 1) e.preventDefault();
                }, { passive: false });
                
                svg.addEventListener('touchmove', function(e) {
                    if (e.touches.length > 1) e.preventDefault();
                }, { passive: false });
                
                svg.addEventListener('gesturestart', function(e) {
                    e.preventDefault();
                }, { passive: false });
                
                svg.addEventListener('gesturechange', function(e) {
                    e.preventDefault();
                }, { passive: false });
                
                svg.addEventListener('gestureend', function(e) {
                    e.preventDefault();
                }, { passive: false });
                
                // Force center the parent container
                const container = notationDiv.querySelector('.abcjs-container');
                if (container) {
                    container.style.display = 'flex';
                    container.style.justifyContent = 'center';
                    container.style.alignItems = 'center';
                    container.style.width = '100%';
                    
                    // Comprehensive scaling prevention for container
                    container.style.touchAction = 'manipulation';
                    container.style.webkitTouchCallout = 'none';
                    container.style.webkitUserSelect = 'none';
                    container.style.webkitTapHighlightColor = 'transparent';
                    container.style.webkitUserZoom = 'fixed';
                    container.style.mozUserZoom = 'fixed';
                    container.style.userZoom = 'fixed';
                    
                    // Prevent zoom events on container
                    container.addEventListener('touchstart', function(e) {
                        if (e.touches.length > 1) e.preventDefault();
                    }, { passive: false });
                    
                    container.addEventListener('touchmove', function(e) {
                        if (e.touches.length > 1) e.preventDefault();
                    }, { passive: false });
                }
                
                // Apply same prevention to the notation div itself
                notationDiv.style.touchAction = 'manipulation';
                notationDiv.style.webkitUserZoom = 'fixed';
                notationDiv.style.mozUserZoom = 'fixed';
                notationDiv.style.userZoom = 'fixed';
                
                notationDiv.addEventListener('touchstart', function(e) {
                    if (e.touches.length > 1) e.preventDefault();
                }, { passive: false });
                
                notationDiv.addEventListener('touchmove', function(e) {
                    if (e.touches.length > 1) e.preventDefault();
                }, { passive: false });
            }
        }, 100);
        
        console.log('ABC notation rendered successfully');
        notationRendered = true; // Mark notation as rendered
    } catch (error) {
        console.error('Error rendering ABC notation:', error);
        notationDiv.innerHTML = '<p>Error rendering musical notation</p>';
    }
}

function handleTogglePhrase() {
    console.log('handleTogglePhrase called');
    console.log('Current state - showing partial:', showingPartialPhrase);
    
    if (showingPartialPhrase) {
        // Switch to full phrase
        showingPartialPhrase = false;
        updatePhraseDisplay();
    } else {
        // Generate next phrase
        generateNextPhrase();
    }
}

function generateNextPhrase() {
    console.log('generateNextPhrase called');
    
    const maxAttempts = 10;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        try {
            // Use the same key logic as initial generation
            let keyToUse = null;
            if (appState.mode === 'designate') {
                // For designate mode, keep using the same selected key
                keyToUse = appState.selectedKey;
                console.log('Using same selected key for next phrase:', keyToUse);
            } else {
                // For random mode, generate new random key
                keyToUse = null;
                console.log('Using new random key for next phrase');
            }
            
            // For random 7sus4 chord types, get a new phrase type with cycling
            let phraseTypeForGeneration = currentPhraseType;
            if (appState.phraseType === '7sus4' && appState.chordType === 'random') {
                phraseTypeForGeneration = getFinalPhraseType(true); // Use cycling for random 7sus4
                console.log('Updated phrase type for random 7sus4:', phraseTypeForGeneration);
            }
            
            // Generate new phrase data
            const newPhraseData = generatePhraseData(phraseTypeForGeneration, keyToUse);
            console.log('New phrase data:', newPhraseData);
            
            // Update current phrase data
            currentPhraseData = newPhraseData;
            
            // Reset to partial phrase view
            showingPartialPhrase = true;
            
            // Update display
            updatePhraseDisplay();
            
            // Success - exit the retry loop
            return;
            
        } catch (error) {
            console.error(`Attempt ${attempts + 1} failed to generate next phrase:`, error);
            attempts++;
            
            // If this was the last attempt, show error briefly
            if (attempts >= maxAttempts) {
                showError('Unable to generate phrase after multiple attempts. Please try again.');
                return;
            }
            
            // Continue to next attempt
        }
    }
}

// Old phrase generation functions removed - now handled by navigateToGenerator and updatePhraseDisplay

function getFinalPhraseType(useRandomCycling = false) {
    if (appState.phraseType === '7sus4') {
        // Include chord type for 7sus4 phrases
        const baseType = appState.length === 'short' ? '7sus4' : 'long_7sus4';
        if (appState.chordType && appState.chordType !== 'mixed') {
            if (appState.chordType === 'random' && useRandomCycling) {
                // Use the random cycler to get the next chord type (only when generating new phrases)
                if (!window.random_7sus4_cycler) {
                    console.error('random_7sus4_cycler not initialized');
                    // Fallback to a simple random chord type selection
                    const chordTypes = ['minor', 'dominant', 'half_dim'];
                    const randomChordType = chordTypes[Math.floor(Math.random() * chordTypes.length)];
                    return `${baseType}_${randomChordType}`;
                }
                const cycleMappedType = window.random_7sus4_cycler.get_next_chord_type();
                console.log('Using cycled chord type for 7sus4:', cycleMappedType);
                return cycleMappedType.replace('7sus4', baseType);
            } else if (appState.chordType !== 'random') {
                return `${baseType}_${appState.chordType}`;
            }
        }
        return baseType;
    } else if (appState.phraseType === 'major') {
        return appState.length === 'short' ? 'major' : 'long_major';
    } else if (appState.phraseType === 'major_25') {
        return appState.length === 'short' ? 'short_25_major' : 'long_25_major';
    } else if (appState.phraseType === 'minor_25') {
        return appState.length === 'short' ? 'short_25_minor' : 'long_25_minor';
    } else if (appState.phraseType === 'side_step_25') {
        return 'long_side_step_25';
            } else if (appState.phraseType === 'iii_to_biii') {
            return appState.length === 'short' ? 'iii_to_biii' : 'long_iii_to_biii';
        } else if (appState.phraseType === 'biii_to_ii_old') {
            return appState.length === 'short' ? 'biii_to_ii_old' : 'long_biii_to_ii_old';
    } else if (appState.phraseType === 'backdoor_25') {
        return appState.length === 'short' ? 'short_backdoor_25' : 'backdoor_25';
    } else if (appState.phraseType === 'tritone_sub_25_major') {
        return 'tritone_sub_25_major';
    } else if (appState.phraseType === 'tritone_sub_25_minor') {
        return 'tritone_sub_25_minor';
    } else if (appState.phraseType === 'iv_iv') {
        return appState.length === 'short' ? 'short_iv_iv' : 'iv_iv';
    } else if (appState.phraseType === 'iv7_iv_sharp_i7') {
        return appState.length === 'short' ? 'iv7_iv_sharp_i7_short' : 'iv7_iv_sharp_i7_long';
    } else if (appState.phraseType === 'i7_sharp_i7_hash') {
        return 'long_i7_sharp_i7_hash';
    } else if (appState.phraseType === 'i7_sharp_i7_ii7') {
        return 'i7_sharp_i7_ii7_long';
    } else if (appState.phraseType === 'i7_sharp_i7_i7') {
        return 'i7_sharp_i7_i7_long';
    } else if (appState.phraseType === 'biii_to_ii') {
        return 'biii_to_ii';
    } else if (appState.phraseType === 'ii7_v7_i7') {
        return 'ii7_v7_i7';
    } else if (appState.phraseType === 'ii7_bii7_i7') {
        return 'ii7_bii7_i7';
    } else if (appState.phraseType === 'ii7_bii7_ii7') {
        return 'ii7_bii7_ii7';
    } else if (appState.phraseType === 'ii7_bvii_i_i') {
        return 'ii7_bvii_i_i';
            } else if (appState.phraseType === 'iv7_to_iv_sharp_dim') {
            return appState.length === 'short' ? 'iv7_to_iv_sharp_dim' : 'long_iv7_to_iv_sharp_dim';
        } else if (appState.phraseType === 'iv_sharp_half_dim_to_vii7') {
            return appState.length === 'short' ? 'iv_sharp_half_dim_to_vii7' : 'long_iv_sharp_half_dim_to_vii7';
        } else {
            return appState.phraseType;
        }
}

function generatePhraseData(phraseType, selectedKey) {
    console.log('generatePhraseData called with:', { phraseType, selectedKey, chordType: appState.chordType });
    
    // Resolve chord type from phrase type suffix when present (handles random cycling)
    let resolvedChordType = appState.chordType;
    if (phraseType.startsWith("long_7sus4_")) {
        resolvedChordType = phraseType.replace("long_7sus4_", "");
    } else if (phraseType.startsWith("7sus4_")) {
        resolvedChordType = phraseType.replace("7sus4_", "");
    }
    if (resolvedChordType === "random" || resolvedChordType === "mixed") {
        resolvedChordType = null;
    }
    
    // Determine the key to use for generation (matching Python logic exactly)
    let effectiveKey;
    if (selectedKey) {
        // For designate mode, find the correct generation key
        if (phraseType.startsWith("7sus4") || phraseType.startsWith("long_7sus4")) {
            effectiveKey = find_7sus4_generation_key(selectedKey, resolvedChordType);
        } else {
            effectiveKey = getDominantOrRelativeMajorKey(phraseType, selectedKey);
        }
        console.log('Using effective key for designate mode:', effectiveKey);
    } else {
        // For random mode, use random key generation
        effectiveKey = getRandomKey();
        console.log('Using random key for random mode:', effectiveKey);
    }
    
    // Map phrase type to base type for generation
    let basePhraseType = phraseType;
    if (phraseType.startsWith("7sus4_")) {
        basePhraseType = "7sus4";
    } else if (phraseType.startsWith("long_7sus4_")) {
        basePhraseType = "long_7sus4";
    }
    
    // Display/spelling key: designate uses selected key; random uses mapped target key
    let spellingKey = selectedKey || null;
    if (!spellingKey && resolvedChordType &&
        (basePhraseType === "7sus4" || basePhraseType === "long_7sus4") &&
        typeof find_7sus4_target_key_for_display === "function") {
        spellingKey = find_7sus4_target_key_for_display(effectiveKey, resolvedChordType);
    }
    
    // Generate the phrase
    const phraseResult = generatePhrase(basePhraseType, effectiveKey, resolvedChordType, spellingKey);
    console.log('Phrase result from generatePhrase:', phraseResult);
    
    // Check if phrase generation was successful
    if (!phraseResult || !phraseResult.phrase || !phraseResult.key) {
        console.error('Phrase generation failed or returned invalid result:', phraseResult);
        throw new Error('Failed to generate valid phrase');
    }
    
    // Get the key display text (matching Python logic exactly)
    const keyDisplay = getKeyDisplayText(phraseType, selectedKey, phraseResult.key);
    console.log('Key display text:', keyDisplay);
    
    const result = {
        phrase: phraseResult.phrase,
        keyDisplay: keyDisplay,
        generatedKey: phraseResult.key,
        selectedKey: selectedKey,
    };
    
    console.log('Final generatePhraseData result:', result);
    return result;
}

function getKeyDisplayText(phraseType, selectedKey, generatedKey) {
    console.log('getKeyDisplayText called with:', { phraseType, selectedKey, generatedKey });
    
    // Exact implementation from Python phrase_generator_ui.py
    if (selectedKey) {
        // DESIGNATE MODE - use selected key for display
        if (phraseType.includes("25_major")) {
            return getMajor25ChordProgression(selectedKey);
        } else if (phraseType.includes("side_step_25")) {
            return getSideStep25ChordProgression(selectedKey);
        } else if (phraseType.includes("25_minor")) {
            return getMinor25ChordProgression(selectedKey);
        } else if (phraseType === "turnaround") {
            return getTurnaroundChordProgression(selectedKey);
        } else if (phraseType === "rhythm_changes_56") {
            return getRhythmChanges56ChordProgression(selectedKey);
        } else if (phraseType === "ii7_to_v7") {
            return getII7ToV7ChordProgression(selectedKey);
        } else if (phraseType === "iii_to_biii" || phraseType === "long_iii_to_biii") {
            return getIiiToBiiiChordProgression(selectedKey);
        } else if (phraseType === "iv7_to_iv_sharp_dim" || phraseType === "long_iv7_to_iv_sharp_dim") {
            return getIV7ToIvSharpDimChordProgression(selectedKey);
        } else if (phraseType === "iv_sharp_half_dim_to_vii7" || phraseType === "long_iv_sharp_half_dim_to_vii7") {
            return getIvSharpHalfDimToVii7ChordProgression(selectedKey);
        } else if (phraseType === "biii_to_ii_old" || phraseType === "long_biii_to_ii_old") {
            return getBiiiToIiOldChordProgression(selectedKey);
        } else if (phraseType === "backdoor_25" || phraseType === "short_backdoor_25") {
            return window.KEY_CHORD_MAP["backdoor_25"][selectedKey];
        } else if (phraseType === "tritone_sub_25_major") {
            return `Tritone-sub 25 Major in the key of ${selectedKey}`;
        } else if (phraseType === "tritone_sub_25_minor") {
            return `Tritone-sub 25 Minor in the key of ${selectedKey}`;
        } else if (phraseType === "d7_to_db") {
            return window.KEY_CHORD_MAP["d7_to_db"][selectedKey];
        } else if (phraseType === "iv_iv" || phraseType === "short_iv_iv") {
            return window.KEY_CHORD_MAP["iv_iv"][selectedKey];
        } else if (phraseType === "biii_to_ii") {
            return getBiiiToIiChordProgression(selectedKey);
        } else if (ii7V7FamilyPhraseType(phraseType)) {
            return getIi7V7FamilyChordProgression(phraseType, selectedKey);
        } else if (iv7FamilyChordMapKey(phraseType)) {
            return getIv7FamilyChordDisplay(phraseType, selectedKey);
        } else if (phraseType === "major" || phraseType === "long_major") {
            return selectedKey;
        } else if (phraseType.includes("major")) {
            return selectedKey;
        } else if (phraseType === "7sus4" || phraseType === "long_7sus4") {
            return window.KEY_CHORD_MAP["7sus4"][selectedKey];
        } else if (phraseType.includes("7sus4_minor")) {
            return window.KEY_CHORD_MAP["7sus4_minor"][selectedKey];
        } else if (phraseType.includes("7sus4_dominant")) {
            return window.KEY_CHORD_MAP["7sus4_dominant"][selectedKey];
        } else if (phraseType.includes("7sus4_half_dim")) {
            return window.KEY_CHORD_MAP["7sus4_half_dim"][selectedKey];
        } else if (phraseType.includes("7sus4_altered")) {
            return window.KEY_CHORD_MAP["7sus4_altered"][selectedKey];
        } else {
            const chordMapKey = phraseType in window.KEY_CHORD_MAP ? phraseType : "major";
            return window.KEY_CHORD_MAP[chordMapKey][selectedKey];
        }
    } else {
        // RANDOM MODE - use generated key with proper mapping
        if (phraseType === "7sus4" || phraseType === "long_7sus4") {
            return window.KEY_CHORD_MAP["7sus4"][generatedKey];
        } else if (phraseType.includes("7sus4_minor")) {
            const targetKey = find_7sus4_target_key_for_display(generatedKey, "minor");
            return get_7sus4_chord_display(targetKey, "minor");
        } else if (phraseType.includes("7sus4_dominant")) {
            const targetKey = find_7sus4_target_key_for_display(generatedKey, "dominant");
            return get_7sus4_chord_display(targetKey, "dominant");
        } else if (phraseType.includes("7sus4_half_dim")) {
            const targetKey = find_7sus4_target_key_for_display(generatedKey, "half_dim");
            return get_7sus4_chord_display(targetKey, "half_dim");
        } else if (phraseType.includes("7sus4_altered")) {
            const targetKey = find_7sus4_target_key_for_display(generatedKey, "altered");
            return get_7sus4_chord_display(targetKey, "altered");
        } else if (phraseType.includes("25_major")) {
            // Map the generated key to the correct display key
            const displayKey = mapRandomKeyForDisplay(phraseType, generatedKey);
            return getMajor25ChordProgression(displayKey);
        } else if (phraseType.includes("side_step_25")) {
            // Map the generated key to the correct display key
            const displayKey = mapRandomKeyForDisplay(phraseType, generatedKey);
            return getSideStep25ChordProgression(displayKey);
        } else if (phraseType.includes("25_minor")) {
            // Map the generated key to the correct display key
            const displayKey = mapRandomKeyForDisplay(phraseType, generatedKey);
            return getMinor25ChordProgression(displayKey);
        } else if (phraseType === "turnaround") {
            return getTurnaroundChordProgression(generatedKey);
        } else if (phraseType === "rhythm_changes_56") {
            return getRhythmChanges56ChordProgression(generatedKey);
        } else if (phraseType === "ii7_to_v7") {
            return getII7ToV7ChordProgression(generatedKey);
        } else if (phraseType === "iii_to_biii" || phraseType === "long_iii_to_biii") {
            return getIiiToBiiiChordProgression(generatedKey);
        } else if (phraseType === "iv7_to_iv_sharp_dim" || phraseType === "long_iv7_to_iv_sharp_dim") {
            return getIV7ToIvSharpDimChordProgression(generatedKey);
        } else if (phraseType === "iv_sharp_half_dim_to_vii7" || phraseType === "long_iv_sharp_half_dim_to_vii7") {
            return getIvSharpHalfDimToVii7ChordProgression(generatedKey);
        } else if (phraseType === "biii_to_ii_old" || phraseType === "long_biii_to_ii_old") {
            return getBiiiToIiOldChordProgression(generatedKey);
        } else if (phraseType === "backdoor_25" || phraseType === "short_backdoor_25") {
            return window.KEY_CHORD_MAP["backdoor_25"][generatedKey];
        } else if (phraseType === "tritone_sub_25_major") {
            return `Tritone-sub 25 Major in the key of ${generatedKey}`;
        } else if (phraseType === "tritone_sub_25_minor") {
            return `Tritone-sub 25 Minor in the key of ${generatedKey}`;
        } else if (phraseType === "d7_to_db") {
            return window.KEY_CHORD_MAP["d7_to_db"][generatedKey];
        } else if (phraseType === "iv_iv" || phraseType === "short_iv_iv") {
            return window.KEY_CHORD_MAP["iv_iv"][generatedKey];
        } else if (phraseType === "biii_to_ii") {
            return getBiiiToIiChordProgression(generatedKey);
        } else if (ii7V7FamilyPhraseType(phraseType)) {
            return getIi7V7FamilyChordProgression(phraseType, generatedKey);
        } else if (iv7FamilyChordMapKey(phraseType)) {
            return getIv7FamilyChordDisplay(phraseType, generatedKey);
        } else {
            const chordMapKey = phraseType in window.KEY_CHORD_MAP ? phraseType : "major";
            return window.KEY_CHORD_MAP[chordMapKey][generatedKey];
        }
    }
}

function iv7FamilyChordMapKey(phraseType) {
    if (phraseType.startsWith('iv7_iv_sharp_i7')) return 'iv7_iv_sharp_i7';
    if (phraseType === 'long_i7_sharp_i7_hash') return 'i7_sharp_i7_hash';
    if (phraseType.startsWith('i7_sharp_i7_ii7')) return 'i7_sharp_i7_ii7';
    if (phraseType.startsWith('i7_sharp_i7_i7')) return 'i7_sharp_i7_i7';
    return null;
}

function getIv7FamilyChordDisplay(phraseType, key) {
    const mapKey = iv7FamilyChordMapKey(phraseType);
    if (mapKey === 'iv7_iv_sharp_i7') {
        return getIv7IvSharpI7ChordProgression(key);
    }
    if (mapKey === 'i7_sharp_i7_hash') {
        return getI7SharpI7HashChordProgression(key);
    }
    if (mapKey === 'i7_sharp_i7_ii7') {
        return getI7SharpI7Ii7ChordProgression(key);
    }
    if (mapKey === 'i7_sharp_i7_i7') {
        return getI7SharpI7I7ChordProgression(key);
    }
    return `in the key of ${key}`;
}

function keyFromSemitones(semitones) {
    const normalized = ((semitones % 12) + 12) % 12;
    for (const [name, value] of Object.entries(KEYS)) {
        if (value === normalized) return name;
    }
    return null;
}

function sharpDominantRootName(tonicKey) {
    const semitones = (KEYS[tonicKey] + 1) % 12;
    const sharpNames = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    const flatNames = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    const flatTonics = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);
    return (flatTonics.has(tonicKey) ? flatNames : sharpNames)[semitones];
}

function getIv7IvSharpI7ChordProgression(key) {
    const tonic = KEYS[key];
    const ivKey = keyFromSemitones(tonic + 5);
    if (!ivKey) return `in the key of ${key}`;
    return `${ivKey}7 – ${key}7`;
}

function getI7SharpI7HashChordProgression(key) {
    const sharpRoot = sharpDominantRootName(key);
    return `${key}7 – ${sharpRoot}7 – (${sharpRoot}7)`;
}

function getI7SharpI7Ii7ChordProgression(key) {
    const sharpRoot = sharpDominantRootName(key);
    const iiKey = keyFromSemitones(KEYS[key] + 2);
    if (!iiKey) return `in the key of ${key}`;
    return `${key}7 – ${sharpRoot}7 – (${iiKey}7)`;
}

function getI7SharpI7I7ChordProgression(key) {
    const sharpRoot = sharpDominantRootName(key);
    return `${key}7 – ${sharpRoot}7 – (${key}7)`;
}

function chordNameForTonicOffset(tonicKey, semitoneOffset) {
    const semitones = (KEYS[tonicKey] + semitoneOffset) % 12;
    const sharpNames = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    const flatNames = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    const flatTonics = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);
    return (flatTonics.has(tonicKey) ? flatNames : sharpNames)[semitones];
}

function getBiiiToIiChordProgression(key) {
    const biii = chordNameForTonicOffset(key, 3);
    const ii = keyFromSemitones(KEYS[key] + 2);
    if (!ii) return window.KEY_CHORD_MAP.biii_to_ii[key] || `in the key of ${key}`;
    return `${biii}° – ${ii}m`;
}

function ii7V7FamilyPhraseType(phraseType) {
    return phraseType === 'ii7_v7_i7' ||
        phraseType === 'ii7_bii7_i7' ||
        phraseType === 'ii7_bii7_ii7' ||
        phraseType === 'ii7_bvii_i_i';
}

function getIi7V7FamilyChordProgression(phraseType, key) {
    const iiKey = keyFromSemitones(KEYS[key] + 2);
    const vKey = keyFromSemitones(KEYS[key] + 7);
    const biiKey = chordNameForTonicOffset(key, 1);
    const bviiKey = chordNameForTonicOffset(key, 10);
    if (phraseType === 'ii7_v7_i7') {
        if (!iiKey || !vKey) return `in the key of ${key}`;
        return `${iiKey}7 – ${vKey}7 – (${key}7)`;
    }
    if (phraseType === 'ii7_bii7_i7') {
        if (!iiKey) return `in the key of ${key}`;
        return `${iiKey}7 – ${biiKey}7 – (${key}7)`;
    }
    if (phraseType === 'ii7_bii7_ii7') {
        if (!iiKey) return `in the key of ${key}`;
        return `${iiKey}7 – ${biiKey}7 – (${iiKey}7)`;
    }
    if (phraseType === 'ii7_bvii_i_i') {
        return `${bviiKey}7 – ${key} – (${key})`;
    }
    return `in the key of ${key}`;
}

function getRandomKey() {
    if (!window.random_key_cycler) {
        console.error('random_key_cycler not initialized');
        const keys = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
        return keys[Math.floor(Math.random() * keys.length)];
    }
    return window.random_key_cycler.get_next_key();
}

function showError(message) {
    // Create error message element
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    
    // Add to container
    document.querySelector('.container').appendChild(errorDiv);
    
    // Remove after 3 seconds
    setTimeout(() => {
        errorDiv.remove();
    }, 3000);
}

// ABC notation functions moved to music-utils.js 

// Add missing functions from Python program

function getDominantOrRelativeMajorKey(phraseType, tonicKey) {
    if (!KEYS) {
        throw new Error(`KEYS object is undefined!`);
    }
    if (!(tonicKey in KEYS)) {
        throw new Error(`Invalid tonic key: ${tonicKey}. Available keys: ${Object.keys(KEYS).join(', ')}`);
    }
    
    const keySemitones = KEYS[tonicKey];
    
    if (phraseType.includes("25_major") || phraseType.includes("side_step_25")) {
        // Map to dominant (5th above)
        const dominantSemitones = (keySemitones + 7) % 12;
        for (const [key, semitones] of Object.entries(KEYS)) {
            if (semitones === dominantSemitones) {
                return key;
            }
        }
    } else if (phraseType.includes("25_minor")) {
        // Map to relative major (3rd above)
        const relativeMajorSemitones = (keySemitones + 3) % 12;
        for (const [key, semitones] of Object.entries(KEYS)) {
            if (semitones === relativeMajorSemitones) {
                return key;
            }
        }
    }
    
    return tonicKey;
}

/** ii – V – (I) label for major / minor 25 under the staff */
function format25ThreeChordProgression(twoFiveOneText) {
    const parts = String(twoFiveOneText).trim().split(/\s+/);
    if (parts.length !== 3) return twoFiveOneText;
    return `${parts[0]} - ${parts[1]} - (${parts[2]})`;
}

function getMajor25ChordProgression(key) {
  // Special cases with exact accidentals (from Python)
    let progression;
    if (key === "E") {
        progression = "F#m B7 E";
    } else if (key === "Gb" || key === "F#") {
        progression = "G#m C#7 F#";
    } else if (key === "B") {
        progression = "C#m F#7 B";
    } else {
        const keySemitones = KEYS[key];
        const iiSemitones = (keySemitones + 2) % 12;
        const vSemitones = (keySemitones + 7) % 12;
        let iiKey = null;
        let vKey = null;
        for (const [k, semitones] of Object.entries(KEYS)) {
            if (semitones === iiSemitones) iiKey = k;
            if (semitones === vSemitones) vKey = k;
        }
        if (iiKey && vKey) {
            progression = `${iiKey}m ${vKey}7 ${key}`;
        } else {
            return key;
        }
    }
    return format25ThreeChordProgression(progression);
}

function getSideStep25ChordProgression(key) {
    // Side-step 25 progression: biiim bVI7 iim V7 I
    // Examples: C = "Ebm Ab7 Dm G7 C", F = "Abm Db7 Gm C7 F"
    
    const keySemitones = KEYS[key];
    const biiiSemitones = (keySemitones + 3) % 12;  // 3 semitones up from tonic (biii)
    const bviSemitones = (keySemitones + 8) % 12;   // 8 semitones up from tonic (bVI)
    const iiSemitones = (keySemitones + 2) % 12;    // 2 semitones up from tonic (ii)
    const vSemitones = (keySemitones + 7) % 12;     // 7 semitones up from tonic (V)
    
    let biiiKey = null;
    let bviKey = null;
    let iiKey = null;
    let vKey = null;
    
    for (const [k, semitones] of Object.entries(KEYS)) {
        if (semitones === biiiSemitones) biiiKey = k;
        if (semitones === bviSemitones) bviKey = k;
        if (semitones === iiSemitones) iiKey = k;
        if (semitones === vSemitones) vKey = k;
    }
    
    return `${biiiKey}m ${bviKey}7 ${iiKey}m ${vKey}7 ${key}`;
}

function getMinor25ChordProgression(key) {
    let progression;
    if (key === "F") {
        progression = "Gø7 C7 Fm";
    } else if (key === "Ab") {
        progression = "Bbø7 Eb7 Abm";
    } else if (key === "B") {
        progression = "C#ø7 F#7 Bm";
    } else if (key === "F#") {
        progression = "Abø7 Db7 Gbm";
    } else {
        const keySemitones = KEYS[key];
        const iiSemitones = (keySemitones + 2) % 12;
        const vSemitones = (keySemitones + 7) % 12;
        let iiKey = null;
        let vKey = null;
        for (const [k, semitones] of Object.entries(KEYS)) {
            if (semitones === iiSemitones) iiKey = k;
            if (semitones === vSemitones) vKey = k;
        }
        if (iiKey && vKey) {
            progression = `${iiKey}ø7 ${vKey}7 ${key}m`;
        } else {
            return `${key}m`;
        }
    }
    return format25ThreeChordProgression(progression);
}

function getTurnaroundChordProgression(key) {
    // Special cases with exact accidentals (from Python)
    if (key === "Gb" || key === "F#") {
        return "Gb Eb7 Abm Db7";
    } else if (key === "B") {
        return "B G#7 C#m F#7";
    }
    
    // For other keys, calculate the chord progression I - VI7 - ii - V7
    const keySemitones = KEYS[key];
    const viSemitones = (keySemitones + 9) % 12;  // 9 semitones up from tonic
    const iiSemitones = (keySemitones + 2) % 12;  // 2 semitones up from tonic
    const vSemitones = (keySemitones + 7) % 12;   // 7 semitones up from tonic
    
    let viKey = null;
    let iiKey = null;
    let vKey = null;
    
    for (const [k, semitones] of Object.entries(KEYS)) {
        if (semitones === viSemitones) viKey = k;
        if (semitones === iiSemitones) iiKey = k;
        if (semitones === vSemitones) vKey = k;
    }
    
    if (viKey && iiKey && vKey) {
        return `${key} ${viKey}7 ${iiKey}m ${vKey}7`;
    }
    return `in the key of ${key}`;
}

function getRhythmChanges56ChordProgression(key) {
    // Special cases with exact accidentals (from Python)
    if (key === "Gb" || key === "F#") {
        return "F#7 - B7 Cdim";
    } else if (key === "B") {
        return "B7 - E7 Fdim";
    }
    
    // For other keys, calculate the chord progression I7 - IV7 #IVdim
    const keySemitones = KEYS[key];
    const ivSemitones = (keySemitones + 5) % 12;  // 5 semitones up from tonic (perfect fourth)
    const sharpIvSemitones = (keySemitones + 6) % 12;  // 6 semitones up from tonic (tritone)
    
    let ivKey = null;
    let sharpIvKey = null;
    
    for (const [k, semitones] of Object.entries(KEYS)) {
        if (semitones === ivSemitones) ivKey = k;
        if (semitones === sharpIvSemitones) sharpIvKey = k;
    }
    
    if (ivKey && sharpIvKey) {
        return `${key}7 - ${ivKey}7 ${sharpIvKey}dim`;
    }
    return `in the key of ${key}`;
}

function getIV7ToIvSharpDimChordProgression(key) {
    // Calculate IV7 to #iv° progression with resolution targets
    // IV7 = perfect fourth up from tonic
    // #iv° = tritone up from tonic  
    // Resolution targets: C (tonic) and G (dominant)
    const keySemitones = KEYS[key];
    const ivSemitones = (keySemitones + 5) % 12;  // 5 semitones up from tonic (perfect fourth)
    const sharpIvSemitones = (keySemitones + 6) % 12;  // 6 semitones up from tonic (tritone)
    const dominantSemitones = (keySemitones + 7) % 12;  // 7 semitones up from tonic (dominant)
    
    let ivKey = null;
    let sharpIvKey = null;
    let dominantKey = null;
    
    for (const [k, semitones] of Object.entries(KEYS)) {
        if (semitones === ivSemitones) ivKey = k;
        if (semitones === sharpIvSemitones) sharpIvKey = k;
        if (semitones === dominantSemitones) dominantKey = k;
    }
    
    if (ivKey && sharpIvKey && dominantKey) {
        return `${ivKey}7 to ${sharpIvKey}° (to ${key}/${dominantKey})`;
    }
    return `in the key of ${key}`;
}

function getIvSharpHalfDimToVii7ChordProgression(key) {
    // Calculate #ivø7 to VII7 progression with resolution target
    // #ivø7 = tritone up from tonic (6 semitones) + half-diminished 7th
    // VII7 = major 7th up from tonic (11 semitones) + dominant 7th
    // Resolution target: tonic
    const keySemitones = KEYS[key];
    const sharpIvSemitones = (keySemitones + 6) % 12;  // 6 semitones up from tonic (tritone)
    const viiSemitones = (keySemitones + 11) % 12;     // 11 semitones up from tonic (major 7th)
    
    let sharpIvKey = null;
    let viiKey = null;
    
    for (const [k, semitones] of Object.entries(KEYS)) {
        if (semitones === sharpIvSemitones) sharpIvKey = k;
        if (semitones === viiSemitones) viiKey = k;
    }
    
    if (sharpIvKey && viiKey) {
        return `${sharpIvKey}ø7 to ${viiKey}7 (to ${key})`;
    }
    return `in the key of ${key}`;
}

function getII7ToV7ChordProgression(key) {
    // Special cases with exact accidentals (from Python)
    if (key === "Gb" || key === "F#") {
        return "Ab7 - Abm -";
    } else if (key === "B") {
        return "C#7 - C#m -";
    }
    
    // For other keys, calculate the chord progression II7 - ii
    const keySemitones = KEYS[key];
    const iiSemitones = (keySemitones + 2) % 12;  // 2 semitones up from tonic
    
    let iiKey = null;
    
    for (const [k, semitones] of Object.entries(KEYS)) {
        if (semitones === iiSemitones) iiKey = k;
    }
    
    if (iiKey) {
        return `${iiKey}7 - ${iiKey}m -`;
    }
    return `in the key of ${key}`;
}

function getIiiToBiiiChordProgression(key) {
    // Calculate the chord progression iii - biii°
    const keySemitones = KEYS[key];
    const iiiSemitones = (keySemitones + 4) % 12;   // 4 semitones up from tonic
    const biiiSemitones = (keySemitones + 3) % 12;  // 3 semitones up from tonic
    
    let iiiKey = null;
    let biiiKey = null;
    
    for (const [k, semitones] of Object.entries(KEYS)) {
        if (semitones === iiiSemitones) iiiKey = k;
        if (semitones === biiiSemitones) biiiKey = k;
    }
    
    if (iiiKey && biiiKey) {
        return `${iiiKey}m to ${biiiKey}°`;
    }
    return `in the key of ${key}`;
}

function getBiiiToIiOldChordProgression(key) {
    // Calculate the chord progression vi to II7b9 / iiø7 to V7b9 (to iim)
    const keySemitones = KEYS[key];
    const viSemitones = (keySemitones + 9) % 12;  // 9 semitones up from tonic (vi)
    const iiSemitones = (keySemitones + 2) % 12;  // 2 semitones up from tonic (II)
    const ivsSemitones = (keySemitones + 6) % 12;   // 6 semitones up from tonic (iv#)
    const viiSemitones = (keySemitones + 11) % 12;   // 11 semitones up from tonic (VII) - equivalent to 1 semitone down

    
    let viKey = null;
    let iiKey = null;
    let ivsKey = null;
    let viiKey = null;
    
    for (const [k, semitones] of Object.entries(KEYS)) {
        if (semitones === viSemitones) viKey = k;
        if (semitones === iiSemitones) iiKey = k;
        if (semitones === ivsSemitones) ivsKey = k;
        if (semitones === viiSemitones) viiKey = k;
    }
    
    if (viKey && iiKey && ivsKey && viiKey) {
        return `${viKey}m to ${iiKey}7b9 / ${ivsKey}ø7 to ${viiKey}7b9 (to ${iiKey}m)`;
    }
    return `in the key of ${key}`;
}

function mapRandomKeyForDisplay(phraseType, generatedKey) {
    // This function maps from generation key back to display key for major/minor 25
    // Reverse the mapping done in getDominantOrRelativeMajorKey
    const generatedSemitones = KEYS[generatedKey];
    
    if (phraseType.includes("25_major") || phraseType.includes("side_step_25")) {
        // Generated key is dominant, find the tonic (5th below)
        const tonicSemitones = (generatedSemitones - 7 + 12) % 12;
        for (const [key, semitones] of Object.entries(KEYS)) {
            if (semitones === tonicSemitones) {
                return key;
            }
        }
    } else if (phraseType.includes("25_minor")) {
        // Generated key is relative major, find the minor tonic (3rd below)
        const tonicSemitones = (generatedSemitones - 3 + 12) % 12;
        for (const [key, semitones] of Object.entries(KEYS)) {
            if (semitones === tonicSemitones) {
                return key;
            }
        }
    }
    
    return generatedKey;
} 