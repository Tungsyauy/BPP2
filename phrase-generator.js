// phrase-generator.js - Phrase generation algorithms converted from Python

// Initialize cyclers for different cell types
let leftCycler, rightCycler, majorLeftCycler, majorRightCycler, resolutionCycler;
let keyCycler;

// Define pitch range for comfortable staff reading (F3 to C5) 
const F3_PITCH = 5 + (2 * 12); // F3 = 29
const C5_PITCH = 0 + (5 * 12); // C5 = 60 (much more reasonable upper limit)

function isPhraseOrCellRich(phrase) {
    return (
        (typeof window !== "undefined" && typeof window.isRichCell === "function" && window.isRichCell(phrase)) ||
        (phrase && typeof phrase === "object" && !Array.isArray(phrase) && Array.isArray(phrase.slots))
    );
}

function phraseStartPitchClass(phrase) {
    if (isPhraseOrCellRich(phrase) && typeof getCellFirstPitchClass === "function") {
        return getCellFirstPitchClass(phrase);
    }
    if (typeof window !== "undefined" && typeof window.phrasePitchClassAt === "function") {
        return window.phrasePitchClassAt(phrase, 0);
    }
    if (!phrase?.length) return null;
    const item = phrase[0];
    return typeof item === "string" ? item.slice(0, -1) : item?.p?.slice(0, -1) ?? null;
}

function phraseStartNote(phrase) {
    if (isPhraseOrCellRich(phrase) && typeof getCellFirstNote === "function") {
        return getCellFirstNote(phrase);
    }
    if (typeof window !== "undefined" && typeof window.phraseNoteAt === "function") {
        return window.phraseNoteAt(phrase, 0);
    }
    if (!phrase?.length) return null;
    const item = phrase[0];
    return typeof item === "string" ? item : item?.p ?? null;
}

function phraseItemPitch(item) {
    return typeof item === "string" ? item : item?.p;
}

function cellKeyForSet(cell) {
    if (typeof window !== "undefined" && typeof window.cellKey === "function") {
        return window.cellKey(cell);
    }
    return Array.isArray(cell) ? cell.join(" ") : JSON.stringify(cell);
}

/** Tracks cell identities used in one phrase (array or rich { slots }). */
function createPhraseCellUsage(initialCells = []) {
    const keys = new Set();
    const add = (cell) => {
        if (cell != null) keys.add(cellKeyForSet(cell));
    };
    initialCells.forEach(add);
    return {
        add,
        has: (cell) => keys.has(cellKeyForSet(cell)),
        filterUnused: (cells) => cells.filter((c) => !keys.has(cellKeyForSet(c))),
        keys,
    };
}

function excludeSameCellAs(referenceCell, cells) {
    const refKey = cellKeyForSet(referenceCell);
    return cells.filter((c) => cellKeyForSet(c) !== refKey);
}

function phraseToPitchStringsLocal(phrase) {
    if (typeof window !== "undefined" && typeof window.phraseToPitchStrings === "function") {
        return window.phraseToPitchStrings(phrase);
    }
    return phrase.map((item) => (typeof item === "string" ? item : item?.p)).filter(Boolean);
}

// Check if phrase is within comfortable reading range
function isPhraseInRange(phrase) {
    console.log('Checking phrase range for:', phrase);
    for (const item of phrase) {
        const note = phraseItemPitch(item);
        if (!note) continue;
        const [pitchClass, octave] = noteToPitch(note);
        // Use the exact same formula as Python: absolute_pitch = pitch_class + (octave * 12)
        const absolutePitch = pitchClass + (octave * 12);
        console.log(`Note ${note}: pitch_class=${pitchClass}, octave=${octave}, absolute_pitch=${absolutePitch}`);
        
        if (absolutePitch < F3_PITCH || absolutePitch > C5_PITCH) {
            console.log(`Note ${note} out of range: ${absolutePitch} not in [${F3_PITCH}, ${C5_PITCH}] (F3-C5)`);
            return false;
        }
    }
    return true;
}

// Automatically adjust phrase octave if it's too high or too low
function adjustPhraseOctave(phrase) {
    console.log('Adjusting phrase octave for:', phrase);
    
    // Check if any note is out of range
    let hasHighNotes = false;
    let hasLowNotes = false;
    
    for (const item of phrase) {
        const note = phraseItemPitch(item);
        if (!note) continue;
        const [pitchClass, octave] = noteToPitch(note);
        if (pitchClass !== undefined && octave !== undefined) {
            const absolutePitch = pitchClass + (octave * 12);
            if (absolutePitch > C5_PITCH) {
                hasHighNotes = true;
            }
            if (absolutePitch < F3_PITCH) {
                hasLowNotes = true;
            }
        }
    }
    
    // Determine octave shift based on out-of-range notes
    let octaveShift = 0;
    if (hasHighNotes) {
        octaveShift = -1;
        console.log('Phrase has high notes, transposing down 1 octave');
    } else if (hasLowNotes) {
        octaveShift = 1;
        console.log('Phrase has low notes, transposing up 1 octave');
    }
    
    if (octaveShift === 0) return phrase;
    
    // Apply octave shift while preserving accidental spelling
    const adjustedPhrase = phrase.map((item) => {
        const note = phraseItemPitch(item);
        if (!note) return item;
        const [pitchClass, octave] = noteToPitch(note);
        if (pitchClass === undefined || octave === undefined) return item;
        
        const pitchName = note.slice(0, -1);
        const newOctave = octave + octaveShift;
        const shifted = `${pitchName}${newOctave}`;
        return typeof item === "string" ? shifted : { ...item, p: shifted };
    });
    
    console.log('Adjusted phrase:', adjustedPhrase);
    return adjustedPhrase;
}

// Initialize cyclers based on phrase type - EXACT MATCH TO PYTHON
function initializeCyclers(phraseType) {
    console.log('Initializing cyclers for phrase type:', phraseType);
    
    if (phraseType === "short_25_minor" || phraseType === "long_25_minor") {
        leftCycler = new Cycler(MINOR_B_CELLS);
        rightCycler = new Cycler(MINOR_C_CELLS);
    } else if (phraseType === "turnaround") {
        leftCycler = new Cycler(TURNAROUND_CELLS_1);
        rightCycler = new Cycler(MAJOR_RESOLUTION_CELLS);
    } else if (phraseType === "rhythm_changes_56") {
        leftCycler = new Cycler(CELLS);
        rightCycler = new Cycler(DFB);
    } else if (phraseType === "ii7_to_v7") {
        leftCycler = new Cycler(window.CELLS_up2);
        rightCycler = new Cycler(window.CELLS_down5);
    } else if (phraseType === "iii_to_biii") {
        console.log('Initializing iii_to_biii cyclers - left from PRE_BIIICELLS, right from BIIICELLS');
        leftCycler = new Cycler(window.PRE_BIIICELLS);
        rightCycler = new Cycler(window.BIIICELLS);
    } else if (phraseType === "long_iii_to_biii") {
        console.log('Initializing long_iii_to_biii cyclers with BIIICELLS:', window.BIIICELLS);
        leftCycler = new Cycler(window.BIIICELLS);
        rightCycler = new Cycler(window.BIIICELLS);
    } else if (phraseType === "biii_to_ii_old" || phraseType === "long_biii_to_ii_old") {
        console.log('Initializing biii_to_ii_old cyclers - left from CELLS_up2, right from BASE_BIIICELLS');
        leftCycler = new Cycler(window.CELLS_up2);
        rightCycler = new Cycler(window.BASE_BIIICELLS);
    } else if (phraseType === "d7_to_db") {
        console.log('Initializing II7 to bII cyclers - using 4-position construction');
        
        // Check if required cell sets are available
        if (!window.CELLS_up2 || !window.MAJOR_CELLS_down4) {
            throw new Error(`Required cell sets not available: CELLS_up2=${!!window.CELLS_up2}, MAJOR_CELLS_down4=${!!window.MAJOR_CELLS_down4}`);
        }
        
        // For II7 to bII, we don't need leftCycler and rightCycler as we use 4 separate positions
        // The phrase generation function handles this directly
    } else if (phraseType === "major" || phraseType === "long_major") {
        const majorLeft = window.getMajorCellsForLeftPositions();
        const majorRight = window.getMajorCellsForRightPositions();
        leftCycler = new Cycler(majorLeft);
        rightCycler = new Cycler(majorRight);
    } else if (phraseType === "7sus4" || phraseType === "long_7sus4" || 
               phraseType === "7sus4_minor" || phraseType === "7sus4_dominant" || 
               phraseType === "7sus4_half_dim" || phraseType === "7sus4_altered" ||
               phraseType === "long_7sus4_minor" || phraseType === "long_7sus4_dominant" ||
               phraseType === "long_7sus4_half_dim" || phraseType === "long_7sus4_altered") {
        leftCycler = new Cycler(CELLS);
        rightCycler = new Cycler(CELLS);
    } else {
        // For short_25_major, long_25_major, side-step 25 and others
        const cellSet = (phraseType === "short_25_major" || phraseType === "long_25_major" || phraseType === "long_side_step_25") ? window.CELLS2 : CELLS;
        leftCycler = new Cycler(cellSet);
        rightCycler = new Cycler((phraseType === "short_25_major" || phraseType === "long_25_major" || phraseType === "long_side_step_25") ? MAJOR_RESOLUTION_CELLS : cellSet);
    }
    
    // Initialize resolution cycler - EXACT MATCH TO PYTHON
    if (phraseType === "long_25_minor") {
        resolutionCycler = new Cycler(MINOR_C_CELLS);
    } else if (phraseType === "short_25_major" || phraseType === "long_25_major" || phraseType === "long_side_step_25" || phraseType === "turnaround" || phraseType === "backdoor_25" || phraseType === "iv_iv" || phraseType === "d7_to_db") {
        resolutionCycler = new Cycler(MAJOR_RESOLUTION_CELLS);
    } else if (phraseType === "rhythm_changes_56") {
        resolutionCycler = new Cycler(DFB);
    } else if (phraseType === "ii7_to_v7") {
        resolutionCycler = new Cycler(window.CELLS_down5);
    } else if (phraseType === "long_major" || phraseType === "long_7sus4" || 
               phraseType === "long_7sus4_minor" || phraseType === "long_7sus4_dominant" ||
               phraseType === "long_7sus4_half_dim" || phraseType === "long_7sus4_altered") {
        resolutionCycler = new Cycler(
            phraseType === "long_major" ? window.getMajorCellsForRightPositions() : CELLS
        );
    } else {
        resolutionCycler = null;
    }
}

/** Rich forbidden subphrase (16th pair) flattened to pitch order for PC matching. */
const FORBIDDEN_RICH_SUBPHRASE_CELL = {
    slots: [
        "F4",["G4", "F4"],"E4", "F4",
        "D4","F4","D4","Eb4","E4",
    ],
    slots: [
        "F4",["G4", "F4"],"E4", "F4",
        "D4","F4","F#4","A4","G4",
    ],
    slots: [
        "F4",["G4", "F4"],"E4", "F4",
        "D4","F4","E4","D4","C4"
    ],
    slots: [
        "F4",["G4", "F4"],"E4", "F4",
        "D4","E4","F4","F#4","A4"
    ],
};

function forbiddenSubphraseBaseShapes() { 
    const shapes = [
        ["A4", "F4", "E4", "D4", "G4", "A4", "B4", "D5", "F5"],
        ["G4", "F4", "E4", "F4", "D4", "F4", "D4", "Eb4", "E4"],
        ["C3", "D3", "E3", "G3", "Bb3", "C4", "D4", "F4", "E4"],
        ["C3", "D3", "E3", "G3", "Bb3", "F4", "D4", "Bb3", "A3"],
        ["C4", "D4", "E4", "G4", "Bb4", "C5", "D5", "Bb4", "A4"],
        ["C4", "D4", "E4", "G4", "Bb4", "D5", "A4", "G4", "C5"],
        ["D5", "Bb4", "G4", "F4", "E4", "D4", "C4", "B3", "Bb3"],
        ["D5", "Bb4", "G4", "F4", "E4", "F4", "D4", "Bb3", "A3"],
        ["D5", "Bb4", "G4", "F4", "E4", "G3", "Bb3", "D4", "C4"],
        ["D5", "Bb4", "G4", "F4", "E4", "G3", "Bb3", "C4", "Db4"],
        ["D5", "Bb4", "G4", "F4", "E4", "Db4", "C4", "Bb3", "A3"],
        ["G3", "Bb3", "D4", "F4", "E4", "F4", "D4", "Bb3", "A3"],
        ["D4", "F4", "D4", "Eb4", "E4", "F4", "D4", "Bb3", "A3"],
        ["F#4", "A4", "G4", "F4", "E4", "F4", "D4", "Bb3", "A3"],
        ["A4", "G4", "D4", "F4", "E4", "F4", "D4", "Bb3", "A3"],
        ["Db5", "D5", "A4", "C5", "Bb4", "C5", "D5", "Bb4", "A4"],
        ["Db5", "D5", "A4", "C5", "Bb4", "F5", "D5", "Bb4", "A4"],
        ["Bb4", "C5", "D5", "Bb4", "A4", "C5", "A4", "Bb4", "F#4"],
        ["C5", "B4", "Bb4", "A4", "G4", "D4", "Bb3", "G3", "A3"],
        ["F4", "D4", "Bb3", "G3", "E4", "G4", "Bb4", "D4", "C5"],
        ["F4", "D4", "Bb3", "G3", "E4", "G4", "Bb4", "D4", "A4"],
        ["F4", "D4", "Bb3", "G3", "E4", "G4", "Bb4", "C5", "Db5"],
        ["F4", "D4", "Bb3", "G3", "E4", "Db5", "C5", "Bb4", "A4"],


        ["Bb4", "D4", "Db4", "D4", "A4", "A5", "E5", "G5", "F5"],
        ["Bb4", "D4", "Eb4", "E4", "A4", "A5", "E5", "G5", "F5"],
        ["Bb4", "D4", "F4", "F#4", "A4", "A5", "E5", "G5", "F5"],


    ];
    if (
        typeof window !== "undefined" &&
        typeof window.cellSoundingNotesFlat === "function"
    ) {
        const rich = window.cellSoundingNotesFlat(FORBIDDEN_RICH_SUBPHRASE_CELL);
        if (rich?.length) shapes.push(rich);
    }
    return shapes;
}

function phraseNotePitchClassNumber(note) {
    if (!note) return null;
    const [pc] = noteToPitch(note);
    return pc === undefined ? null : pc;
}

/** Consecutive pitch-class subphrase in phrase (all 12 transpositions per base shape). */
function phraseContainsForbiddenPitchClassShape(phrasePitchClasses, baseNotes) {
    const basePcs = baseNotes
        .map((n) => phraseNotePitchClassNumber(n))
        .filter((pc) => pc !== null);
    const len = basePcs.length;
    if (!len || phrasePitchClasses.length < len) return false;

    for (let semitone = 0; semitone < 12; semitone++) {
        const forbidden = basePcs.map((pc) => (pc + semitone) % 12);
        for (let i = 0; i <= phrasePitchClasses.length - len; i++) {
            const sub = phrasePitchClasses.slice(i, i + len);
            if (sub.every((pc, j) => pc === forbidden[j])) return true;
        }
    }
    return false;
}

// Check if phrase contains a forbidden subphrase (including all 12 transpositions)
function containsForbiddenShape(phrase) {
    const pitchNotes = phraseToPitchStringsLocal(phrase);
    const phrasePitchClasses = pitchNotes
        .map((note) => phraseNotePitchClassNumber(note))
        .filter((pc) => pc !== null);

    for (const baseShape of forbiddenSubphraseBaseShapes()) {
        if (phraseContainsForbiddenPitchClassShape(phrasePitchClasses, baseShape)) {
            console.log("Forbidden subphrase matched base shape:", baseShape);
            return true;
        }
    }
    return false;
}

const PROGRESSION_SPELLING_TYPES = new Set([
    'long_i7_sharp_i7_hash',
    'i7_sharp_i7_ii7_long',
    'i7_sharp_i7_i7_long',
    'iv7_iv_sharp_i7_short',
    'iv7_iv_sharp_i7_long',
    'ii7_v7_i7',
    'ii7_bii7_i7',
    'ii7_bii7_ii7',
    'ii7_bvii_i_i',
]);

function buildProgressionSpellingSegments(phraseType, phraseLength, tonicKey) {
    const I = tonicKey;
    const sharpI = sharpDominantSpellingKeyFromTonic(tonicKey);
    const II = keyNameFromTonicOffset(tonicKey, 2);
    const IV = keyNameFromTonicOffset(tonicKey, 5);
    const V = keyNameFromTonicOffset(tonicKey, 7);
    const bII = keyNameFromTonicOffset(tonicKey, 1);
    const bVII = keyNameFromTonicOffset(tonicKey, 10);
    const dom = 'dominant';
    const maj = null;

    let leftKey = I;
    let leftType = dom;
    let rightKey = I;
    let rightType = dom;
    let tailKey = I;
    let tailType = dom;

    switch (phraseType) {
        case 'long_i7_sharp_i7_hash':
            leftKey = I; rightKey = sharpI; tailKey = sharpI;
            break;
        case 'i7_sharp_i7_ii7_long':
            leftKey = I; rightKey = sharpI; tailKey = II;
            break;
        case 'i7_sharp_i7_i7_long':
            leftKey = I; rightKey = sharpI; tailKey = I;
            break;
        case 'iv7_iv_sharp_i7_short':
        case 'iv7_iv_sharp_i7_long':
            leftKey = IV; rightKey = I; tailKey = I;
            break;
        case 'ii7_v7_i7':
            leftKey = II; rightKey = V; tailKey = I;
            break;
        case 'ii7_bii7_i7':
            leftKey = II; rightKey = bII; tailKey = I;
            break;
        case 'ii7_bii7_ii7':
            leftKey = II; rightKey = bII; tailKey = II;
            break;
        case 'ii7_bvii_i_i':
            leftKey = bVII; leftType = dom;
            rightKey = I; rightType = maj;
            tailKey = I; tailType = maj;
            break;
        default:
            return null;
    }

    const split = phraseLength >= 17 ? 7 : 4;
    const last = phraseLength - 1;
    const ranges = [{ from: 0, to: split, spellingKey: leftKey, chordType: leftType }];
    if (split + 1 <= last - 1) {
        ranges.push({
            from: split + 1,
            to: last - 1,
            spellingKey: rightKey,
            chordType: rightType,
        });
    }
    return {
        ranges,
        tail: { spellingKey: tailKey, chordType: tailType },
    };
}

// Generate phrase based on type - EXACT MATCH TO PYTHON
function generatePhrase(phraseType = "7sus4", selectedKey = null, chordType = null, spellingKey = null) {
    console.log('generatePhrase called with:', { phraseType, selectedKey, chordType, spellingKey });
    
    // Ensure transposed cells are initialized
    if (!window.CELLSM5 && typeof initializeTransposedCells === 'function') {
        console.log('Transposed cells not initialized, calling initializeTransposedCells...');
        initializeTransposedCells();
    }
    
    // Initialize cyclers for this phrase type
    initializeCyclers(phraseType);
    
    // Initialize the key cycler if not already initialized
    if (!keyCycler) {
        keyCycler = new Cycler(Object.keys(KEYS));
    }
    
    let keyName = selectedKey || keyCycler.nextItem();
    
    // Set expected phrase lengths
    const expectedLengths = {
        "7sus4": 9,
        "major": 9,
        "short_25_major": 9,
        "long_25_major": 17,
        "short_25_minor": 9,
        "long_25_minor": 17,
        "long_side_step_25": 17,
        "backdoor_25": 17,
        "short_backdoor_25": 9,
        "tritone_sub_25_major": 17,
        "tritone_sub_25_minor": 17,
    "d7_to_db": 17,
        "iv_iv": 17,
        "short_iv_iv": 9,
        "turnaround": 17,
        "rhythm_changes_56": 17,
        "ii7_to_v7": 17,
        "iii_to_biii": 9,
        "long_iii_to_biii": 17,
        "biii_to_ii_old": 9,
        "long_biii_to_ii_old": 17, // Can be 17 (with long cells) or 20 (with regular cells)
        "long_major": 17,
        "long_7sus4": 17,
        "iv7_to_iv_sharp_dim": 9,
        "long_iv7_to_iv_sharp_dim": 17,
        "iv_sharp_half_dim_to_vii7": 9,
        "long_iv_sharp_half_dim_to_vii7": 17,
        "iv7_iv_sharp_i7_short": 9,
        "iv7_iv_sharp_i7_long": 17,
        "long_i7_sharp_i7_hash": 17,
        "i7_sharp_i7_ii7_long": 17,
        "i7_sharp_i7_i7_long": 17,
        "biii_to_ii": 17,
        "ii7_v7_i7": 17,
        "ii7_bii7_i7": 17,
        "ii7_bii7_ii7": 17,
        "ii7_bvii_i_i": 17
    };
    
    console.log('Initial keyName:', keyName);
    
    // CRITICAL: Add range checking and regeneration loop exactly like Python
    const maxAttempts = 100;
    let attempts = 0;
    let long25MajorTryAlt = false;
    if (phraseType === "long_25_major") {
        long25MajorGenCycle += 1;
        long25MajorTryAlt = long25MajorGenCycle % 4 === 0;
    }

    while (attempts < maxAttempts) {
        let phrase = [];
        let phraseLength = 9;
        
        try {
            // Key mapping is now handled in generatePhraseData to avoid double mapping
            // The selectedKey parameter here is already the effective generation key
            
            // Generate the phrase using the appropriate method
            if (phraseType === "7sus4") {
                const result = generate7sus4Phrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "major") {
                const result = generateMajorPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_major") {
                const result = generateLongMajorPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_7sus4") {
                const result = generateLong7sus4Phrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "short_25_major") {
                const result = generateShort25MajorPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_25_major") {
                const result = generateLong25MajorPhrase(keyName, {
                    tryAlt: long25MajorTryAlt,
                });
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "short_25_minor") {
                const result = generateShort25MinorPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_25_minor") {
                const result = generateLong25MinorPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_side_step_25") {
                const result = generateLongSideStep25Phrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "turnaround") {
                const result = generateTurnaroundPhrase(keyName);
                phrase = result.phrase;
                phraseLength = phrase.length;  // Match Python: calculate from final phrase length
            } else if (phraseType === "rhythm_changes_56") {
                const result = generateRhythmChanges56Phrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "ii7_to_v7") {
                const result = generateII7ToV7Phrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "iii_to_biii") {
                const result = generateIiiToBiiiPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_iii_to_biii") {
                const result = generateLongIiiToBiiiPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "biii_to_ii_old") {
                const result = generateBiiiToIiOldPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_biii_to_ii_old") {
                const result = generateLongBiiiToIiOldPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "backdoor_25") {
                const result = generateBackdoor25Phrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "short_backdoor_25") {
                const result = generateShortBackdoor25Phrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "tritone_sub_25_major") {
                const result = generateTritoneSub25MajorPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "tritone_sub_25_minor") {
                const result = generateTritoneSub25MinorPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "d7_to_db") {
                const result = generateD7ToDbPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "short_iv_iv") {
                const result = generateShortIVIVPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "iv_iv") {
                const result = generateIVIVPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "iv7_to_iv_sharp_dim") {
                const result = generateShortIV7ToIvSharpDimPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_iv7_to_iv_sharp_dim") {
                const result = generateLongIV7ToIvSharpDimPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "iv_sharp_half_dim_to_vii7") {
                const result = generateShortIvSharpHalfDimToVii7Phrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_iv_sharp_half_dim_to_vii7") {
                const result = generateLongIvSharpHalfDimToVii7Phrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "iv7_iv_sharp_i7_short") {
                const result = generateIv7IvSharpI7ShortPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "iv7_iv_sharp_i7_long") {
                const result = generateIv7IvSharpI7LongPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "long_i7_sharp_i7_hash") {
                const result = generateLongI7SharpI7HashPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "i7_sharp_i7_ii7_long") {
                const result = generateI7SharpI7Ii7LongPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "i7_sharp_i7_i7_long") {
                const result = generateI7SharpI7I7LongPhrase(keyName);
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "biii_to_ii") {
                const result = generateBiiiToIiPhrase();
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "ii7_v7_i7") {
                const result = generateIi7V7I7Phrase();
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "ii7_bii7_i7") {
                const result = generateIi7Bii7I7Phrase();
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "ii7_bii7_ii7") {
                const result = generateIi7Bii7Ii7Phrase();
                phrase = result.phrase;
                phraseLength = result.length;
            } else if (phraseType === "ii7_bvii_i_i") {
                const result = generateIi7BviiIIPhrase();
                phrase = result.phrase;
                phraseLength = result.length;
            } else {
                throw new Error(`Unknown phrase type: ${phraseType}`);
            }
            
            // Transpose the phrase
            const keySemitones = KEYS[keyName];
            let transpositionSemitones = keySemitones;
            
            // For turnaround, add 7 semitones (perfect fifth)
            if (phraseType === "turnaround") {
                transpositionSemitones = (keySemitones + 7) % 12;
            }
            // For backdoor_25, add 7 semitones (perfect fifth) + 3 semitones = 10 semitones total
            if (phraseType === "backdoor_25") {
                transpositionSemitones = (keySemitones + 10) % 12;
            }
            // For iv_iv: uses pre-transposed cells, so only basic key transposition
            else if (phraseType === "iv_iv" || phraseType === "short_iv_iv") {
                transpositionSemitones = keySemitones;
            }
            else if (phraseType === "iv7_iv_sharp_i7_short" ||
                     phraseType === "iv7_iv_sharp_i7_long" || phraseType === "long_i7_sharp_i7_hash" ||
                     phraseType === "i7_sharp_i7_ii7_long" ||
                     phraseType === "i7_sharp_i7_i7_long" ||
                     phraseType === "biii_to_ii" ||
                     phraseType === "ii7_v7_i7" ||
                     phraseType === "ii7_bii7_i7" ||
                     phraseType === "ii7_bii7_ii7" ||
                     phraseType === "ii7_bvii_i_i") {
                transpositionSemitones = keySemitones;
            }
            
            // For 7sus4 chord types, spell accidentals by display key + chord type
            let noteSpellingKey = spellingKey || keyName;
            let noteChordType = chordType;
            let noteGenerationKey = null;
            if ((phraseType === "7sus4" || phraseType === "long_7sus4") &&
                noteChordType && ["minor", "dominant", "half_dim"].includes(noteChordType)) {
                noteGenerationKey = keyName;
                if (!spellingKey && typeof find_7sus4_target_key_for_display === "function") {
                    noteSpellingKey = find_7sus4_target_key_for_display(keyName, noteChordType);
                }
            } else {
                noteChordType = null; // keep legacy spelling for non-7sus4 chord-type paths
            }

            const tonicForSpelling = spellingKey || keyName;
            let transposedPhrase;
            if (PROGRESSION_SPELLING_TYPES.has(phraseType) &&
                typeof transposePhraseWithProgressionSpelling === 'function') {
                const segments = buildProgressionSpellingSegments(phraseType, phraseLength, tonicForSpelling);
                if (segments) {
                    transposedPhrase = transposePhraseWithProgressionSpelling(
                        phrase,
                        transpositionSemitones,
                        segments
                    );
                } else {
                    transposedPhrase = phrase.map(note =>
                        transposeNote(note, transpositionSemitones, noteSpellingKey, noteChordType, noteGenerationKey)
                    );
                }
            } else {
                transposedPhrase = phrase.map((item) => {
                    const note = phraseItemPitch(item);
                    if (!note) return item;
                    const t = transposeNote(
                        note,
                        transpositionSemitones,
                        noteSpellingKey,
                        noteChordType,
                        noteGenerationKey
                    );
                    return typeof item === "string" ? t : { ...item, p: t };
                });
            }
            
            // Validate resolution cell
            const validatedPhrase = validateResolutionCell(transposedPhrase, phraseType);
            
            // Apply intelligent octave adjustment if needed
            const octaveAdjustedPhrase = adjustPhraseOctave(validatedPhrase);
            
            const lengthOk =
                phraseLength === expectedLengths[phraseType] ||
                (expectedLengths[phraseType] === 17 && phraseLength === 18 &&
                    ["biii_to_ii", "ii7_v7_i7", "ii7_bii7_i7", "ii7_bii7_ii7", "ii7_bvii_i_i"].includes(phraseType)) ||
                (phraseType === "short_25_major" && phraseLength >= 9) ||
                (phraseType === "long_25_major" && phraseLength >= 15) ||
                (phraseType === "major" && phraseLength >= 9) ||
                (phraseType === "long_major" && phraseLength >= 17) ||
                (phraseType === "biii_to_ii" && phraseLength >= 17) ||
                (phraseType === "ii7_v7_i7" && phraseLength >= 17) ||
                (phraseType === "ii7_bii7_i7" && phraseLength >= 17) ||
                (phraseType === "ii7_bii7_ii7" && phraseLength >= 17) ||
                (phraseType === "ii7_bvii_i_i" && phraseLength >= 17) ||
                (phraseType === "iv7_iv_sharp_i7_short" && phraseLength >= 9) ||
                (phraseType === "iv7_iv_sharp_i7_long" && phraseLength >= 17) ||
                (phraseType === "long_i7_sharp_i7_hash" && phraseLength >= 17) ||
                (phraseType === "i7_sharp_i7_ii7_long" && phraseLength >= 17) ||
                (phraseType === "i7_sharp_i7_i7_long" && phraseLength >= 17);

            // CRITICAL: Check if phrase is within range and correct length (exactly like Python)
            if (lengthOk && isPhraseInRange(octaveAdjustedPhrase)) {
                // Check if phrase contains the forbidden shape
                if (containsForbiddenShape(octaveAdjustedPhrase)) {
                    console.log(`Phrase contains forbidden shape, regenerating...`);
                    attempts++;
                    continue;
                }

                if (
                    typeof window.partialPreviewPitchesAreUnique === "function" &&
                    !window.partialPreviewPitchesAreUnique(octaveAdjustedPhrase, phraseType)
                ) {
                    console.log(
                        "Partial preview anchors have duplicate pitches, regenerating...",
                        window.getPartialPreviewPitches?.(octaveAdjustedPhrase, phraseType)
                    );
                    attempts++;
                    continue;
                }
                
                console.log(`Phrase type: ${phraseType}, keyName=${keyName}, phrase length=${phraseLength}`);
                console.log('Final phrase:', octaveAdjustedPhrase);
                console.log('Phrase passed range, length, and shape validation');

                return {
                    phrase: octaveAdjustedPhrase,
                    key: keyName,
                    length: phraseLength
                };
            }
            
            // If we get here, the phrase failed validation
            console.log(`Generated phrase length ${phraseLength} (expected ${expectedLengths[phraseType]}), ` +
                       `pitch range ${isPhraseInRange(octaveAdjustedPhrase) ? 'valid' : 'out of F3-C5 range'}, ` +
                       `regenerating with key ${keyName}...`);
            
            attempts++;
            
            // Reset cycler permutations for certain phrase types that support it
            if (["long_major", "long_7sus4", "turnaround"].includes(phraseType)) {
                rightCycler.resetPermutation();
            } else if (phraseType === "rhythm_changes_56") {
                resolutionCycler.resetPermutation();
            } else if (phraseType === "ii7_to_v7") {
                resolutionCycler.resetPermutation();
            } else if (phraseType === "backdoor_25" || phraseType === "iv_iv" || phraseType === "short_iv_iv" || phraseType === "tritone_sub_25_major" || phraseType === "tritone_sub_25_minor") {
                resolutionCycler.resetPermutation();
            }
            
        } catch (error) {
            console.error(`Attempt ${attempts + 1} failed for phrase type ${phraseType}:`, error);
            attempts++;
            
            // Reset cycler permutations on error
            if (["long_major", "long_7sus4", "turnaround"].includes(phraseType)) {
                rightCycler.resetPermutation();
            } else if (phraseType === "rhythm_changes_56") {
                resolutionCycler.resetPermutation();
            } else if (phraseType === "ii7_to_v7") {
                resolutionCycler.resetPermutation();
            } else if (phraseType === "backdoor_25" || phraseType === "iv_iv" || phraseType === "short_iv_iv" || phraseType === "tritone_sub_25_major" || phraseType === "tritone_sub_25_minor") {
                resolutionCycler.resetPermutation();
            }
        }
    }
    
    // If we get here, we've exceeded max attempts
    throw new Error(`Failed to generate a valid ${phraseType} phrase after ${maxAttempts} attempts`);
}

// Generate 7sus4 phrase - EXACT MATCH TO PYTHON
function generate7sus4Phrase(keyName) {
    const maxAttempts = Math.max(100, CELLS.length * 3);
    for (let attempts = 0; attempts < maxAttempts; attempts++) {
        const leftCell = leftCycler.nextItem();
        const lastNoteLeft = getCellLastPitchClass(leftCell);

        let compatibleRight = CELLS.filter(
            (cell) => getCellFirstPitchClass(cell) === lastNoteLeft
        );
        compatibleRight = excludeSameCellAs(leftCell, compatibleRight);

        let rightCell;
        if (compatibleRight.length > 0) {
            rightCell = new Cycler(compatibleRight).nextItem();
        } else {
            const pool = excludeSameCellAs(leftCell, CELLS);
            if (!pool.length) continue;
            rightCell = new Cycler(pool).nextItem();
        }

        const adjustedRight = adjustRightCell(leftCell, rightCell);
        const useEvents = isRichCell(leftCell) || isRichCell(rightCell);
        const phrase = useEvents
            ? appendCellAsEvents(leftCell, adjustedRight)
            : appendCell(leftCell, adjustedRight);

        return { phrase, length: phrase.length };
    }
    throw new Error("No distinct 7sus4 cell pair found after maximum attempts");
}

// Generate major phrase - EXACT MATCH TO PYTHON
function generateMajorPhrase(keyName) {
    const majorRightCells = window.getMajorCellsForRightPositions();
    const maxAttempts = Math.max(100, majorRightCells.length * 3);

    for (let attempts = 0; attempts < maxAttempts; attempts++) {
        const leftCell = leftCycler.nextItem();
        const lastNoteLeft = getCellLastPitchClass(leftCell);

        let compatibleRight = majorRightCells.filter(
            (cell) => getCellFirstPitchClass(cell) === lastNoteLeft
        );
        compatibleRight = excludeSameCellAs(leftCell, compatibleRight);

        let rightCell;
        if (compatibleRight.length > 0) {
            rightCell = new Cycler(compatibleRight).nextItem();
        } else {
            const pool = excludeSameCellAs(leftCell, majorRightCells);
            if (!pool.length) continue;
            rightCell = new Cycler(pool).nextItem();
        }

        const adjustedRight = adjustRightCell(leftCell, rightCell);
        const useEvents = isRichCell(leftCell) || isRichCell(rightCell);
        const phrase = useEvents
            ? appendCellAsEvents(leftCell, adjustedRight)
            : appendCell(leftCell, adjustedRight);

        return { phrase, length: phrase.length };
    }
    throw new Error("No distinct major cell pair found after maximum attempts");
}

// Generate long major phrase - EXACT MATCH TO PYTHON
function generateLongMajorPhrase(keyName) {
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        let phrase = rightCycler.nextItem();  // Rightmost cell — left-only pool excluded
        const majorLeftCells = window.getMajorCellsForLeftPositions();
        const cellSets = [majorLeftCells, majorLeftCells, majorLeftCells];  // Left three positions
        let validPhrase = true;
        const phraseUsed = createPhraseCellUsage([phrase]);
        
        for (const cellSet of cellSets) {
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            const compatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
            
            if (compatibleCells.length === 0) {
                validPhrase = false;
                break;
            }
            
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            
            if (unusedCompatibleCells.length === 0) {
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            if (phraseHasEventRhythm(phrase) || isRichCell(leftCell) || isPhraseOrCellRich(phrase)) {
                let tail = phrase;
                if (!phraseHasEventRhythm(phrase)) {
                    tail = isPhraseOrCellRich(phrase) ? cellToEvents(phrase) : ensurePhraseEvents(phrase);
                }
                const adjustedPhrase = adjustEventsToConnect(leftCell, tail);
                phrase = prependCellAsEvents(leftCell, adjustedPhrase);
            } else {
                const adjustedNewCell = adjustRightCell(leftCell, phrase);
                phrase = prependCell(leftCell, adjustedNewCell);
            }
        }
        
        if (validPhrase && phrase.length >= 17) {
            return { phrase: phrase, length: phrase.length };
        }
        
        attempts++;
        rightCycler.resetPermutation();
    }
    
    throw new Error("Failed to generate a valid long_major phrase after maximum attempts");
}

// Generate long 7sus4 phrase - EXACT MATCH TO PYTHON
function generateLong7sus4Phrase(keyName) {
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        let phrase = rightCycler.nextItem();  // Start with a 7sus4 cell
        const cellSets = [CELLS, CELLS, CELLS];  // Three additional cells
        let validPhrase = true;
        const phraseUsed = createPhraseCellUsage([phrase]);
        
        for (const cellSet of cellSets) {
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            const compatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
            
            if (compatibleCells.length === 0) {
                validPhrase = false;
                break;
            }
            
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            
            if (unusedCompatibleCells.length === 0) {
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
        }
        
        if (validPhrase && phrase.length === 17) {  // Expected length: 5 + 4 + 4 + 4
            return { phrase: phrase, length: phrase.length };
        }
        
        attempts++;
        rightCycler.resetPermutation();
    }
    
    throw new Error("Failed to generate a valid long_7sus4 phrase after maximum attempts");
}

// Generate short 25 major phrase - EXACT MATCH TO PYTHON
function generateShort25MajorPhrase(keyName) {
    const maxAttempts = Math.max(100, window.CELLS2.length * 3);
    for (let attempts = 0; attempts < maxAttempts; attempts++) {
        const rightCell = rightCycler.nextItem();
        const firstNoteRight = getCellFirstPitchClass(rightCell);

        let compatibleLeft = window.CELLS2.filter(
            (cell) => getCellLastPitchClass(cell) === firstNoteRight
        );
        compatibleLeft = excludeSameCellAs(rightCell, compatibleLeft);

        let leftCell;
        if (compatibleLeft.length > 0) {
            leftCell = new Cycler(compatibleLeft).nextItem();
        } else {
            const pool = excludeSameCellAs(rightCell, window.CELLS2);
            if (!pool.length) continue;
            leftCell = new Cycler(pool).nextItem();
        }

        const adjustedRight = adjustRightCell(leftCell, rightCell);
        const useEvents = isRichCell(rightCell) || isRichCell(leftCell);
        const phrase = useEvents
            ? appendCellAsEvents(leftCell, adjustedRight)
            : appendCell(leftCell, adjustedRight);

        return { phrase, length: phrase.length, cellsUsed: [leftCell, rightCell] };
    }
    throw new Error("No distinct short_25_major cell pair found after maximum attempts");
}

function prependTwoBaseCellsOntoLong25Major(phrase, phraseUsed) {
    const cellSets = [window.CELLS, window.CELLS_FILTERED_NO_E];
    const positionNames = ["Position 1", "Position 0"];

    for (let i = 0; i < cellSets.length; i++) {
        const cellSet = cellSets[i];
        const positionName = positionNames[i];
        let compatibleCells = cellsCompatibleWithPhraseStart(cellSet, phrase);
        if (!compatibleCells.length) {
            compatibleCells = cellSet.filter(
                (cell) => getCellLastPitchClass(cell) === phraseStartPitchClass(phrase)
            );
        }
        if (!compatibleCells.length) {
            throw new Error(`No compatible cells found for long_25_major phrase at ${positionName}`);
        }

        const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
        if (!unusedCompatibleCells.length) {
            throw new Error(`No unused compatible cells found for long_25_major phrase at ${positionName}`);
        }

        const leftCell = new Cycler(unusedCompatibleCells).nextItem();
        console.log(`Long 251 major - ${positionName}:`, leftCell, "starts with:", getCellFirstNote(leftCell));
        phraseUsed.add(leftCell);
        if (phraseHasEventRhythm(phrase) || isRichCell(leftCell)) {
            const tail = phraseHasEventRhythm(phrase)
                ? phrase
                : ensurePhraseEvents(phrase);
            const adjustedPhrase = adjustEventsToConnect(leftCell, tail);
            phrase = prependCellAsEvents(leftCell, adjustedPhrase);
        } else {
            const adjustedPhrase = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedPhrase);
        }
    }
    return phrase;
}

function generateLong25MajorClassicTail(keyName) {
    const shortResult = generateShort25MajorPhrase(keyName);
    let phrase = shortResult.phrase;
    const eventPhrase = phraseHasEventRhythm(phrase);
    console.log(
        "Long 25 major - classic tail (positions 2–3):",
        eventPhrase ? phraseToPitchStringsLocal(phrase).join(" ") : phrase.join(" ")
    );
    const phraseUsed = createPhraseCellUsage(shortResult.cellsUsed || []);
    phrase = prependTwoBaseCellsOntoLong25Major(phrase, phraseUsed);
    if (!validatePhraseForProblematicSequence(phraseToPitchStringsLocal(phrase))) {
        throw new Error("Generated phrase contains problematic sequence, retrying...");
    }
    return { phrase, length: phrase.length, usedAltResolution: false };
}

function poolCellsEndingOnPitchClass(cellSet, targetPc) {
    if (targetPc === undefined) return [];
    return cellSet.filter(
        (cell) => pitchClassFromNote(getCellLastNote(cell)) === targetPc
    );
}

/**
 * Right: one 9-eighth ALT_RESOLUTION_PHRASE.
 * Left (from right): CELLS — last pitch must = ALT first (C / E / A, etc.).
 * Leftmost: CELLS_FILTERED_NO_E.
 */
function generateLong25MajorAltResolutionTail() {
    const altPool = window.ALT_RESOLUTION_PHRASE;
    if (!altPool?.length) {
        throw new Error("ALT_RESOLUTION_PHRASE not defined");
    }

    const shuffledAlts = [...altPool].sort(() => Math.random() - 0.5);

    for (const altCell of shuffledAlts) {
        const altStart = getCellFirstNote(altCell);
        const altStartPc = pitchClassFromNote(altStart);
        const pos1Pool = poolCellsEndingOnPitchClass(window.CELLS, altStartPc);

        if (!pos1Pool.length) {
            console.warn(
                "ALT: no CELLS (pos 1) ending on pitch class",
                altStartPc,
                "for ALT start",
                altStart
            );
            continue;
        }

        const pos1Order = [...pos1Pool].sort(() => Math.random() - 0.5);
        const maxPos1Tries = Math.min(pos1Order.length, 60);

        for (let i = 0; i < maxPos1Tries; i++) {
            const cell1 = pos1Order[i];
            let phrase = cellToEvents(altCell);
            const phraseUsed = createPhraseCellUsage([altCell, cell1]);

            phrase = prependCellAsEvents(
                cell1,
                adjustEventsToConnect(cell1, phrase)
            );

            const pos0TargetPc = pitchClassFromNote(phraseStartNote(phrase));
            let pos0Pool = poolCellsEndingOnPitchClass(
                window.CELLS_FILTERED_NO_E,
                pos0TargetPc
            );
            pos0Pool = phraseUsed.filterUnused(pos0Pool);
            if (!pos0Pool.length) continue;

            const cell0 = pos0Pool[Math.floor(Math.random() * pos0Pool.length)];
            phraseUsed.add(cell0);
            phrase = prependCellAsEvents(
                cell0,
                adjustEventsToConnect(cell0, phrase)
            );

            if (phrase.length < 15) continue;

            const pitchOnly = phraseToPitchStringsLocal(phrase);
            if (!validatePhraseForProblematicSequence(pitchOnly)) continue;

            console.log("Long 25 major ALT tail OK", {
                altStart,
                pos1: getCellFirstNote(cell1),
                pos0: getCellFirstNote(cell0),
                events: phrase.length,
            });
            return {
                phrase,
                length: phrase.length,
                usedAltResolution: true,
            };
        }
    }
    throw new Error("Failed to build long_25_major with ALT_RESOLUTION_PHRASE");
}

/** Increments each long_25_major generatePhrase call; ALT on every 4th call. */
let long25MajorGenCycle = 0;

// Generate long 25 major — classic short tail or single ALT_RESOLUTION_PHRASE on the right
function generateLong25MajorPhrase(keyName, options = {}) {
    const wantsAlt = options.tryAlt === true;

    if (wantsAlt && window.ALT_RESOLUTION_PHRASE?.length) {
        try {
            return generateLong25MajorAltResolutionTail();
        } catch (err) {
            console.log("long_25_major ALT tail failed, using classic:", err.message);
        }
    }
    return generateLong25MajorClassicTail(keyName);
}

// Generate long side-step 25 phrase
function generateLongSideStep25Phrase(keyName) {
    let resolutionCell = resolutionCycler.nextItem();  // Position 3 (rightmost, first in time)
    let phrase = resolutionCell;
    console.log('Long side-step 25 - Position 3 (resolution):', resolutionCell, 'starts with:', getCellFirstNote(resolutionCell));
    
    // Position order: [position 2, position 1, position 0] - added right to left
    // Position 3 (Resolution): Uses MAJOR_RESOLUTION_CELLS - the final resolution cell
    // Position 2: Uses CELLS2 (same as Major long 25 construction)
    // Position 1: Uses CELLS_up1 (new cell set)
    // Position 0 (Leftmost): Uses CELLS_up1 (new cell set)
    const cellSets = [window.CELLS2, window.CELLS_up1, window.CELLS_up1];
    const positionNames = ['Position 2', 'Position 1', 'Position 0'];
    const phraseUsed = createPhraseCellUsage([resolutionCell]);
    
    for (let i = 0; i < cellSets.length; i++) {
        const cellSet = cellSets[i];
        const positionName = positionNames[i];
        const firstNoteCurrent = phraseStartPitchClass(phrase);
        const dominantCompatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
        
        console.log(`Looking for ${positionName} cells ending with pitch class:`, firstNoteCurrent);
        console.log(`Found ${dominantCompatibleCells.length} compatible cells in ${positionName}`);
        
        if (dominantCompatibleCells.length > 0) {
            const unusedCompatibleCells = phraseUsed.filterUnused(dominantCompatibleCells);
            
            if (unusedCompatibleCells.length === 0) {
                throw new Error(`No unused compatible cells found for long side-step 25 phrase at ${positionName}`);
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            console.log(`Long side-step 25 - ${positionName}:`, leftCell, 'starts with:', getCellFirstNote(leftCell));
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
        } else {
            throw new Error(`No compatible cells found for long side-step 25 phrase at ${positionName}`);
        }
    }
    
    // Validate phrase for problematic sequence
    if (!validatePhraseForProblematicSequence(phrase)) {
        throw new Error("Generated phrase contains problematic sequence, retrying...");
    }
    
    return { phrase: phrase, length: phrase.length };
}

// Generate short 25 minor phrase - EXACT MATCH TO PYTHON
function generateShort25MinorPhrase(keyName) {
    const maxAttempts = Math.max(100, MINOR_B_CELLS.length * 3);
    for (let attempts = 0; attempts < maxAttempts; attempts++) {
        const rightCell = rightCycler.nextItem();
        const firstNoteRight = getCellFirstPitchClass(rightCell);

        let compatibleLeft = MINOR_B_CELLS.filter(
            (cell) => getCellLastPitchClass(cell) === firstNoteRight
        );
        compatibleLeft = excludeSameCellAs(rightCell, compatibleLeft);

        let leftCell;
        if (compatibleLeft.length > 0) {
            leftCell = new Cycler(compatibleLeft).nextItem();
        } else {
            const pool = excludeSameCellAs(rightCell, MINOR_B_CELLS);
            if (!pool.length) continue;
            leftCell = new Cycler(pool).nextItem();
        }

        const adjustedRight = adjustRightCell(leftCell, rightCell);
        const phrase = appendCell(leftCell, adjustedRight);

        if (!validatePhraseForProblematicSequence(phrase)) {
            continue;
        }

        return { phrase, length: phrase.length, cellsUsed: [leftCell, rightCell] };
    }
    throw new Error("No distinct short_25_minor cell pair found after maximum attempts");
}

// Generate long 25 minor phrase — right two cells identical to short 25 minor; prepend two CELLSM5 on the left
function generateLong25MinorPhrase(keyName) {
    const shortResult = generateShort25MinorPhrase(keyName);
    let phrase = shortResult.phrase;
    console.log('Long 251 minor - short tail (positions 2–3):', phrase.join(' '));

    // Now add two cells from CELLSM5 to the left, ensuring connectivity
    const cellSets = [window.CELLSM5, window.CELLSM5];  // Two additional cells
    const phraseUsed = createPhraseCellUsage(shortResult.cellsUsed || []);
    
    for (let i = 0; i < cellSets.length; i++) {
        const cellSet = cellSets[i];
        const firstNoteCurrent = phraseStartPitchClass(phrase);  // Get pitch class of first note
        const compatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
        
        if (compatibleCells.length > 0) {
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            
            if (unusedCompatibleCells.length === 0) {
                throw new Error("No unused compatible cells found for long_25_minor phrase");
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            const adjustedPhrase = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedPhrase);  // Remove last note of left cell, add entire adjusted phrase
        } else {
            throw new Error("No compatible cells found for long_25_minor phrase");
        }
    }
    
    // Validate phrase for problematic sequence
    if (!validatePhraseForProblematicSequence(phrase)) {
        throw new Error("Generated phrase contains problematic sequence, retrying...");
    }
    
    return { phrase: phrase, length: phrase.length };
}

// Generate turnaround phrase - EXACT MATCH TO PYTHON
function generateTurnaroundPhrase(keyName) {
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        let resolutionCell = rightCycler.nextItem();  // From MAJOR_RESOLUTION_CELLS (matching Python)
        let phrase = resolutionCell;
        const cellSets = [window.CELLS2, window.MINOR_C_CELLS_DOWN2, TURNAROUND_CELLS_1];
        let validPhrase = true;
        const phraseUsed = createPhraseCellUsage([resolutionCell]);
        
        for (let i = 0; i < cellSets.length; i++) {
            const cellSet = cellSets[i];
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            const compatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
            
            if (compatibleCells.length === 0) {
                validPhrase = false;
                break;
            }
            
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            
            if (unusedCompatibleCells.length === 0) {
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
        }
        
        if (validPhrase && phrase.length === 17) {
            phrase = validateResolutionCell(phrase, "turnaround");
            
            // Validate phrase for problematic sequence
            if (!validatePhraseForProblematicSequence(phrase)) {
                validPhrase = false;
                continue; // Try again with a new attempt
            }
            
            return { phrase: phrase, length: phrase.length };
        }
        
        attempts++;
        rightCycler.resetPermutation();
    }
    
    throw new Error("Failed to generate a valid turnaround phrase after maximum attempts");
}

// Generate rhythm changes 5-6 phrase - EXACT MATCH TO PYTHON
function generateRhythmChanges56Phrase(keyName) {
    console.log('generateRhythmChanges56Phrase called with keyName:', keyName);
    console.log('DFB cells available:', window.DFB ? window.DFB.length : 'undefined');
    console.log('CELLS_up5 cells available:', window.CELLS_up5 ? window.CELLS_up5.length : 'undefined');
    console.log('CELLS cells available:', CELLS ? CELLS.length : 'undefined');
    
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        let resolutionCell = resolutionCycler.nextItem();  // From DFB
        console.log('Attempt', attempts + 1, 'resolution cell:', resolutionCell);
        let phrase = resolutionCell;
        const cellSets = [window.CELLS_up5, CELLS, CELLS];
        let validPhrase = true;
        
        const phraseUsed = createPhraseCellUsage([resolutionCell]);
        
        for (let i = 0; i < cellSets.length; i++) {
            const cellSet = cellSets[i];
            const cellSetName = i === 0 ? 'CELLS_up5' : 'CELLS';
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent, 'in', cellSetName);
            
            const compatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
            console.log('Found', compatibleCells.length, 'compatible cells in', cellSetName);
            
            if (compatibleCells.length === 0) {
                console.log('No compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            // Filter out cells that have already been used within this specific cell set
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            console.log('Found', unusedCompatibleCells.length, 'unused compatible cells in', cellSetName);
            
            if (unusedCompatibleCells.length === 0) {
                console.log('No unused compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            
            // For the fourth cell (i=2, from CELLS), check that it starts with 'E', 'G', or 'D' before modulation
            if (i === 2) {
                const firstNote = leftCell[0].slice(0, -1); // Remove octave number
                if (!['E', 'G', 'D'].includes(firstNote)) {
                    console.log('Fourth cell starts with', firstNote, 'which is not allowed (must be E, G, or D), skipping this cell');
                    validPhrase = false;
                    break;
                }
                console.log('Fourth cell starts with', firstNote, 'which is allowed (E, G, or D)');
            }
            
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
            console.log('Added cell, phrase length now:', phrase.length);
        }
        
        if (validPhrase && phrase.length === 17) {
            // Validate phrase for problematic sequence
            if (!validatePhraseForProblematicSequence(phrase)) {
                validPhrase = false;
                continue; // Try again with a new attempt
            }
            
            console.log('Successfully generated rhythm changes 5-6 phrase:', phrase);
            return { phrase: phrase, length: phrase.length };
        }
        
        attempts++;
        resolutionCycler.resetPermutation();
    }
    
    console.error('Failed to generate rhythm changes 5-6 phrase after', maxAttempts, 'attempts');
    throw new Error("Failed to generate a valid rhythm_changes_56 phrase after maximum attempts");
}

// Generate ii7 to V7 phrase - EXACT MATCH TO PYTHON
function generateII7ToV7Phrase(keyName) {
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        let resolutionCell = resolutionCycler.nextItem();  // From CELLS_down5
        let phrase = resolutionCell;
        const cellSets = [window.CELLS_down5, window.CELLS_up2, window.CELLS_up2];
        let validPhrase = true;
        
        const phraseUsed = createPhraseCellUsage([resolutionCell]);
        
        for (let i = 0; i < cellSets.length; i++) {
            const cellSet = cellSets[i];
            const cellSetName = i === 0 ? 'CELLS_down5' : 'CELLS_up2';
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            const compatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
            
            if (compatibleCells.length === 0) {
                validPhrase = false;
                break;
            }
            
            // Filter out cells that have already been used within this specific cell set
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            
            if (unusedCompatibleCells.length === 0) {
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
        }
        
        if (validPhrase && phrase.length === 17) {
            // Validate phrase for problematic sequence
            if (!validatePhraseForProblematicSequence(phrase)) {
                validPhrase = false;
                continue; // Try again with a new attempt
            }
            
            return { phrase: phrase, length: phrase.length };
        }
        
        attempts++;
        resolutionCycler.resetPermutation();
    }
    
    throw new Error("Failed to generate a valid ii7_to_v7 phrase after maximum attempts");
}

// Generate iii to biii° phrase
function generateIiiToBiiiPhrase(keyName) {
    // Debug: Check if long cells are available
    console.log('=== generateIiiToBiiiPhrase called ===');
    console.log('window.BASE_LONG_BIIICELLS:', window.BASE_LONG_BIIICELLS);
    console.log('window.PRE_BIIICELLS:', window.PRE_BIIICELLS);
    
    const maxAttempts = 50; // Limit attempts to avoid infinite loops
    
    // Define the cells to exclude from right cell selection
    const excludedCells = [
        ["D4","B3","C4","D4","D#4"],
        ["B4","A4","F#4","G4","G#4"],
        ["C4", "F4", "Ab4", "Eb4", "F#4"],
        ["A4","D5","B4","F#4","D#4"],
        ["A4","D5","F5","C5","D#5"],
        ["C4","F4","D4","A3","F#3"]
    ];
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const rightCell = rightCycler.nextItem();
        const firstNoteRight = rightCell[0].slice(0, -1); // Remove octave
        
        // Skip any of the four excluded cells (check both 5-note and 9-note versions)
        const isExcludedCell = excludedCells.some(excludedCell => {
            // For 5-note cells, check exact match
            if (rightCell.length === 5) {
                return rightCell.every((note, index) => note === excludedCell[index]);
            }
            // For 9-note cells, check if they contain the excluded pattern
            if (rightCell.length === 9) {
                // Check if any 5-note subsequence matches the excluded pattern
                for (let i = 0; i <= 4; i++) {
                    const subsequence = rightCell.slice(i, i + 5);
                    if (subsequence.every((note, index) => note === excludedCell[index])) {
                        return true;
                    }
                }
                return false;
            }
            return false;
        });
        
        if (isExcludedCell) {
            continue; // Try again with a new right cell
        }
        
        // Find compatible left cells from PRE_BIIICELLS or BASE_LONG_BIIICELLS (cells that end with the same pitch class as right cell starts)
        // For positions 2 and 3, we can use either the original cells or the new long cells
        // Note: The new long cells are 9-note cells that can fill positions 2 and 3
        
        // Debug: Log available cell sets
        console.log('Available PRE_BIIICELLS:', window.PRE_BIIICELLS ? window.PRE_BIIICELLS.length : 'undefined');
        console.log('Available BASE_LONG_BIIICELLS:', window.BASE_LONG_BIIICELLS ? window.BASE_LONG_BIIICELLS.length : 'undefined');
        console.log('First note of right cell:', firstNoteRight);
        
        const compatibleLeft = [...window.PRE_BIIICELLS, ...window.BASE_LONG_BIIICELLS].filter(cell => getCellLastPitchClass(cell) === firstNoteRight);
        
        console.log('Compatible left cells found:', compatibleLeft.length);
        console.log('Compatible cells:', compatibleLeft.map(cell => ({ length: cell.length, lastNote: cell[cell.length - 1], firstNote: cell[0] })));
        
        // If no compatible left cells, try a new right cell
        if (compatibleLeft.length === 0) {
            continue; // Try again with a new right cell
        }
        
        // Found compatible cells, select one from the compatible cells
        const leftCell = compatibleLeft[Math.floor(Math.random() * compatibleLeft.length)];
        
        // Log when long cells are used
        if (leftCell.length === 9) {
            console.log('Using long cell for left cell (position 2):', leftCell);
        }
        if (rightCell.length === 9) {
            console.log('Using long cell for right cell (position 3):', rightCell);
        }
        
        // Debug: Log the selected cells
        console.log('Selected left cell (length:', leftCell.length, '):', leftCell);
        console.log('Selected right cell (length:', rightCell.length, '):', rightCell);
        
        // For iii to biii° phrases, use cells directly without octave adjustment to preserve cell shapes
        const adjustedRight = adjustRightCell(leftCell, rightCell);
        const phrase = appendCell(leftCell, adjustedRight);
        
        // Validate phrase for problematic sequence
        if (!validatePhraseForProblematicSequence(phrase)) {
            continue; // Try again with a new right cell
        }
        
        return { phrase: phrase, length: phrase.length };
    }
    
    // If we get here, we couldn't find compatible cells after max attempts
    console.error('Could not find compatible cells for iii to biii° phrase after', maxAttempts, 'attempts');
    throw new Error('Unable to generate iii to biii° phrase - no compatible cell combinations found');
}

// Generate long iii to biii° phrase
function generateLongIiiToBiiiPhrase(keyName) {
	// Helpers: transpose by octaves and fit into F3..C5
	const transposeCellByOctaves = (cell, octaves) => {
		if (!octaves) return cell.slice();
		return cell.map(n => {
			const [pc, oc] = noteToPitch(n);
			const pitchName = PITCH_CLASSES_SHARP[pc];
			return `${pitchName}${oc + octaves}`;
		});
	};
	const fitLongCellIntoRange = (cell) => {
		const toAbs = (n) => {
			const [pc, oc] = noteToPitch(n);
			return oc * 12 + pc;
		};
		const inRange = (c) => {
			const vals = c.map(toAbs);
			const mn = Math.min(...vals), mx = Math.max(...vals);
			return mn >= (3*12 + 5) && mx <= (5*12 + 0); // F3..C5
		};
		if (inRange(cell)) return cell;
		const candidates = [0, -1, 1, -2, 2].map(o => transposeCellByOctaves(cell, o));
		for (const cand of candidates) if (inRange(cand)) return cand;
		return cell;
	};

	// Decide mode per 9-cycle: 6 long phrases, 3 short (original)
	if (!window.iiiBiiiModeQueue || window.iiiBiiiModeQueue.length === 0) {
		window.iiiBiiiModeQueue = [
			'long','long','long','long','long','long',
			'short','short','short'
		];
		for (let i = window.iiiBiiiModeQueue.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[window.iiiBiiiModeQueue[i], window.iiiBiiiModeQueue[j]] = [window.iiiBiiiModeQueue[j], window.iiiBiiiModeQueue[i]];
		}
		console.log('Shuffled iii→biii 9-cycle (6 long, 3 short)');
	}
	const mode = window.iiiBiiiModeQueue[0]; // peek; advance on success only

	// Right segment: long cell (positions 2+3) or short pos3 (from BASE_BIIICELLS)
	let phrase;
	if (mode === 'long') {
		const longCells = window.BASE_LONG_BIIICELLS || [];
		if (!window.longIiiQueue || window.longIiiQueue.length === 0) {
			window.longIiiQueue = [...longCells];
			for (let i = window.longIiiQueue.length - 1; i > 0; i--) {
				const j = Math.floor(Math.random() * (i + 1));
				[window.longIiiQueue[i], window.longIiiQueue[j]] = [window.longIiiQueue[j], window.longIiiQueue[i]];
			}
		}
		let rightCell = window.longIiiQueue.shift();
		rightCell = fitLongCellIntoRange(rightCell);
		phrase = [...rightCell];
		console.log('iii→biii Mode=long. Right segment (pos2+3):', rightCell);
	} else {
		// short original: pos3 and pos2 from BASE_BIIICELLS; ban two specific pos3 patterns
		const bannedPos3 = [
			["D4","B3","C4","D4","D#4"],
			["B4","A4","F#4","G4","G#4"]
		];
		const bannedSet = new Set(bannedPos3.map(c => c.join(' ')));
		const base = window.BASE_BIIICELLS || [];
		const pos3Candidates = base.filter(c => !bannedSet.has(c.join(' ')));
		if (pos3Candidates.length === 0) throw new Error('No pos3 candidates (iii→biii short)');
		let rightCell = new Cycler(pos3Candidates).nextItem();
		phrase = [...rightCell];
		console.log('iii→biii Mode=short. pos3:', rightCell);
		// pick pos2 to connect into pos3
		const pos2Candidates = base.filter(c => c[c.length - 1].slice(0, -1) === rightCell[0].slice(0, -1));
		if (pos2Candidates.length === 0) throw new Error('No pos2 candidates (iii→biii short)');
		const pos2 = new Cycler(pos2Candidates).nextItem();
		const adjusted = adjustRightCell(pos2, phrase);
		phrase = prependCell(pos2, adjusted);
		console.log('iii→biii Mode=short. Added pos2, length:', phrase.length);
	}

	// Position 1 from PRE_BIIICELLS; Position 0 from MAJOR_CELLS (filtered no 'G' start)
	const pos1Set = window.PRE_BIIICELLS || [];
	const pos0Set = (window.MAJOR_CELLS || []).filter(c => c[0].slice(0, -1) !== 'G');
	const cellSets = [pos1Set, pos0Set]; // i=0 -> pos1 (PRE_BIIICELLS), i=1 -> pos0 (filtered MAJOR_CELLS)

	for (let i = 0; i < cellSets.length; i++) {
		const cellSet = cellSets[i];
		const phraseFirstPitch = noteToPitch(phraseStartNote(phrase))[0];
		const compatibleCells = cellSet.filter(cell => noteToPitch(getCellLastNote(cell))[0] === phraseFirstPitch);
		if (compatibleCells.length === 0) throw new Error('No compatible cells (iii→biii)');
		const leftCell = new Cycler(compatibleCells).nextItem();
		const adjusted = adjustRightCell(leftCell, phrase);
		phrase = prependCell(leftCell, adjusted);
	}

	// advance cycle only on success
	if (window.iiiBiiiModeQueue && window.iiiBiiiModeQueue.length) {
		window.iiiBiiiModeQueue.shift();
	}

	return { phrase: phrase, length: phrase.length };
}

// Generate old biii° to ii phrase (original logic)
function generateBiiiToIiOldPhrase(keyName) { // Now generates vi to II7b9 phrases
    // Debug: Check if long cells are available
    console.log('=== generateBiiiToIiOldPhrase called ===');
    console.log('window.BASE_LONG_BIIICELLS:', window.BASE_LONG_BIIICELLS);
    console.log('window.BASE_BIIICELLS:', window.BASE_BIIICELLS);
    console.log('window.CELLS_up5:', window.CELLS_up5);
    
    // Short version: 1 cell from CELLS_up2 (left, excludes cells starting with "G") + 1 cell from BASE_BIIICELLS or BASE_LONG_BIIICELLS (right)
    

    
    const maxAttempts = 50; // Limit attempts to avoid infinite loops
    
    // Define the cells to exclude (from data.js lines 235-238 and 251-254)
    const excludedCells = [
        ["D4","B3","C4","D4","D#4"],
        ["B4","A4","F#4","G4","G#4"],
        ["C4", "F4", "Ab4", "Eb4", "F#4"],
        ["A4","D5","B4","F#4","D#4"],
        ["A4","D5","F5","C5","D#5"],
        ["C4","F4","D4","A3","F#3"]
    ];
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        // For positions 2 and 3, we can use either the original cells or the new long cells
        const rightCell = new Cycler([...window.BASE_BIIICELLS, ...window.BASE_LONG_BIIICELLS]).nextItem();
        const firstNoteRight = rightCell[0].slice(0, -1); // Remove octave
        
        // Debug: Log right cell selection
        console.log('Selected right cell:', rightCell);
        console.log('Right cell length:', rightCell.length);
        console.log('First note of right cell:', firstNoteRight);
        
        // Skip any of the four excluded cells (check both 5-note and 9-note versions)
        const isExcludedCell = excludedCells.some(excludedCell => {
            // For 5-note cells, check exact match
            if (rightCell.length === 5) {
                return rightCell.every((note, index) => note === excludedCell[index]);
            }
            // For 9-note cells, check if they contain the excluded pattern
            if (rightCell.length === 9) {
                // Check if any 5-note subsequence matches the excluded pattern
                for (let i = 0; i <= 4; i++) {
                    const subsequence = rightCell.slice(i, i + 5);
                    if (subsequence.every((note, index) => note === excludedCell[index])) {
                        return true;
                    }
                }
                return false;
            }
            return false;
        });
        
        if (isExcludedCell) {
            continue; // Try again with a new right cell
        }
        
        // Extra cells for the left cell
        const extraCells = [
            ["A3", "G3", "F#3", "E3", "D#3"],
            ["F#3", "A3", "C4", "E4", "D#4"],
            ["F#4", "A3", "C4", "E4", "D#4"],
            ["E4", "G4", "F#4", "E4", "D#4"],
            ["C4", "A3", "F#3", "E3", "D#3"],
            ["F#4", "C4", "E4", "D4", "D#4"]
        ];
        
        // Find compatible left cells from CELLS_up2 + extra cells (cells that end with the same pitch class as right cell starts)
        // Filter out cells starting with "G" for the leftmost cell
        // Note: The right cell (position 3) can use either the original cells or the new long cells
        const allLeftCells = [...window.CELLS_up2, ...extraCells];
        const compatibleLeft = allLeftCells.filter(cell => {
            const cellEndsWith = getCellLastPitchClass(cell);
            const cellStartsWith = cell[0].slice(0, -1);
            return cellEndsWith === firstNoteRight && cellStartsWith !== 'G';
        });
        
        // If no compatible left cells, try a new right cell
        if (compatibleLeft.length === 0) {
            continue; // Try again with a new right cell
        }
        
        // Filter out forbidden patterns from the left cell
        const forbiddenPatterns = [
            ["A5", "G5", "F#5", "G5", "D#5"],
            ["C5", "E4", "Eb4", "E4", "B4"]
        ];
        
        const compatibleLeftFiltered = compatibleLeft.filter(cell => {
            const cellPitchClasses = cell.map(note => noteToPitch(note)[0]);
            const matchesForbiddenPattern = forbiddenPatterns.some(forbiddenPattern => {
                const forbiddenPitchClasses = forbiddenPattern.map(note => noteToPitch(note)[0]);
                return cellPitchClasses.every((pitchClass, index) => 
                    pitchClass === forbiddenPitchClasses[index]
                );
            });
            return !matchesForbiddenPattern;
        });
        
        if (compatibleLeftFiltered.length === 0) {
            continue; // Try again with a new right cell
        }
        
        // Found compatible cells, select one from the filtered compatible cells
        const leftCell = compatibleLeftFiltered[Math.floor(Math.random() * compatibleLeftFiltered.length)];
        
        // Log when long cells are used
        if (leftCell.length === 9) {
            console.log('Using long cell for left cell (position 2):', leftCell);
        }
        if (rightCell.length === 9) {
            console.log('Using long cell for right cell (position 3):', rightCell);
        }
        
        // For biii° to ii phrases, use cells directly without octave adjustment to preserve cell shapes
        const adjustedRight = adjustRightCell(leftCell, rightCell);
        const phrase = appendCell(leftCell, adjustedRight);
        
        return { phrase: phrase, length: phrase.length };
    }
    
    // If we get here, we couldn't find compatible cells after max attempts
    console.error('Could not find compatible cells for vi to II7b9 phrase after', maxAttempts, 'attempts');
    throw new Error('Unable to generate vi to II7b9 phrase - no compatible cell combinations found');
}

// Generate long vi to II7b9 phrase - similar to long 25 minor approach
function generateLongBiiiToIiOldPhrase(keyName) {
    // Long version: 2 cells from CELLS_up2 (cells 0,1, where cell 0 excludes cells starting with "G") + 1 long cell from BASE_LONG_BIIICELLS (fills positions 2+3)
    // Modes: long (17 notes), short (20 notes)
    const maxAttempts = 50;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        try {
            // Start with a long cell from BASE_LONG_BIIICELLS (this fills both positions 2 and 3)
            // PRIORITIZE long cells for positions 2 and 3
            const availableCells = [...window.BASE_BIIICELLS, ...window.BASE_LONG_BIIICELLS];
            console.log('Available cells for selection:', availableCells.length);
            console.log('BASE_BIIICELLS count:', window.BASE_BIIICELLS ? window.BASE_BIIICELLS.length : 'undefined');
            console.log('BASE_LONG_BIIICELLS count:', window.BASE_LONG_BIIICELLS ? window.BASE_LONG_BIIICELLS.length : 'undefined');
            console.log('Sample long cell:', window.BASE_LONG_BIIICELLS ? window.BASE_LONG_BIIICELLS[0] : 'undefined');
            
            // Helper: transpose a cell by N octaves (keeps pitch classes)
            const transposeCellByOctaves = (cell, octaves) => {
                if (!octaves) return cell.slice();
                return cell.map(n => {
                    const [pc, oc] = noteToPitch(n);
                    const pitchName = PITCH_CLASSES_SHARP[pc];
                    return `${pitchName}${oc + octaves}`;
                });
            };
            // Helper: fit long cell into F3..C5 if possible by octave shift
            const fitLongCellIntoRange = (cell) => {
                const toAbs = (n) => {
                    const [pc, oc] = noteToPitch(n);
                    return oc * 12 + pc;
                };
                const inRange = (c) => {
                    const vals = c.map(toAbs);
                    const mn = Math.min(...vals), mx = Math.max(...vals);
                    return mn >= (3*12 + 5) && mx <= (5*12 + 0); // F3..C5
                };
                if (inRange(cell)) return cell;
                const candidates = [0, -1, 1, -2, 2].map(o => transposeCellByOctaves(cell, o));
                for (const cand of candidates) if (inRange(cand)) return cand;
                return cell; // fallback
            };

            // Decide mode per 9-cycle: 6 long phrases, 3 short (original)
            if (!window.biiiModeQueue || window.biiiModeQueue.length === 0) {
                window.biiiModeQueue = [
                    'long','long','long','long','long','long',
                    'short','short','short'
                ];
                // Shuffle
                for (let i = window.biiiModeQueue.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [window.biiiModeQueue[i], window.biiiModeQueue[j]] = [window.biiiModeQueue[j], window.biiiModeQueue[i]];
                }
                console.log('Shuffled 9-cycle (6 long, 3 short)');
            }
            const mode = window.biiiModeQueue[0]; // peek; advance only on success

            let rightCell;
            let useLong = (mode === 'long');
            if (useLong) {
                const longCells = window.BASE_LONG_BIIICELLS || [];
                if (longCells.length > 0) {
                    if (!window.longBiiiQueue || window.longBiiiQueue.length === 0) {
                        window.longBiiiQueue = [...longCells];
                        for (let i = window.longBiiiQueue.length - 1; i > 0; i--) {
                            const j = Math.floor(Math.random() * (i + 1));
                            [window.longBiiiQueue[i], window.longBiiiQueue[j]] = [window.longBiiiQueue[j], window.longBiiiQueue[i]];
                        }
                        console.log('Shuffled long cells for new round');
                    }
                    rightCell = window.longBiiiQueue.shift();
                    rightCell = fitLongCellIntoRange(rightCell);
                    console.log('Mode=long. Selected LONG cell for positions 2+3:', rightCell);
                } else {
                    // Fallback to short if no long cells
                    useLong = false;
                }
            }
            if (!useLong) {
                // Short mode: positions 3 and 2 from BASE_BIIICELLS
                const bannedPos3 = [
                    ["D4","B3","C4","D4","D#4"],
                    ["B4","A4","F#4","G4","G#4"]
                ];
                const bannedSet = new Set(bannedPos3.map(c=>c.join(' ')));
                const base = window.BASE_BIIICELLS || [];
                const candidatesPos3 = base.filter(c => !bannedSet.has(c.join(' ')));
                if (candidatesPos3.length === 0) throw new Error('No pos3 candidates for short mode');
                rightCell = new Cycler(candidatesPos3).nextItem();
                console.log('Mode=short. Selected pos3:', rightCell);
            }
            
            // Define the cells to exclude from BASE_BIIICELLS (for cells 2 and 3)
            const excludedCells = [
                ["B4","C5","G#4","B4","A4"],
                ["D4","C4","B3","C4","F4"],
                ["D4","C4","B3","A3","C4"],
                ["C4", "Eb4", "B3", "Ab3", "A3"],
                ["A4","D5","B4","F#4","D#4"],
                ["A4","D5","F5","C5","D#5"],
                ["C4","F4","D4","A3","F#3"],
                ["C4","F4","Ab4","Eb4","F#4"]
            ];
            
            // Skip any of the excluded cells (check both 5-note and 9-note versions)
            const isExcludedCell = excludedCells.some(excludedCell => {
                // For 5-note cells, check exact match
                if (rightCell.length === 5) {
                    return rightCell.every((note, index) => note === excludedCell[index]);
                }
                // Do NOT exclude long (9-note) cells by 5-note patterns
                if (rightCell.length === 9) {
                    return false;
                }
                return false;
            });
            
            if (isExcludedCell) {
                attempts++;
                continue; // Try again with a new right cell
            }
            
            // Log when long cells are used
            if (rightCell.length === 9) {
                console.log('🎵 Using LONG cell for positions 2+3:', rightCell.length, 'notes');
            } else {
                console.log('📝 Using regular cell for positions 2+3:', rightCell.length, 'notes');
            }
            
            // Now build the phrase from right to left
            let phrase = [...rightCell];
            console.log('Starting phrase with right segment (length:', phrase.length, 'mode:', mode, '):', phrase);
            
            // For short mode, also pick position 2 from BASE_BIIICELLS to connect to pos3
            if (mode === 'short' && rightCell.length === 5) {
                const base = window.BASE_BIIICELLS || [];
                const pos2Candidates = base.filter(c => c[c.length-1].slice(0,-1) === rightCell[0].slice(0,-1));
                if (pos2Candidates.length === 0) throw new Error('No pos2 candidates for short mode');
                const pos2 = new Cycler(pos2Candidates).nextItem();
                const adjusted = adjustRightCell(pos2, phrase);
                phrase = prependCell(pos2, adjusted);
                console.log('Mode=short. Added pos2. Phrase length:', phrase.length);
            }
            

            
            // Now add two cells from CELLS2_up2 (position 1) then CELLS_up2 (position 0)
            // Extra cells for position 1
            const extraCells = [
                ["A3", "G3", "F#3", "E3", "D#3"],
                ["F#3", "A3", "C4", "E4", "D#4"],
                ["F#4", "A3", "C4", "E4", "D#4"],
                ["E4", "G4", "F#4", "E4", "D#4"],
                ["C4", "A3", "F#3", "E3", "D#3"],
                ["F#4", "C4", "E4", "D4", "D#4"]
            ];
            
            const pos0Set = (window.CELLS2_up2 && Array.isArray(window.CELLS2_up2) && window.CELLS2_up2.length) ? 
                [...window.CELLS2_up2, ...extraCells] : 
                [...window.CELLS_up2, ...extraCells]; // position 1 (includes extra cells)
            const pos1Set = window.CELLS_up2; // position 0
            const cellSets = [pos0Set, pos1Set]; // i=0 uses CELLS2_up2 + extra cells (position 1), i=1 uses CELLS_up2 (position 0)
            console.log('Cell sets order for positions 1 then 0:', {pos1: cellSets[0] === window.CELLS2_up2 ? 'CELLS2_up2' : 'CELLS_up2', pos0: cellSets[1] === window.CELLS2_up2 ? 'CELLS2_up2' : 'CELLS_up2'});
            const phraseUsed = createPhraseCellUsage([phrase]);
            
            for (let i = 0; i < cellSets.length; i++) {
                const cellSet = cellSets[i];
                const firstNoteCurrent = phraseStartPitchClass(phrase);  // Get pitch class of first note
                
                // Filter cells based on position: both positions exclude cells starting with "G"
                let compatibleCells;
                if (i === 1) {
                    // For cell 0 (leftmost), filter out cells starting with "G"
                    compatibleCells = cellSet.filter(cell => {
                        const cellEndsPitch = noteToPitch(getCellLastNote(cell))[0];
                        const phraseFirstPitch = noteToPitch(phraseStartNote(phrase))[0];
                        const cellStartsWith = getCellFirstPitchClass(cell);
                        return cellEndsPitch === phraseFirstPitch && cellStartsWith !== 'G';
                    });
                } else {
                    // For cell 1 (position 1), also filter out cells starting with "G"
                    compatibleCells = cellSet.filter(cell => {
                        const cellEndsPitch = noteToPitch(getCellLastNote(cell))[0];
                        const phraseFirstPitch = noteToPitch(phraseStartNote(phrase))[0];
                        const cellStartsWith = getCellFirstPitchClass(cell);
                        return cellEndsPitch === phraseFirstPitch && cellStartsWith !== 'G';
                    });
                }
                
                if (compatibleCells.length > 0) {
                    let unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
                    
                    if (unusedCompatibleCells.length === 0) {
                        throw new Error("No unused compatible cells found for long vi to II7b9 phrase");
                    }
                    
                    // For position 1 (i === 0), ban specific forbidden patterns
                    if (i === 0) {
                        const forbiddenPatterns = [
                            ["A5", "G5", "F#5", "G5", "D#5"],
                            ["C5", "E4", "Eb4", "E4", "B4"]
                        ];
                        
                        // Filter out cells that match forbidden patterns
                        unusedCompatibleCells = unusedCompatibleCells.filter(cell => {
                            const cellPitchClasses = cell.map(note => noteToPitch(note)[0]);
                            const matchesForbiddenPattern = forbiddenPatterns.some(forbiddenPattern => {
                                const forbiddenPitchClasses = forbiddenPattern.map(note => noteToPitch(note)[0]);
                                return cellPitchClasses.every((pitchClass, index) => 
                                    pitchClass === forbiddenPitchClasses[index]
                                );
                            });
                            return !matchesForbiddenPattern;
                        });
                        
                        console.log('After filtering forbidden patterns, remaining cells:', unusedCompatibleCells.length);
                        
                        if (unusedCompatibleCells.length === 0) {
                            console.log('No compatible cells after filtering forbidden patterns, restarting phrase');
                            attempts++;
                            break; // Break out of the inner loop to restart
                        }
                    }
                    
                    const leftCell = new Cycler(unusedCompatibleCells).nextItem();
                    
                    phraseUsed.add(leftCell);
                    
                    // Add the cell to the phrase (adjusting the connection)
                    const adjustedLeft = adjustRightCell(leftCell, phrase);
                    phrase = prependCell(leftCell, adjustedLeft);
                    console.log('Added cell', i, 'phrase length now:', phrase.length);
                    console.log('Cell', i, 'details - length:', leftCell.length, 'notes:', leftCell);
                    console.log('Current phrase:', phrase);
                } else {
                    throw new Error("No compatible cells found for long vi to II7b9 phrase");
                }
            }
            
            console.log('=== Final phrase structure ===');
            console.log('Total phrase length:', phrase.length);
            console.log('Expected length with long cells: 4+4+9 = 17 notes');
            console.log('Expected length with short mode: 4+4+5+5+2 = 20 notes');
            console.log('Final phrase:', phrase);
            console.log('=== End phrase structure ===');
            

            
            // Advance 9-mode cycle only on success
            if (window.biiiModeQueue && window.biiiModeQueue.length) {
                window.biiiModeQueue.shift();
            }
            
            return { phrase: phrase, length: phrase.length };
            
        } catch (error) {
            console.error(`Attempt ${attempts + 1} failed:`, error);
            attempts++;
        }
    }
    
    // If we get here, we've exceeded max attempts
    throw new Error(`Failed to generate a valid long vi to II7b9 phrase after ${maxAttempts} attempts`);
}

// Validate resolution cell - exact match to Python implementation
function validateResolutionCell(phrase, phraseType) {
    console.log(`Validating resolution cell for phrase type: ${phraseType}`);
    
    if (["short_25_major", "long_25_major", "long_side_step_25", "turnaround"].includes(phraseType)) {
        const pitchStrings = phraseToPitchStringsLocal(phrase);
        console.log(`Checking MAJOR_RESOLUTION_CELLS for ${phraseType}`);

        const resolutionPools = [MAJOR_RESOLUTION_CELLS];
        if (phraseType === "long_25_major" && window.ALT_RESOLUTION_PHRASE?.length) {
            resolutionPools.push(window.ALT_RESOLUTION_PHRASE);
        }
        for (const pool of resolutionPools) {
            for (const cell of pool) {
                const expectedTail = expandCellToPhraseTail(cell);
                const tailLen = expectedTail.length;
                if (pitchStrings.length < tailLen) continue;

                const phraseTail = pitchStrings.slice(-tailLen);
                const resolutionCellStr = phraseTail.join(" ");
                const expectedTailStr = expectedTail.join(" ");
                const phraseTailPcs = phraseTail.map((n) => n.slice(0, -1));
                const expectedTailPcs = expectedTail.map((n) => n.slice(0, -1));

                if (JSON.stringify(phraseTailPcs) !== JSON.stringify(expectedTailPcs)) {
                    continue;
                }

                if (resolutionCellStr === expectedTailStr) {
                    console.log(`Exact match found in resolution pool: ${cellKeyForSet(cell)}`);
                    return phrase;
                }

                console.log(`Pitch class match found, adjusting octaves: ${expectedTailPcs.join(" ")}`);
                const adjustedCell = adjustCellOctavesFromPhraseTail(cell, phrase);
                const useAltEventTail =
                    typeof window.phraseHasEventRhythm === "function" &&
                    window.phraseHasEventRhythm(phrase) &&
                    typeof window.altResolutionCellToPhraseTailEvents === "function" &&
                    window.altResolutionCellToPhraseTailEvents(cell) != null;
                let adjustedPhrase;
                if (useAltEventTail) {
                    const tailEvents = window.altResolutionCellToPhraseTailEvents(cell);
                    const adjustedTail = window.altResolutionCellToPhraseTailEvents(adjustedCell);
                    const base =
                        typeof window.normalizePhraseToEvents === "function"
                            ? window.normalizePhraseToEvents(phrase)
                            : phrase;
                    adjustedPhrase = base
                        .slice(0, -tailEvents.length)
                        .concat(adjustedTail);
                } else if (
                    typeof window.phraseHasEventRhythm === "function" &&
                    window.phraseHasEventRhythm(phrase) &&
                    typeof window.cellToEvents === "function"
                ) {
                    const tailEvents = window.cellToEvents(cell);
                    const adjustedTail = window.cellToEvents(adjustedCell);
                    const base = window.normalizePhraseToEvents(phrase);
                    adjustedPhrase = base
                        .slice(0, -tailEvents.length)
                        .concat(adjustedTail);
                } else {
                    adjustedPhrase = phrase
                        .slice(0, -tailLen)
                        .concat(expandCellToPhraseTail(adjustedCell));
                }
                console.log(`Adjusted phrase: ${phraseToPitchStringsLocal(adjustedPhrase).join(" ")}`);
                return adjustedPhrase;
            }
        }
    } else if (["short_25_minor", "long_25_minor"].includes(phraseType)) {
        const resolutionCell = phrase.slice(-5);
        
        // Check against minor_C_cells
        for (const cell of MINOR_C_CELLS) {
            const cellStr = cell.join(" ");
            const resolutionCellStr = resolutionCell.join(" ");
            if (cellStr === resolutionCellStr) {
                return phrase;
            }
        }
        
        // Check pitch class match and adjust octaves for minor cells
        const resolutionPitchClasses = resolutionCell.map(note => note.slice(0, -1));
        for (const cell of MINOR_C_CELLS) {
            const cellPitchClasses = cell.map(note => note.slice(0, -1));
            if (JSON.stringify(cellPitchClasses) === JSON.stringify(resolutionPitchClasses)) {
                // Similar octave adjustment logic for minor cells
                const adjustedCell = [];
                const refOctave = noteToPitch(resolutionCell[0])[1];
                
                for (let i = 0; i < cell.length; i++) {
                    const [pitchClass, octave] = noteToPitch(cell[i]);
                    const [cellFirstPitch, cellFirstOctave] = noteToPitch(cell[0]);
                    const newOctave = refOctave + (octave - cellFirstOctave);
                    
                    const pitchName = PITCH_CLASSES_SHARP[pitchClass];
                    const adjustedNote = `${pitchName}${newOctave}`;
                    adjustedCell.push(adjustedNote);
                }
                
                return phrase.slice(0, -5).concat(expandCellToPhraseTail(adjustedCell));
            }
        }
    } else if (phraseType === "rhythm_changes_56") {
        const resolutionCell = phrase.slice(-5);
        
        // Check against DFB
        for (const cell of DFB) {
            const cellStr = cell.join(" ");
            const resolutionCellStr = resolutionCell.join(" ");
            if (cellStr === resolutionCellStr) {
                return phrase;
            }
        }
        
        // Check pitch class match and adjust octaves for DFB
        const resolutionPitchClasses = resolutionCell.map(note => note.slice(0, -1));
        for (const cell of DFB) {
            const cellPitchClasses = cell.map(note => note.slice(0, -1));
            if (JSON.stringify(cellPitchClasses) === JSON.stringify(resolutionPitchClasses)) {
                // Similar octave adjustment logic for DFB
                const adjustedCell = [];
                const refOctave = noteToPitch(resolutionCell[0])[1];
                
                for (let i = 0; i < cell.length; i++) {
                    const [pitchClass, octave] = noteToPitch(cell[i]);
                    const [cellFirstPitch, cellFirstOctave] = noteToPitch(cell[0]);
                    const newOctave = refOctave + (octave - cellFirstOctave);
                    
                    const pitchName = PITCH_CLASSES_SHARP[pitchClass];
                    const adjustedNote = `${pitchName}${newOctave}`;
                    adjustedCell.push(adjustedNote);
                }
                
                return phrase.slice(0, -5).concat(expandCellToPhraseTail(adjustedCell));
            }
        }
    } else if (phraseType === "ii7_to_v7") {
        const resolutionCell = phrase.slice(-5);
        
        // Check against CELLS_down5
        for (const cell of window.CELLS_down5) {
            const cellStr = cell.join(" ");
            const resolutionCellStr = resolutionCell.join(" ");
            if (cellStr === resolutionCellStr) {
                return phrase;
            }
        }
        
        // Check pitch class match and adjust octaves for CELLS_down5
        const resolutionPitchClasses = resolutionCell.map(note => note.slice(0, -1));
        for (const cell of window.CELLS_down5) {
            const cellPitchClasses = cell.map(note => note.slice(0, -1));
            if (JSON.stringify(cellPitchClasses) === JSON.stringify(resolutionPitchClasses)) {
                // Similar octave adjustment logic for CELLS_down5
                const adjustedCell = [];
                const refOctave = noteToPitch(resolutionCell[0])[1];
                
                for (let i = 0; i < cell.length; i++) {
                    const [pitchClass, octave] = noteToPitch(cell[i]);
                    const [cellFirstPitch, cellFirstOctave] = noteToPitch(cell[0]);
                    const newOctave = refOctave + (octave - cellFirstOctave);
                    
                    const pitchName = PITCH_CLASSES_SHARP[pitchClass];
                    const adjustedNote = `${pitchName}${newOctave}`;
                    adjustedCell.push(adjustedNote);
                }
                
                return phrase.slice(0, -5).concat(expandCellToPhraseTail(adjustedCell));
            }
        }
    }
    
    return phrase;
}

// Generate backdoor 25 phrase - NEW FUNCTION
// Generate backdoor 25 phrase - COMPLETE REIMPLEMENTATION
function generateBackdoor25Phrase(keyName) {
    console.log('generateBackdoor25Phrase called with keyName:', keyName);
    console.log('BACKDOOR_RESOLUTION available:', window.BACKDOOR_RESOLUTION ? window.BACKDOOR_RESOLUTION.length : 'undefined', 'cells');
    console.log('CELLS2_down2 available:', window.CELLS2_down2 ? window.CELLS2_down2.length : 'undefined');
    console.log('CELLS_down2 available:', window.CELLS_down2 ? window.CELLS_down2.length : 'undefined');
    
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        // Create a cycler for the new BACKDOOR_RESOLUTION cells
        const resolutionCycler = new Cycler(window.BACKDOOR_RESOLUTION);
        let resolutionCell = resolutionCycler.nextItem();
        console.log('Attempt', attempts + 1, 'resolution cell:', resolutionCell);
        
        let phrase = resolutionCell;
        const cellSets = [window.CELLS2_down2, window.CELLS_down2, window.CELLS_down2];
        let validPhrase = true;
        
        const phraseUsed = createPhraseCellUsage([resolutionCell]);
        
        for (let i = 0; i < cellSets.length; i++) {
            const cellSet = cellSets[i];
            const cellSetName = i === 0 ? 'CELLS2_down2' : 'CELLS_down2';
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent, 'in', cellSetName);
            
            const compatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
            console.log('Found', compatibleCells.length, 'compatible cells in', cellSetName);
            
            if (compatibleCells.length === 0) {
                console.log('No compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            // Filter out cells that have already been used within this specific cell set
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            console.log('Found', unusedCompatibleCells.length, 'unused compatible cells in', cellSetName);
            
            if (unusedCompatibleCells.length === 0) {
                console.log('No unused compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
        }
        
        if (validPhrase && phrase.length === 17) {
            // Transpose the entire phrase a whole step up (2 semitones)
            const transposedPhrase = phrase.map(note => transposeNote(note, 2, "C"));
            return { phrase: transposedPhrase, length: transposedPhrase.length };
        }
        
        attempts++;
        resolutionCycler.resetPermutation();
    }
    
    throw new Error("Failed to generate a valid backdoor_25 phrase after maximum attempts");
}

// Generate short backdoor 25 phrase - like long but with only 1 cell + resolution
function generateShortBackdoor25Phrase(keyName) {
    console.log('generateShortBackdoor25Phrase called with keyName:', keyName);
    
    console.log('BACKDOOR_RESOLUTION available:', window.BACKDOOR_RESOLUTION ? window.BACKDOOR_RESOLUTION.length : 'undefined', 'cells');
    console.log('CELLS2_down2 available:', window.CELLS2_down2 ? window.CELLS2_down2.length : 'undefined');
    
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        // Create a cycler for the new BACKDOOR_RESOLUTION cells
        const resolutionCycler = new Cycler(window.BACKDOOR_RESOLUTION);
        let resolutionCell = resolutionCycler.nextItem();
        console.log('Attempt', attempts + 1, 'resolution cell:', resolutionCell);
        
        let phrase = resolutionCell;
        const cellSets = [window.CELLS2_down2]; // Use CELLS2_down2 like the long version's 3rd cell
        let validPhrase = true;
        
        const phraseUsed = createPhraseCellUsage([resolutionCell]);
        
        for (let i = 0; i < cellSets.length; i++) {
            const cellSet = cellSets[i];
            const cellSetName = 'CELLS2_down2';
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent, 'in', cellSetName);
            
            const compatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
            console.log('Found', compatibleCells.length, 'compatible cells in', cellSetName);
            
            if (compatibleCells.length === 0) {
                console.log('No compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            // Filter out cells that have already been used within this specific cell set
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            console.log('Found', unusedCompatibleCells.length, 'unused compatible cells in', cellSetName);
            
            if (unusedCompatibleCells.length === 0) {
                console.log('No unused compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
        }
        
        if (validPhrase && phrase.length === 9) {
            // For short backdoor 25, use no transposition (0 semitones)
            return { phrase: phrase, length: phrase.length };
        }
        
        attempts++;
        resolutionCycler.resetPermutation();
    }
    
    throw new Error("Failed to generate a valid short_backdoor_25 phrase after maximum attempts");
}

// Generate tritone-sub 25 major phrase
function generateTritoneSub25MajorPhrase(keyName) {
    console.log('generateTritoneSub25MajorPhrase called with keyName:', keyName);
    
    // Ensure transposed cells are initialized (same fallback as other functions)
    if (!window.CELLS_up6 && typeof initializeTransposedCells === 'function') {
        console.log('CELLS_up6 not available, calling initializeTransposedCells...');
        initializeTransposedCells();
    }
    
    // Check if required cell sets are available
    if (!window.CELLS_up6) {
        console.error('CELLS_up6 not available');
        throw new Error('CELLS_up6 not initialized');
    }
    
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        try {
            // Position 3 (Resolution): Uses MAJOR_RESOLUTION_CELLS - the final resolution cell
            const resolutionCycler = new Cycler(MAJOR_RESOLUTION_CELLS);
            let resolutionCell = resolutionCycler.nextItem();
            console.log('Attempt', attempts + 1, 'resolution cell:', resolutionCell);
            
            let phrase = [...resolutionCell];
            
            // Position 2: Uses window.CELLS_up6
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent, 'in CELLS_up6');
            
            const compatibleCellsUp6 = window.CELLS_up6.filter(cell => 
                getCellLastPitchClass(cell) === firstNoteCurrent
            );
            console.log('Found', compatibleCellsUp6.length, 'compatible cells in CELLS_up6');
            
            if (compatibleCellsUp6.length === 0) {
                console.log('No compatible cells found in CELLS_up6, retrying...');
                attempts++;
                continue;
            }
            
            const cellUp6 = new Cycler(compatibleCellsUp6).nextItem();
            const adjustedCellUp6 = adjustRightCell(cellUp6, phrase);
            phrase = prependCell(cellUp6, adjustedCellUp6);
            
            // Position 1: Uses CELLS2 - standard cells with no filtering
            const firstNoteCurrent2 = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent2, 'in CELLS2');
            
            const compatibleCells2 = CELLS2.filter(cell => 
                getCellLastPitchClass(cell) === firstNoteCurrent2
            );
            console.log('Found', compatibleCells2.length, 'compatible cells in CELLS2');
            
            if (compatibleCells2.length === 0) {
                console.log('No compatible cells found in CELLS2, retrying...');
                attempts++;
                continue;
            }
            
            const cell2 = new Cycler(compatibleCells2).nextItem();
            const adjustedCell2 = adjustRightCell(cell2, phrase);
            phrase = prependCell(cell2, adjustedCell2);
            
            // Position 0 (Leftmost): Uses CELLS_FILTERED_NO_E - cells that don't start with E
            const firstNoteCurrent3 = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent3, 'in CELLS_FILTERED_NO_E');
            
            const compatibleCellsFiltered = window.CELLS_FILTERED_NO_E.filter(cell => 
                getCellLastPitchClass(cell) === firstNoteCurrent3
            );
            console.log('Found', compatibleCellsFiltered.length, 'compatible cells in CELLS_FILTERED_NO_E');
            
            if (compatibleCellsFiltered.length === 0) {
                console.log('No compatible cells found in CELLS_FILTERED_NO_E, retrying...');
                attempts++;
                continue;
            }
            
            const cellFiltered = new Cycler(compatibleCellsFiltered).nextItem();
            const adjustedCellFiltered = adjustRightCell(cellFiltered, phrase);
            phrase = prependCell(cellFiltered, adjustedCellFiltered);
            
            // Validate the final phrase
            if (phrase.length === 17) {
                console.log('Generated tritone-sub 25 major phrase:', phrase);
                return { phrase: phrase, length: phrase.length };
            }
            
            attempts++;
            
        } catch (error) {
            console.error('Error in attempt', attempts + 1, ':', error);
            attempts++;
        }
    }
    
    throw new Error("Failed to generate a valid tritone-sub 25 major phrase after maximum attempts");
}

// Generate tritone-sub 25 minor phrase - following the specified structure
function generateTritoneSub25MinorPhrase(keyName) {
    console.log('generateTritoneSub25MinorPhrase called with keyName:', keyName);
    
    // Ensure transposed cells are initialized (same fallback as other functions)
    if (!window.CELLS_down2 && typeof initializeTransposedCells === 'function') {
        console.log('CELLS_down2 not available, calling initializeTransposedCells...');
        initializeTransposedCells();
    }
    
    // Check if required cell sets are available
    if (!window.CELLS_down2) {
        console.error('CELLS_down2 not available');
        throw new Error('CELLS_down2 not initialized');
    }
    

    
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        try {
            // Position 3 (Resolution): Uses MINOR_C_CELLS - the final resolution cell
            const resolutionCycler = new Cycler(MINOR_C_CELLS);
            let resolutionCell = resolutionCycler.nextItem();
            console.log('Attempt', attempts + 1, 'resolution cell:', resolutionCell);
            
            let phrase = [...resolutionCell];
            
            // Position 2: Uses window.CELLS_down2
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent, 'in CELLS_down2');
            
            const compatibleCellsDown2 = window.CELLS_down2.filter(cell => 
                getCellLastPitchClass(cell) === firstNoteCurrent
            );
            console.log('Found', compatibleCellsDown2.length, 'compatible cells in CELLS_down2');
            
            if (compatibleCellsDown2.length === 0) {
                console.log('No compatible cells found in CELLS_down2, retrying...');
                attempts++;
                continue;
            }
            
            const cellDown2 = new Cycler(compatibleCellsDown2).nextItem();
            const adjustedCellDown2 = adjustRightCell(cellDown2, phrase);
            phrase = prependCell(cellDown2, adjustedCellDown2);
            
            // Position 1: Uses CELLSM5
            const firstNoteCurrent2 = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent2, 'in CELLSM5');
            
            const compatibleCellsM5 = window.CELLSM5.filter(cell => 
                getCellLastPitchClass(cell) === firstNoteCurrent2
            );
            console.log('Found', compatibleCellsM5.length, 'compatible cells in CELLSM5');
            
            if (compatibleCellsM5.length === 0) {
                console.log('No compatible cells found in CELLSM5, retrying...');
                attempts++;
                continue;
            }
            
            const cellM5 = new Cycler(compatibleCellsM5).nextItem();
            const adjustedCellM5 = adjustRightCell(cellM5, phrase);
            phrase = prependCell(cellM5, adjustedCellM5);
            
            // Position 0 (Leftmost): Uses CELLSM5
            const firstNoteCurrent3 = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent3, 'in CELLSM5');
            
            const compatibleCellsM5_2 = window.CELLSM5.filter(cell => 
                getCellLastPitchClass(cell) === firstNoteCurrent3
            );
            console.log('Found', compatibleCellsM5_2.length, 'compatible cells in CELLSM5');
            
            if (compatibleCellsM5_2.length === 0) {
                console.log('No compatible cells found in CELLSM5, retrying...');
                attempts++;
                continue;
            }
            
            const cellM5_2 = new Cycler(compatibleCellsM5_2).nextItem();
            const adjustedCellM5_2 = adjustRightCell(cellM5_2, phrase);
            phrase = prependCell(cellM5_2, adjustedCellM5_2);
            
            // Validate the final phrase
            if (phrase.length === 17) {
                console.log('Generated tritone-sub 25 minor phrase:', phrase);
                return { phrase: phrase, length: phrase.length };
            }
            
            attempts++;
            
        } catch (error) {
            console.error('Error in attempt', attempts + 1, ':', error);
            attempts++;
        }
    }
    
    throw new Error("Failed to generate a valid tritone-sub 25 minor phrase after maximum attempts");
}

// Generate short IV – iv – phrase (2 cells)
function generateShortIVIVPhrase(keyName) {
    console.log('generateShortIVIVPhrase called with keyName:', keyName);
    console.log('BACKDOOR_RESOLUTION available:', window.BACKDOOR_RESOLUTION ? window.BACKDOOR_RESOLUTION.length : 'undefined');
    console.log('MAJOR_CELLS_up5 available:', window.MAJOR_CELLS_up5 ? window.MAJOR_CELLS_up5.length : 'undefined');
    
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        // Create a cycler for the backdoor resolution cells (right cell)
        const resolutionCyclerTransposed = new Cycler(window.BACKDOOR_RESOLUTION);
        let resolutionCell = resolutionCyclerTransposed.nextItem();
        console.log('Attempt', attempts + 1, 'resolution cell:', resolutionCell);
        
        let phrase = resolutionCell;
        
        // Add one cell from MAJOR_CELLS_up5 (left cell)
        const firstNoteCurrent = phraseStartPitchClass(phrase);
        console.log('Looking for cells ending with pitch class:', firstNoteCurrent, 'in MAJOR_CELLS_up5');
        
        const compatibleCells = window.MAJOR_CELLS_up5.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
        console.log('Found', compatibleCells.length, 'compatible cells in MAJOR_CELLS_up5');
        
        if (compatibleCells.length > 0) {
            const leftCell = new Cycler(compatibleCells).nextItem();
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
            
            if (phrase.length === 9) {
                return { phrase: phrase, length: phrase.length };
            }
        }
        
        attempts++;
        resolutionCyclerTransposed.resetPermutation();
    }
    
    throw new Error("Failed to generate a valid short iv_iv phrase after maximum attempts");
}

// Generate IV – iv – phrase - COMPLETE REIMPLEMENTATION
function generateIVIVPhrase(keyName) {
    console.log('generateIVIVPhrase called with keyName:', keyName);
    console.log('BACKDOOR_RESOLUTION available:', window.BACKDOOR_RESOLUTION ? window.BACKDOOR_RESOLUTION.length : 'undefined');
    console.log('CELLS2_down2 available:', window.CELLS2_down2 ? window.CELLS2_down2.length : 'undefined');
    console.log('MAJOR_CELLS_up5 available:', window.MAJOR_CELLS_up5 ? window.MAJOR_CELLS_up5.length : 'undefined');
    
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        // Create a cycler for the backdoor resolution cells
        const resolutionCyclerTransposed = new Cycler(window.BACKDOOR_RESOLUTION);
        let resolutionCell = resolutionCyclerTransposed.nextItem();
        console.log('Attempt', attempts + 1, 'resolution cell:', resolutionCell);
        
        let phrase = resolutionCell;
        const cellSets = [window.CELLS2_down2, window.MAJOR_CELLS_up5, window.MAJOR_CELLS_up5];
        let validPhrase = true;
        
        const phraseUsed = createPhraseCellUsage([resolutionCell]);
        
        for (let i = 0; i < cellSets.length; i++) {
            const cellSet = cellSets[i];
            const cellSetName = i === 0 ? 'CELLS2_down2' : 'MAJOR_CELLS_up5';
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            console.log('Looking for cells ending with pitch class:', firstNoteCurrent, 'in', cellSetName);
            
            const compatibleCells = cellSet.filter(cell => getCellLastPitchClass(cell) === firstNoteCurrent);
            console.log('Found', compatibleCells.length, 'compatible cells in', cellSetName);
            
            if (compatibleCells.length === 0) {
                console.log('No compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            // Filter out cells that have already been used within this specific cell set
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            console.log('Found', unusedCompatibleCells.length, 'unused compatible cells in', cellSetName);
            
            if (unusedCompatibleCells.length === 0) {
                console.log('No unused compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
        }
        
        if (validPhrase && phrase.length === 17) {
            return { phrase: phrase, length: phrase.length };
        }
        
        attempts++;
        resolutionCyclerTransposed.resetPermutation();
    }
    
    throw new Error("Failed to generate a valid iv_iv phrase after maximum attempts");
}

// Generate short IV7 to #iv° phrase - 2 cells
function generateShortIV7ToIvSharpDimPhrase(keyName) {
    console.log('generateShortIV7ToIvSharpDimPhrase called with keyName:', keyName);
    console.log('BASE_DFB available:', window.DFB ? window.DFB.length : 'undefined');
    console.log('CELLS2_up5 available:', window.CELLS2_up5 ? window.CELLS2_up5.length : 'undefined');
    
    // Create a cycler for the DFB cells (right cell) - this ensures fair distribution
    const dfbCycler = new Cycler(window.DFB);
    const maxAttempts = window.DFB.length * 3; // Give each DFB cell multiple chances
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        let rightCell = dfbCycler.nextItem();
        console.log('Attempt', attempts + 1, 'right cell from DFB:', rightCell);
        
        let phrase = rightCell;
        
        // Add one cell from CELLS2_up5 (left cell)
        const firstNoteCurrent = phraseStartPitchClass(phrase);
        console.log('Looking for cells ending with pitch class:', firstNoteCurrent, 'in CELLS2_up5');
        
        const compatibleCells = window.CELLS2_up5.filter(cell => {
            const endNote = getCellLastPitchClass(cell);
            const startsWithBb = cell[0].slice(0, -1) === 'Bb';
            
            // Handle enharmonic equivalents
            const endsWithCorrectNote = endNote === firstNoteCurrent || 
                (firstNoteCurrent === 'D#' && endNote === 'Eb') ||
                (firstNoteCurrent === 'F#' && endNote === 'Gb') ||
                (firstNoteCurrent === 'G#' && endNote === 'Ab') ||
                (firstNoteCurrent === 'A#' && endNote === 'Bb') ||
                (firstNoteCurrent === 'C#' && endNote === 'Db');
                
            return endsWithCorrectNote && !startsWithBb;
        });
        console.log('Found', compatibleCells.length, 'compatible cells in CELLS2_up5 (excluding Bb starting cells)');
        
        if (compatibleCells.length > 0) {
            const leftCell = new Cycler(compatibleCells).nextItem();
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
            
            if (phrase.length === 9) {
                console.log('Successfully generated short IV7 to #iv° phrase:', phrase);
                console.log('Used DFB cell starting with:', rightCell[0].slice(0, -1));
                return { phrase: phrase, length: phrase.length };
            }
        }
        
        attempts++;
    }
    
    throw new Error("Failed to generate a valid short_iv7_to_iv_sharp_dim phrase after maximum attempts");
}

// Generate long IV7 to #iv° phrase - 4 cells (17 notes)
function generateLongIV7ToIvSharpDimPhrase(keyName) {
    console.log('generateLongIV7ToIvSharpDimPhrase called with keyName:', keyName);
    console.log('BASE_DFB available:', window.DFB ? window.DFB.length : 'undefined');
    console.log('BASE_BIIICELLS available:', window.BASE_BIIICELLS ? window.BASE_BIIICELLS.length : 'undefined');
    console.log('CELLS2_up5 available:', window.CELLS2_up5 ? window.CELLS2_up5.length : 'undefined');
    console.log('CELLS_up5 available:', window.CELLS_up5 ? window.CELLS_up5.length : 'undefined');
    
    // Create a cycler for the DFB cells (right cell - position 3) - ensures fair distribution
    const dfbCycler = new Cycler(window.DFB);
    const maxAttempts = window.DFB.length * 3; // Give each DFB cell multiple chances
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        // Start with position 3 (rightmost) from BASE_DFB
        let rightCell = dfbCycler.nextItem();
        console.log('Attempt', attempts + 1, 'position 3 cell from DFB:', rightCell);
        
        let phrase = rightCell;
        
        // Define cell sets for positions 2, 1, 0 (right to left)
        const cellSets = [
            window.BASE_BIIICELLS,  // Position 2
            window.CELLS2_up5,      // Position 1  
            window.CELLS_up5        // Position 0 (leftmost)
        ];
        
        let validPhrase = true;
        
        const phraseUsed = createPhraseCellUsage([phrase]);
        
        for (let i = 0; i < cellSets.length; i++) {
            const cellSet = cellSets[i];
            const cellSetName = i === 0 ? 'BASE_BIIICELLS' : (i === 1 ? 'CELLS2_up5' : 'CELLS_up5');
            const position = 2 - i; // Position 2, 1, 0
            
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            console.log(`Looking for cells ending with pitch class: ${firstNoteCurrent} in ${cellSetName} (position ${position})`);
            
            const compatibleCells = cellSet.filter(cell => {
                const endNote = getCellLastPitchClass(cell);
                
                // Handle enharmonic equivalents
                const endsWithCorrectNote = endNote === firstNoteCurrent || 
                    (firstNoteCurrent === 'D#' && endNote === 'Eb') ||
                    (firstNoteCurrent === 'F#' && endNote === 'Gb') ||
                    (firstNoteCurrent === 'G#' && endNote === 'Ab') ||
                    (firstNoteCurrent === 'A#' && endNote === 'Bb') ||
                    (firstNoteCurrent === 'C#' && endNote === 'Db');
                
                // Filter out Bb starting cells for position 0 (leftmost cell)
                if (position === 0) {
                    const startsWithBb = cell[0].slice(0, -1) === 'Bb';
                    return endsWithCorrectNote && !startsWithBb;
                }
                return endsWithCorrectNote;
            });
            
            console.log(`Found ${compatibleCells.length} compatible cells in ${cellSetName} (position ${position})`);
            
            if (compatibleCells.length === 0) {
                console.log('No compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            // Filter out cells that have already been used within this specific cell set
            let unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            console.log(`Found ${unusedCompatibleCells.length} unused compatible cells in ${cellSetName}`);
            
            // For position 1, filter out forbidden patterns
            if (position === 1) {
                const forbiddenPatterns = [
                    ["A5", "G5", "F#5", "G5", "D#5"],
                    ["C5", "E4", "Eb4", "E4", "B4"]
                ];
                
                unusedCompatibleCells = unusedCompatibleCells.filter(cell => {
                    const cellPitchClasses = cell.map(note => noteToPitch(note)[0]);
                    const matchesForbiddenPattern = forbiddenPatterns.some(forbiddenPattern => {
                        const forbiddenPitchClasses = forbiddenPattern.map(note => noteToPitch(note)[0]);
                        return cellPitchClasses.every((pitchClass, index) => 
                            pitchClass === forbiddenPitchClasses[index]
                        );
                    });
                    return !matchesForbiddenPattern;
                });
                
                console.log(`After filtering forbidden patterns, remaining cells: ${unusedCompatibleCells.length}`);
            }
            
            if (unusedCompatibleCells.length === 0) {
                console.log('No unused compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
            
            console.log(`Added position ${position} cell, phrase length now: ${phrase.length}`);
        }
        
        if (validPhrase && phrase.length === 17) {
            console.log('Successfully generated long IV7 to #iv° phrase:', phrase);
            console.log('Used DFB cell starting with:', rightCell[0].slice(0, -1));
            return { phrase: phrase, length: phrase.length };
        }
        
        attempts++;
    }
    
    throw new Error("Failed to generate a valid long_iv7_to_iv_sharp_dim phrase after maximum attempts");
}

// Generate short #ivø7 to VII7 phrase - 2 cells
function generateShortIvSharpHalfDimToVii7Phrase(keyName) {
    console.log('generateShortIvSharpHalfDimToVii7Phrase called with keyName:', keyName);
    console.log('BASE_DFB available:', window.DFB ? window.DFB.length : 'undefined');
    console.log('CELLS2_up2 available:', window.CELLS2_up2 ? window.CELLS2_up2.length : 'undefined');
    
    // Create a cycler for the DFB cells (right cell) - ensures fair distribution
    const dfbCycler = new Cycler(window.DFB);
    const maxAttempts = window.DFB.length * 3; // Give each DFB cell multiple chances
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        let rightCell = dfbCycler.nextItem();
        console.log('Attempt', attempts + 1, 'right cell from DFB:', rightCell);
        
        let phrase = rightCell;
        
        // Extra cells for the left cell
        const extraCells = [
            ["A3", "G3", "F#3", "E3", "D#3"],
            ["F#3", "A3", "C4", "E4", "D#4"],
            ["F#4", "A3", "C4", "E4", "D#4"],
            ["E4", "G4", "F#4", "E4", "D#4"],
            ["C4", "A3", "F#3", "E3", "D#3"],
            ["F#4", "C4", "E4", "D4", "D#4"]
        ];
        
        // Add one cell from CELLS2_up2 + extra cells (left cell)
        const firstNoteCurrent = phraseStartPitchClass(phrase);
        const allLeftCells = [...(window.CELLS2_up2 || []), ...extraCells];
        console.log('Looking for cells ending with pitch class:', firstNoteCurrent, 'in CELLS2_up2 + extra cells');
        
        const compatibleCells = allLeftCells.filter(cell => {
            const endNote = getCellLastPitchClass(cell);
            const startsWithG = cell[0].slice(0, -1) === 'G';
            
            // Handle enharmonic equivalents
            const endsWithCorrectNote = endNote === firstNoteCurrent || 
                (firstNoteCurrent === 'D#' && endNote === 'Eb') ||
                (firstNoteCurrent === 'F#' && endNote === 'Gb') ||
                (firstNoteCurrent === 'G#' && endNote === 'Ab') ||
                (firstNoteCurrent === 'A#' && endNote === 'Bb') ||
                (firstNoteCurrent === 'C#' && endNote === 'Db');
            
            // Filter out cells that start with G for the leftmost cell
            return endsWithCorrectNote && !startsWithG;
        });
        console.log('Found', compatibleCells.length, 'compatible cells in CELLS2_up2 + extra cells');
        
        if (compatibleCells.length > 0) {
            // Filter out forbidden patterns from the left cell
            const forbiddenPatterns = [
                ["A5", "G5", "F#5", "G5", "D#5"],
                ["C5", "E4", "Eb4", "E4", "B4"]
            ];
            
            const compatibleCellsFiltered = compatibleCells.filter(cell => {
                const cellPitchClasses = cell.map(note => noteToPitch(note)[0]);
                const matchesForbiddenPattern = forbiddenPatterns.some(forbiddenPattern => {
                    const forbiddenPitchClasses = forbiddenPattern.map(note => noteToPitch(note)[0]);
                    return cellPitchClasses.every((pitchClass, index) => 
                        pitchClass === forbiddenPitchClasses[index]
                    );
                });
                return !matchesForbiddenPattern;
            });
            
            if (compatibleCellsFiltered.length === 0) {
                attempts++;
                continue; // Try again with a new right cell
            }
            
            const leftCell = new Cycler(compatibleCellsFiltered).nextItem();
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
            
            if (phrase.length === 9) {
                console.log('Successfully generated short #ivø7 to VII7 phrase:', phrase);
                console.log('Used DFB cell starting with:', rightCell[0].slice(0, -1));
                return { phrase: phrase, length: phrase.length };
            }
        }
        
        attempts++;
    }
    
    throw new Error("Failed to generate a valid short_iv_sharp_half_dim_to_vii7 phrase after maximum attempts");
}

// Generate long #ivø7 to VII7 phrase - 4 cells (17 notes)
function generateLongIvSharpHalfDimToVii7Phrase(keyName) {
    console.log('generateLongIvSharpHalfDimToVii7Phrase called with keyName:', keyName);
    console.log('BASE_DFB available:', window.DFB ? window.DFB.length : 'undefined');
    console.log('BASE_BIIICELLS available:', window.BASE_BIIICELLS ? window.BASE_BIIICELLS.length : 'undefined');
    console.log('CELLS2_up2 available:', window.CELLS2_up2 ? window.CELLS2_up2.length : 'undefined');
    console.log('CELLS_up2 available:', window.CELLS_up2 ? window.CELLS_up2.length : 'undefined');
    
    // Create a cycler for the DFB cells (right cell - position 3) - ensures fair distribution
    const dfbCycler = new Cycler(window.DFB);
    const maxAttempts = window.DFB.length * 3; // Give each DFB cell multiple chances
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        // Start with position 3 (rightmost) from BASE_DFB
        let rightCell = dfbCycler.nextItem();
        console.log('Attempt', attempts + 1, 'position 3 cell from DFB:', rightCell);
        
        let phrase = rightCell;
        
        // Extra cells for position 1
        const extraCells = [
            ["A3", "G3", "F#3", "E3", "D#3"],
            ["F#3", "A3", "C4", "E4", "D#4"],
            ["F#4", "A3", "C4", "E4", "D#4"],
            ["E4", "G4", "F#4", "E4", "D#4"],
            ["C4", "A3", "F#3", "E3", "D#3"],
            ["F#4", "C4", "E4", "D4", "D#4"]
        ];
        
        // Define cell sets for positions 2, 1, 0 (right to left)
        const cellSets = [
            window.BASE_BIIICELLS,  // Position 2
            [...(window.CELLS2_up2 || []), ...extraCells],  // Position 1 (includes extra cells)
            window.CELLS_up2        // Position 0 (leftmost)
        ];
        
        let validPhrase = true;
        const phraseUsed = createPhraseCellUsage([phrase]);
        
        for (let i = 0; i < cellSets.length; i++) {
            const cellSet = cellSets[i];
            const cellSetName = i === 0 ? 'BASE_BIIICELLS' : (i === 1 ? 'CELLS2_up2' : 'CELLS_up2');
            const position = 2 - i; // Position 2, 1, 0
            
            const firstNoteCurrent = phraseStartPitchClass(phrase);
            console.log(`Looking for cells ending with pitch class: ${firstNoteCurrent} in ${cellSetName} (position ${position})`);
            
            const compatibleCells = cellSet.filter(cell => {
                const endNote = getCellLastPitchClass(cell);
                
                // Handle enharmonic equivalents
                const endsWithCorrectNote = endNote === firstNoteCurrent || 
                    (firstNoteCurrent === 'D#' && endNote === 'Eb') ||
                    (firstNoteCurrent === 'F#' && endNote === 'Gb') ||
                    (firstNoteCurrent === 'G#' && endNote === 'Ab') ||
                    (firstNoteCurrent === 'A#' && endNote === 'Bb') ||
                    (firstNoteCurrent === 'C#' && endNote === 'Db');
                
                // Filter out G starting cells for position 0 (leftmost cell)
                if (position === 0) {
                    const startsWithG = cell[0].slice(0, -1) === 'G';
                    return endsWithCorrectNote && !startsWithG;
                }
                return endsWithCorrectNote;
            });
            
            console.log(`Found ${compatibleCells.length} compatible cells in ${cellSetName} (position ${position})`);
            
            if (compatibleCells.length === 0) {
                console.log('No compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            // Filter out cells that have already been used within this specific cell set
            const unusedCompatibleCells = phraseUsed.filterUnused(compatibleCells);
            console.log(`Found ${unusedCompatibleCells.length} unused compatible cells in ${cellSetName}`);
            
            if (unusedCompatibleCells.length === 0) {
                console.log('No unused compatible cells found, breaking');
                validPhrase = false;
                break;
            }
            
            const leftCell = new Cycler(unusedCompatibleCells).nextItem();
            phraseUsed.add(leftCell);
            const adjustedNewCell = adjustRightCell(leftCell, phrase);
            phrase = prependCell(leftCell, adjustedNewCell);
            console.log(`Added ${cellSetName} cell at position ${position}, phrase length now: ${phrase.length}`);
        }
        
        if (validPhrase && phrase.length === 17) {
            console.log('Successfully generated long #ivø7 to VII7 phrase:', phrase);
            console.log('Used DFB cell starting with:', rightCell[0].slice(0, -1));
            return { phrase: phrase, length: phrase.length };
        }
        
        attempts++;
    }
    
    throw new Error("Failed to generate a valid long_iv_sharp_half_dim_to_vii7 phrase after maximum attempts");
}

// --- IV7 – I7 family helpers ---
function pitchClassFromNote(note) {
    if (!note || note === "x" || note === "X") return undefined;
    const [pc] = noteToPitch(note);
    return pc;
}

/** Last note of cell must match phrase start — by pitch class only (E = Eb, F = F# spelling, etc.). */
function cellsCompatibleWithPhraseStart(cellSet, phrase) {
    const targetPc = pitchClassFromNote(phraseStartNote(phrase));
    if (targetPc === undefined) return [];
    return cellSet.filter(
        (cell) => pitchClassFromNote(getCellLastNote(cell)) === targetPc
    );
}

/** Prepend left cell onto phrase; preserve 16th / triplet rhythm when any cell is rich. */
function prependAdjustedCell(leftCell, phrase) {
    if (
        phraseHasEventRhythm(phrase) ||
        isRichCell(leftCell) ||
        isPhraseOrCellRich(phrase)
    ) {
        let tail = phrase;
        if (!phraseHasEventRhythm(phrase)) {
            tail = isPhraseOrCellRich(phrase)
                ? cellToEvents(phrase)
                : ensurePhraseEvents(phrase);
        }
        const adjusted = adjustEventsToConnect(leftCell, tail);
        return prependCellAsEvents(leftCell, adjusted);
    }
    return prependCell(leftCell, adjustRightCell(leftCell, phrase));
}

function generateShortFromRightLeftPools(rightPool, leftPool, errorLabel) {
    if (!rightPool?.length || !leftPool?.length) {
        throw new Error(`Missing cell pools for ${errorLabel}`);
    }
    const rightCycler = new Cycler(rightPool);
    const maxAttempts = Math.max(100, rightPool.length * 5);
    for (let attempts = 0; attempts < maxAttempts; attempts++) {
        const rightCell = rightCycler.nextItem();
        const phraseUsed = createPhraseCellUsage([rightCell]);
        let compatible = cellsCompatibleWithPhraseStart(leftPool, rightCell);
        compatible = phraseUsed.filterUnused(compatible);
        if (!compatible.length) continue;
        const leftCell = new Cycler(compatible).nextItem();
        phraseUsed.add(leftCell);
        const phrase = prependAdjustedCell(leftCell, rightCell);
        if (phrase.length >= 9) {
            return { phrase, length: phrase.length };
        }
    }
    throw new Error(`Failed to generate a valid ${errorLabel} short phrase`);
}

function generateLongFromRightAndLeftSets(rightPool, leftSets, errorLabel, targetLengths = [17], maxAttemptsOverride) {
    if (!rightPool?.length || !leftSets?.length) {
        throw new Error(`Missing cell pools for ${errorLabel}`);
    }
    const targets = Array.isArray(targetLengths) ? targetLengths : [targetLengths];
    const rightCycler = new Cycler(rightPool);
    const maxAttempts = maxAttemptsOverride ?? Math.max(100, rightPool.length * 5);
    for (let attempts = 0; attempts < maxAttempts; attempts++) {
        const rightCell = rightCycler.nextItem();
        let phrase = rightCell;
        const phraseUsed = createPhraseCellUsage([rightCell]);
        let validPhrase = true;
        for (const cellSet of leftSets) {
            let compatible = cellsCompatibleWithPhraseStart(cellSet, phrase);
            compatible = phraseUsed.filterUnused(compatible);
            if (!compatible.length) {
                validPhrase = false;
                break;
            }
            const leftCell = compatible[Math.floor(Math.random() * compatible.length)];
            phraseUsed.add(leftCell);
            phrase = prependAdjustedCell(leftCell, phrase);
        }
        const minLen = Math.min(...targets);
        if (validPhrase && phrase.length >= minLen) {
            return { phrase, length: phrase.length };
        }
    }
    throw new Error(`Failed to generate a valid ${errorLabel} long phrase`);
}

function requireIv7Pools() {
    if (!window.CELLS_up5 || !window.HSUP_IV7_CELLS) {
        throw new Error('IV7-I7 cell sets not initialized (run initializeTransposedCells)');
    }
}

function generateIv7IvSharpI7ShortPhrase() {
    requireIv7Pools();
    const leftPool = window.CELLS_up5_IV7_IV_SHARP_SHORT_LEFT;
    if (!leftPool?.length) {
        throw new Error('CELLS_up5_IV7_IV_SHARP_SHORT_LEFT not initialized or empty');
    }
    return generateShortFromRightLeftPools(
        window.HSUP_IV7_CELLS_FILTERED,
        leftPool,
        'iv7_iv_sharp_i7'
    );
}

function generateIv7IvSharpI7LongPhrase() {
    requireIv7Pools();
    // Left ×2: CELLS_up5 | 2nd from right: CELLS_up5_AND_IV7_CELLS2_NO_BB_NO_G_STARTING | Right: HSUP_IV7_CELLS_FILTERED
    const up5 = window.CELLS_up5;
    const secondFromRight = window.CELLS_up5_AND_IV7_CELLS2_NO_BB_NO_G_STARTING;
    if (!secondFromRight?.length) {
        throw new Error('CELLS_up5_AND_IV7_CELLS2_NO_BB_NO_G_STARTING not initialized or empty');
    }
    return generateLongFromRightAndLeftSets(
        window.HSUP_IV7_CELLS_FILTERED,
        [secondFromRight, up5, up5],
        'iv7_iv_sharp_i7',
        [17],
        Math.max(2000, window.HSUP_IV7_CELLS_FILTERED.length * 80)
    );
}

function generateLongI7SharpI7HashPhrase() {
    requireIv7Pools();
    const middlePool =
        window.I7_SHARP_HASH_MIDDLE_POOL ||
        window.HSUP_II7_MIDDLE_POOL_down5 ||
        window.HSUP_RES_CELLS_down5;
    if (
        !window.CELLS_up1 ||
        !window.CELLS_AND_STARTING_ON_7TH ||
        !middlePool ||
        !window.STARTING_ON_7TH_up1
    ) {
        throw new Error('I7-#I7 hash cell sets not initialized');
    }
    return generateLongFromRightAndLeftSets(
        window.CELLS_up1,
        [
            window.STARTING_ON_7TH_up1,
            middlePool,
            window.CELLS_AND_STARTING_ON_7TH
        ],
        'long_i7_sharp_i7_hash',
        [17],
        Math.max(2000, window.CELLS_up1.length * 80)
    );
}

function generateI7SharpI7Ii7LongPhrase() {
    requireIv7Pools();
    const middlePool = window.HSUP_II7_MIDDLE_POOL_down5 || window.HSUP_RES_CELLS_down5;
    return generateLongFromRightAndLeftSets(
        window.HSUP_RES_CELLS_down4,
        [
            window.STARTING_ON_7TH_up1,
            middlePool,
            window.CELLS_AND_STARTING_ON_7TH
        ],
        'i7_sharp_i7_ii7',
        [17],
        Math.max(2000, window.HSUP_RES_CELLS_down4.length * 80)
    );
}

function generateBiiiToIiPhrase() {
    const minorBDown5 = window.MINOR_B_CELLS_down5;
    const minorCDown5 = window.MINOR_C_CELLS_down5_NO_FSHARP_LAST;
    const baseDown5 = window.CELLSM5;
    if (!minorBDown5?.length || !minorCDown5?.length || !baseDown5?.length) {
        throw new Error('biii°–ii cell sets not initialized');
    }
    const maxAttempts = Math.max(2000, baseDown5.length * 80);
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const startCell = baseDown5[Math.floor(Math.random() * baseDown5.length)];
        let phrase = startCell;
        const phraseUsed = createPhraseCellUsage([startCell]);
        let valid = true;

        for (const pool of [baseDown5, minorCDown5]) {
            let compatible = cellsCompatibleWithPhraseStart(pool, phrase);
            compatible = phraseUsed.filterUnused(compatible);
            if (!compatible.length) {
                valid = false;
                break;
            }
            const leftCell = compatible[Math.floor(Math.random() * compatible.length)];
            phraseUsed.add(leftCell);
            phrase = prependAdjustedCell(leftCell, phrase);
        }

        if (!valid) continue;

        const hasE135 =
            typeof window.cellHasEOnFirstThirdOrFifthNote === "function"
                ? window.cellHasEOnFirstThirdOrFifthNote
                : () => false;
        let minorBCompatible = cellsCompatibleWithPhraseStart(minorBDown5, phrase).filter(
            (cell) => !hasE135(cell)
        );
        minorBCompatible = phraseUsed.filterUnused(minorBCompatible);
        if (!minorBCompatible.length) continue;

        const leftCell = minorBCompatible[Math.floor(Math.random() * minorBCompatible.length)];
        phraseUsed.add(leftCell);
        phrase = prependAdjustedCell(leftCell, phrase);

        const len = phrase.length;
        if (len >= 17) {
            return { phrase, length: len };
        }
    }
    throw new Error('Failed to generate a valid biii_to_ii phrase');
}

function majorCellsForRightWithoutEbEnding() {
    return window.getMajorCellsForRightPositions().filter(cell => {
        const end = getCellLastPitchClass(cell);
        return end !== 'Eb' && end !== 'D#';
    });
}

function generateIi7V7FourCellPhrase(rightPool, leftSets, label) {
    if (!rightPool?.length) {
        throw new Error(`Missing right cell pool for ${label}`);
    }
    for (const pool of leftSets) {
        if (!pool?.length) {
            throw new Error(`Missing left cell pool for ${label}`);
        }
    }
    const maxAttempts = Math.max(2000, rightPool.length * 80);
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const rightCell = rightPool[Math.floor(Math.random() * rightPool.length)];
        let phrase = rightCell;
        const phraseUsed = createPhraseCellUsage([rightCell]);
        let valid = true;
        for (const pool of leftSets) {
            let compatible = cellsCompatibleWithPhraseStart(pool, phrase);
            compatible = phraseUsed.filterUnused(compatible);
            if (!compatible.length) {
                valid = false;
                break;
            }
            const leftCell = compatible[Math.floor(Math.random() * compatible.length)];
            phraseUsed.add(leftCell);
            phrase = prependAdjustedCell(leftCell, phrase);
        }
        const len = phrase.length;
        if (valid && len >= 17) {
            return { phrase, length: len };
        }
    }
    throw new Error(`Failed to generate a valid ${label} phrase`);
}

function generateIi7V7I7Phrase() {
    return generateIi7V7FourCellPhrase(
        window.II7_CELLS_up5,
        [window.CELLSM5, window.II7_CELLS, window.CELLS_up2],
        'ii7_v7_i7'
    );
}

function generateIi7Bii7I7Phrase() {
    return generateIi7V7FourCellPhrase(
        window.II7_CELLS_down1,
        [window.STARTING_ON_7TH_up1, window.II7_CELLS, window.CELLS_up2],
        'ii7_bii7_i7'
    );
}

function generateIi7Bii7Ii7Phrase() {
    return generateIi7V7FourCellPhrase(
        window.HSUP_RES_CELLS_down4,
        [window.STARTING_ON_7TH_up1, window.II7_CELLS, window.CELLS_up2],
        'ii7_bii7_ii7'
    );
}

function generateIi7BviiIIPhrase() {
    const majorRight = majorCellsForRightWithoutEbEnding();
    return generateIi7V7FourCellPhrase(
        majorRight,
        [
            window.getMajorCellsForLeftPositions(),
            window.II7_CELLS_down4,
            window.CELLS_down2
        ],
        'ii7_bvii_i_i'
    );
}

function generateI7SharpI7I7LongPhrase() {
    requireIv7Pools();
    if (!window.II7_CELLS_down1) {
        throw new Error('II7_CELLS_down1 not initialized');
    }
    const middlePool = window.HSUP_II7_MIDDLE_POOL_down5 || window.HSUP_RES_CELLS_down5;
    return generateLongFromRightAndLeftSets(
        window.II7_CELLS_down1,
        [
            window.STARTING_ON_7TH_up1,
            middlePool,
            window.CELLS_AND_STARTING_ON_7TH
        ],
        'i7_sharp_i7_i7',
        [17],
        Math.max(2000, window.II7_CELLS_down1.length * 80)
    );
}

// Test function to verify long cells are available
function testLongCells() {
    console.log('=== Testing Long Cells ===');
    console.log('BASE_LONG_BIIICELLS available:', window.BASE_LONG_BIIICELLS ? 'YES' : 'NO');
    if (window.BASE_LONG_BIIICELLS) {
        console.log('Number of long cells:', window.BASE_LONG_BIIICELLS.length);
        console.log('Sample long cell:', window.BASE_LONG_BIIICELLS[0]);
        console.log('All long cells:', window.BASE_LONG_BIIICELLS);
    }
    
    console.log('PRE_BIIICELLS available:', window.PRE_BIIICELLS ? 'YES' : 'NO');
    if (window.PRE_BIIICELLS) {
        console.log('Number of PRE_BIIICELLS:', window.PRE_BIIICELLS.length);
    }
    
    console.log('BASE_BIIICELLS available:', window.BASE_BIIICELLS ? 'YES' : 'NO');
    if (window.BASE_BIIICELLS) {
        console.log('Number of BASE_BIIICELLS:', window.BASE_BIIICELLS.length);
    }
}

// Generate II7 to bII phrase (4+4+4+4+1 = 17 notes)
function generateD7ToDbPhrase(keyName) {
    console.log('generateD7ToDbPhrase called with keyName:', keyName);
    
    // Check if required cell sets are available
    if (!window.CELLS_up2 || !window.MAJOR_CELLS_down4) {
        throw new Error(`Required cell sets not available: CELLS_up2=${!!window.CELLS_up2}, MAJOR_CELLS_down4=${!!window.MAJOR_CELLS_down4}`);
    }
    
    const maxAttempts = 100;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
        try {
            console.log(`Attempt ${attempts + 1}: Starting phrase generation...`);
            
            // Apply filters to the ALREADY TRANSPOSED cells (not base cells)
            
            // Position 3 filter: only cells ending with C or G (in the transposed key)
            const filteredMAJOR_CELLS_down4 = window.MAJOR_CELLS_down4.filter(cell => {
                const lastNote = getCellLastPitchClass(cell); // Remove octave
                return lastNote === 'C' || lastNote === 'G';
            });
            
            // Position 0 filter: exclude cells starting with G AND ensure they end with C or G (in the transposed key)
            const filteredCELLS_up2 = window.CELLS_up2.filter(cell => {
                const firstNote = cell[0].slice(0, -1); // Remove octave
                const lastNote = getCellLastPitchClass(cell); // Remove octave
                return firstNote !== 'G' && (lastNote === 'C' || lastNote === 'G');
            });
            
            console.log(`Filtered MAJOR_CELLS_down4 for Position 3: ${filteredMAJOR_CELLS_down4.length} cells (ending with C or G)`);
            console.log(`Filtered CELLS_up2 for Position 0: ${filteredCELLS_up2.length} cells (not starting with G)`);
            
            if (filteredMAJOR_CELLS_down4.length === 0) {
                throw new Error('No MAJOR_CELLS_down4 cells found ending with C or G');
            }
            
            if (filteredCELLS_up2.length === 0) {
                throw new Error('No CELLS_up2 cells found not starting with G');
            }
            
            // Position 3 (Resolution): Start with filtered MAJOR_CELLS_down4 cell (5 notes)
            const initialPos3Cell = filteredMAJOR_CELLS_down4[Math.floor(Math.random() * filteredMAJOR_CELLS_down4.length)];
            let phrase = [...initialPos3Cell]; // Start with full 5-note cell
            console.log('Starting with position 3 (resolution):', initialPos3Cell, 'starts with:', initialPos3Cell[0], 'ends with:', initialPos3Cell[initialPos3Cell.length - 1]);
            
            // Define cell sets for each position (right to left)
            const cellSets = [window.MAJOR_CELLS_down4, window.CELLS_up2, filteredCELLS_up2];
            const positionNames = ['Position 2', 'Position 1', 'Position 0'];
            
            // Build phrase backwards (right to left) exactly like generateLong25MajorPhrase
            for (let i = 0; i < cellSets.length; i++) {
                const cellSet = cellSets[i];
                const positionName = positionNames[i];
                const firstNoteCurrent = phraseStartPitchClass(phrase); // Remove octave
                
                console.log(`Looking for ${positionName} cells ending with pitch class:`, firstNoteCurrent);
                
                const compatibleCells = cellSet.filter(cell => 
                    getCellLastPitchClass(cell) === firstNoteCurrent
                );
                
                if (compatibleCells.length === 0) {
                    throw new Error(`No compatible cells found for ${positionName} ending with ${firstNoteCurrent}`);
                }
                
                const leftCell = compatibleCells[Math.floor(Math.random() * compatibleCells.length)];
                console.log(`${positionName}:`, leftCell, 'ends with:', leftCell[leftCell.length - 1], 'connects to phrase starting with:', firstNoteCurrent);
                
                const adjustedNewCell = adjustRightCell(leftCell, phrase);
                phrase = prependCell(leftCell, adjustedNewCell);
                console.log(`Added ${positionName}:`, leftCell.slice(0, -1), 'phrase now:', phrase);
            }
            
            console.log(`Phrase constructed: ${phrase.length} notes total`);
            console.log(`Final phrase ends with: ${phrase[phrase.length - 1]} (pitch class: ${phrase[phrase.length - 1].slice(0, -1)})`);
            
            if (phrase.length === 17) {
                // Validate phrase for problematic sequence
                if (!validatePhraseForProblematicSequence(phrase)) {
                    continue; // Skip this attempt and try again
                }
                
                console.log('Successfully generated II7 to bII phrase:', phrase);
                return { phrase: phrase, length: phrase.length };
            } else {
                console.log(`Phrase length ${phrase.length} is not 17, retrying...`);
            }
            
        } catch (error) {
            console.log(`Attempt ${attempts + 1} failed:`, error.message);
        }
        
        attempts++;
    }
    
    throw new Error("Failed to generate a valid II7 to bII phrase after maximum attempts");
}

// Global function to check if a phrase contains any problematic sequences or their transpositions
function validatePhraseForProblematicSequence(phrase) {
    // Define all problematic sequences to be filtered out
    const problematicSequences = [
        ["D4","Bb4","A4","G4","C5","D5","E5","G5","Bb5"],
        ["D4", "F4", "E4", "G3", "Bb3", "C3", "Db3", "A3", "G3"],
        ["G4","Bb4","A4","G4","C5","D5","E5","G5","Bb5"],
    ];
    
    // Function to check if problematic sequence is a subset of the phrase
    const containsProblematicSequence = (phrase, problematicSeq) => {
        for (let i = 0; i <= phrase.length - problematicSeq.length; i++) {
            const subsequence = phrase.slice(i, i + problematicSeq.length);
            if (subsequence.every((note, index) => note === problematicSeq[index])) {
                return true;
            }
        }
        return false;
    };
    
    // Function to transpose a sequence by a given number of semitones
    const transposeSequence = (sequence, semitones) => {
        return sequence.map(note => {
            const [pitchClass, octave] = noteToPitch(note);
            const newPitchClass = (pitchClass + semitones + 12) % 12;
            const pitchName = PITCH_CLASSES_SHARP[newPitchClass];
            return `${pitchName}${octave}`;
        });
    };
    
    // Check each problematic sequence and all its transpositions
    for (let seqIndex = 0; seqIndex < problematicSequences.length; seqIndex++) {
        const baseProblematicSequence = problematicSequences[seqIndex];
        
        // Check for the base problematic sequence
        if (containsProblematicSequence(phrase, baseProblematicSequence)) {
            console.log(`Generated phrase contains base problematic sequence ${seqIndex + 1}, retrying...`);
            console.log('Base problematic sequence found:', baseProblematicSequence);
            console.log('Current phrase:', phrase);
            return false; // Phrase is invalid
        }
        
        // Check for all transpositions of the problematic sequence (1 to 11 semitones)
        for (let semitones = 1; semitones < 12; semitones++) {
            const transposedSequence = transposeSequence(baseProblematicSequence, semitones);
            if (containsProblematicSequence(phrase, transposedSequence)) {
                console.log(`Generated phrase contains transposed problematic sequence ${seqIndex + 1} (${semitones} semitones), retrying...`);
                console.log('Transposed problematic sequence found:', transposedSequence);
                console.log('Current phrase:', phrase);
                return false; // Phrase is invalid
            }
        }
    }
    
    return true; // Phrase is valid
}

// Make test function available globally
if (typeof window !== 'undefined') {
    window.testLongCells = testLongCells;
    window.generatePhrase = generatePhrase;
    window.generateD7ToDbPhrase = generateD7ToDbPhrase;
    window.validatePhraseForProblematicSequence = validatePhraseForProblematicSequence;
}

// Export the generatePhrase function
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { generatePhrase };
} 