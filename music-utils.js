// music-utils.js - Music utility functions

//test

// Note to pitch conversion
function noteToPitch(note) {
    const pitchClasses = {
        "C": 0, "Db": 1, "C#": 1, "D": 2, "Eb": 3, "D#": 3, "E": 4,
        "F": 5, "Gb": 6, "F#": 6, "G": 7, "Ab": 8, "G#": 8, "A": 9,
        "Bb": 10, "A#": 10, "B": 11
    };
    
    // Validate the note input
    if (!note || typeof note !== 'string') {
        console.error('Invalid note input:', note);
        return [undefined, undefined];
    }
    
    const name = note.slice(0, -1);
    const octaveStr = note.slice(-1);
    const octave = parseInt(octaveStr);
    
    // Validate the note name and octave
    if (!(name in pitchClasses)) {
        console.error('Invalid note name:', name, 'in note:', note);
        return [undefined, undefined];
    }
    
    if (isNaN(octave)) {
        console.error('Invalid octave:', octaveStr, 'in note:', note);
        return [undefined, undefined];
    }
    
    return [pitchClasses[name], octave];
}

const EMPTY_CELL_MARKER = "x";

function isEmptyCellMarker(token) {
    return token === "x" || token === "X";
}

/**
 * Rhythm cell formats:
 * - Legacy: ["D4","F4","E4","G4","F4","x"]
 * - Rich: { slots: [ "D4", { t: "3", n: ["E4","F4","G4"] }, ["F4","E4"], "D4", "x" ] }
 */
function normalizeCell(cell) {
    if (Array.isArray(cell)) {
        return { slots: cell.slice(), legacyArray: true };
    }
    if (cell && Array.isArray(cell.slots)) {
        return { slots: cell.slots.slice(), legacyArray: false };
    }
    throw new Error("Invalid cell: expected array or { slots: [...] }");
}

function slotPrimaryPitch(slot) {
    if (typeof slot === "string") {
        return isEmptyCellMarker(slot) ? null : slot;
    }
    if (slot && typeof slot === "object" && slot.t === "3" && Array.isArray(slot.n) && slot.n.length) {
        return slot.n[0];
    }
    if (Array.isArray(slot) && slot.length) {
        for (const s of slot) {
            if (!isEmptyCellMarker(s)) return s;
        }
    }
    return null;
}

function slotLastPitch(slot) {
    if (typeof slot === "string") {
        return isEmptyCellMarker(slot) ? null : slot;
    }
    if (slot && typeof slot === "object" && slot.t === "3" && Array.isArray(slot.n) && slot.n.length) {
        return slot.n[slot.n.length - 1];
    }
    if (Array.isArray(slot) && slot.length) {
        for (let i = slot.length - 1; i >= 0; i--) {
            if (!isEmptyCellMarker(slot[i])) return slot[i];
        }
    }
    return null;
}

function mapSlotPitch(slot, mapFn) {
    if (typeof slot === "string") {
        if (isEmptyCellMarker(slot)) return slot;
        return mapFn(slot);
    }
    if (slot && typeof slot === "object" && slot.t === "3" && Array.isArray(slot.n)) {
        return { t: "3", n: slot.n.map((n) => (isEmptyCellMarker(n) ? n : mapFn(n))) };
    }
    if (Array.isArray(slot)) {
        return slot.map((n) => (isEmptyCellMarker(n) ? n : mapFn(n)));
    }
    return slot;
}

function mapCellPitches(cell, mapFn) {
    const { slots, legacyArray } = normalizeCell(cell);
    const newSlots = slots.map((s) => mapSlotPitch(s, mapFn));
    if (legacyArray) return newSlots;
    return { slots: newSlots };
}

function transposeCell(cell, semitones, key = "C") {
    return mapCellPitches(cell, (note) => transposeNote(note, semitones, key));
}

function cellSoundingNotesFlat(cell) {
    const { slots } = normalizeCell(cell);
    const out = [];
    for (const slot of slots) {
        if (typeof slot === "string") {
            if (!isEmptyCellMarker(slot)) out.push(slot);
            continue;
        }
        if (slot && slot.t === "3" && Array.isArray(slot.n)) {
            slot.n.forEach((p) => {
                if (!isEmptyCellMarker(p)) out.push(p);
            });
            continue;
        }
        if (Array.isArray(slot)) {
            slot.forEach((p) => {
                if (!isEmptyCellMarker(p)) out.push(p);
            });
        }
    }
    return out;
}

/** Expand one cell into monophonic events: { p, d } with d in eighth | 16th | triplet8 | tie */
function altSlotEighthSpan(slot) {
    if (typeof slot === "string") return 1;
    if (slot?.t === "3" && slot.n?.length) return 2;
    if (Array.isArray(slot)) return 1;
    return 0;
}

/** Rich ALT cells: 7–9 entries whose slots sum to 9 eighths (triplet slot = 2 eighths). */
function slotsLookLikeAltResolution(slots) {
    if (!slots?.length || slots.length > 9) return false;
    const span = slots.reduce((sum, slot) => sum + altSlotEighthSpan(slot), 0);
    if (span !== 9) return false;
    if (slots.length === 9) return true;
    let restMarkers = 0;
    let sounded = 0;
    for (const slot of slots) {
        if (typeof slot === "string") {
            if (isEmptyCellMarker(slot)) restMarkers++;
            else sounded++;
        } else if (Array.isArray(slot) && slot.length) {
            sounded++;
        } else if (slot?.t === "3" && slot.n?.length) {
            sounded++;
        }
    }
    return restMarkers > 0 && sounded > 0;
}

/** Nine rhythmic slots (legacy array or `{ slots: [...] }`). */
function getAltResolutionSlots(cell) {
    if (cell?.slots && cell.slots.length === 9) return cell.slots;
    if (Array.isArray(cell) && cell.length === 9) return cell;
    try {
        const { slots } = normalizeCell(cell);
        if (slots.length === 9) return slots;
        if (slotsLookLikeAltResolution(slots)) return slots;
    } catch (_) {
        /* ignore */
    }
    return null;
}

function isAltResolutionNineEighthCell(cell) {
    return getAltResolutionSlots(cell) != null;
}

/** Non-rest slots in a 9-slot ALT cell (4 = classic, 6 = extended). */
function altCellPitchedSlotCount(cell) {
    const slots = getAltResolutionSlots(cell);
    if (!slots) return 0;
    let count = 0;
    for (const slot of slots) {
        if (typeof slot === "string") {
            if (!isEmptyCellMarker(slot)) count++;
        } else if (Array.isArray(slot) && slot.length) {
            count++;
        } else if (slot?.t === "3" && slot.n?.length) {
            count++;
        }
    }
    return count;
}

function altSlotToEvents(slot) {
    if (typeof slot === "string") {
        if (isEmptyCellMarker(slot)) return [{ rest: true, d: "eighth" }];
        return [{ p: slot, d: "eighth" }];
    }
    if (slot?.t === "3" && Array.isArray(slot.n)) {
        return slot.n
            .filter((n) => !isEmptyCellMarker(n))
            .map((p) => ({ p, d: "triplet8" }));
    }
    if (Array.isArray(slot)) {
        return slot
            .filter((n) => !isEmptyCellMarker(n))
            .map((p) => ({ p, d: "16th" }));
    }
    return [];
}

/** Last pitch of the 4th sounding slot (by rhythm slot, not event count). */
function altFourthSoundedSlotLastPitch(cell) {
    const slots = getAltResolutionSlots(cell);
    if (!slots) return null;
    let sounded = 0;
    let last = null;
    for (const slot of slots) {
        if (typeof slot === "string") {
            if (isEmptyCellMarker(slot)) break;
            sounded++;
            last = slot;
            if (sounded === 4) return last;
            continue;
        }
        if (Array.isArray(slot) && slot.length) {
            sounded++;
            last = slotLastPitch(slot) || slot[slot.length - 1];
            if (sounded === 4) return last;
            continue;
        }
        if (slot?.t === "3" && slot.n?.length) {
            sounded++;
            last = slotLastPitch(slot);
            if (sounded === 4) return last;
        }
    }
    return last;
}

/** Slot 5 (index 4): duplicate 4th slot’s pitch with tie instead of first rest. */
function applyAltResolutionFifthEighthTie(events, cell) {
    let fourthPitch =
        cell != null ? altFourthSoundedSlotLastPitch(cell) : null;
    if (fourthPitch == null) {
        let pitched = 0;
        for (let i = 0; i < events.length; i++) {
            const ev = events[i];
            if (ev.rest) {
                if (fourthPitch != null) {
                    events[i] = { p: fourthPitch, d: "eighth" };
                    return;
                }
                continue;
            }
            pitched++;
            if (pitched === 4) fourthPitch = ev.p;
        }
        return;
    }
    for (let i = 0; i < events.length; i++) {
        if (events[i].rest) {
            events[i] = { p: fourthPitch, d: "eighth" };
            return;
        }
    }
}

function applyAltResolutionTerminalTie(events) {
    for (let i = events.length - 1; i >= 0; i--) {
        if (events[i].p) {
            events[i].d = "tie";
            break;
        }
    }
}

function cellToEvents(cell) {
    const altSlots = getAltResolutionSlots(cell);
    if (altSlots) {
        const events = [];
        for (const slot of altSlots) {
            events.push(...altSlotToEvents(slot));
        }
        if (altCellPitchedSlotCount(cell) === 4) {
            applyAltResolutionFifthEighthTie(events, cell);
        }
        applyAltResolutionTerminalTie(events);
        return events;
    }
    const { slots } = normalizeCell(cell);
    const events = [];
    for (const slot of slots) {
        if (typeof slot === "string") {
            if (isEmptyCellMarker(slot)) continue;
            events.push({ p: slot, d: "eighth" });
            continue;
        }
        if (slot && slot.t === "3" && Array.isArray(slot.n)) {
            slot.n.forEach((p) => {
                if (!isEmptyCellMarker(p)) events.push({ p, d: "triplet8" });
            });
            continue;
        }
        if (Array.isArray(slot)) {
            slot.forEach((p) => {
                if (!isEmptyCellMarker(p)) events.push({ p, d: "16th" });
            });
        }
    }
    if (events.length) events[events.length - 1].d = "tie";
    return events;
}

function cellsToPhraseEvents(cells) {
    const out = [];
    for (const cell of cells) out.push(...cellToEvents(cell));
    return out;
}

/** Event phrase, pitch-only phrase, or {events}+{strings} after resolution splice. */
function normalizePhraseToEvents(phrase) {
    if (!phrase?.length) return [];
    if (typeof phrase[0] === "string" && phrase.every((x) => typeof x === "string")) {
        return phrase.map((p, i) => ({
            p,
            d: i === phrase.length - 1 ? "tie" : "eighth",
        }));
    }
    const out = [];
    for (const item of phrase) {
        if (typeof item === "string") {
            out.push({ p: item, d: "eighth" });
        } else if (item?.rest) {
            out.push({ ...item });
        } else if (item?.p) {
            out.push({ ...item });
        }
    }
    return setPhraseTerminalTie(out);
}

function ensurePhraseEvents(phrase) {
    if (!phrase || !phrase.length) return phrase || [];
    if (typeof phrase[0] === "string" && phrase.every((x) => typeof x === "string")) {
        return normalizePhraseToEvents(phrase);
    }
    if (phrase.some((item) => typeof item === "string")) {
        return normalizePhraseToEvents(phrase);
    }
    return phrase;
}

function phraseNoteAt(phrase, index) {
    const item = phrase[index];
    if (item == null) return null;
    if (typeof item === "string") return item;
    return item.p || null;
}

function phrasePitchClassAt(phrase, index) {
    const n = phraseNoteAt(phrase, index);
    return n ? n.slice(0, -1) : null;
}

/** Stable string id for deduplicating cells in phrase generation (array or { slots }). */
function cellKey(cell) {
    if (Array.isArray(cell)) return cell.join(" ");
    try {
        const { slots } = normalizeCell(cell);
        return JSON.stringify(slots);
    } catch (_) {
        return String(cell);
    }
}

function phraseToPitchStrings(phrase) {
    if (!phrase?.length) return [];
    return phrase.map((item) => (typeof item === "string" ? item : item?.p)).filter(Boolean);
}

function getCellLastNote(cell) {
    if (!cell) return null;
    try {
        const { slots } = normalizeCell(cell);
        for (let i = slots.length - 1; i >= 0; i--) {
            const p = slotLastPitch(slots[i]);
            if (p) return p;
        }
        return null;
    } catch (_) {
        /* legacy */
    }
    if (!Array.isArray(cell) || cell.length === 0) return null;
    if (isEmptyCellMarker(cell[cell.length - 1])) {
        return cell.length >= 2 ? cell[cell.length - 2] : null;
    }
    return cell[cell.length - 1];
}

function getCellFirstNote(cell) {
    if (!cell) return null;
    try {
        const { slots } = normalizeCell(cell);
        for (let i = 0; i < slots.length; i++) {
            const p = slotPrimaryPitch(slots[i]);
            if (p) return p;
        }
        return null;
    } catch (_) {
        /* legacy */
    }
    return cell.length > 0 ? cell[0] : null;
}

function getCellLastPitchClass(cell) {
    const note = getCellLastNote(cell);
    return note ? note.slice(0, -1) : null;
}

function getCellFirstPitchClass(cell) {
    const note = getCellFirstNote(cell);
    return note ? note.slice(0, -1) : null;
}

function cellHasEmptyTail(cell) {
    if (!cell) return false;
    try {
        const { slots } = normalizeCell(cell);
        return slots.length > 0 && isEmptyCellMarker(slots[slots.length - 1]);
    } catch (_) {
        return Array.isArray(cell) && cell.length > 0 && isEmptyCellMarker(cell[cell.length - 1]);
    }
}

// Pitch class E on rhythmic slots 1, 3, 5 (indices 0, 2, 4); uses primary pitch of each slot
function cellHasEOnFirstThirdOrFifthNote(cell) {
    let slots;
    try {
        slots = normalizeCell(cell).slots;
    } catch (_) {
        if (!Array.isArray(cell)) return false;
        slots = cell;
    }
    const indices = [0, 2, 4];
    for (const i of indices) {
        if (i >= slots.length) continue;
        const note = slotPrimaryPitch(slots[i]);
        if (!note) continue;
        const [pitchClass] = noteToPitch(note);
        if (pitchClass === 4) return true;
    }
    return false;
}

// After phrase assembly: leftmost cell's 1st / 3rd / 5th notes (indices 0, 2, 4; incl. tie-over at 4)
function phraseLeftmostCellHasEOnFirstThirdOrFifth(phrase) {
    if (!phrase?.length) return false;
    const indices = [0, 2, 4];
    for (const i of indices) {
        if (i >= phrase.length) continue;
        const note = phraseNoteAt(phrase, i);
        if (!note) continue;
        const [pitchClass] = noteToPitch(note);
        if (pitchClass === undefined) continue;
        if (pitchClass === 4) return true;
    }
    return false;
}

function pitchClassToken(note) {
    return typeof note === "string" && !isEmptyCellMarker(note) ? note.slice(0, -1) : null;
}

function slotToPitchClassTokens(slot) {
    if (typeof slot === "string") {
        const pc = pitchClassToken(slot);
        return pc ? [pc] : [];
    }
    if (slot && slot.t === "3" && Array.isArray(slot.n)) {
        return slot.n.map(pitchClassToken).filter(Boolean);
    }
    if (Array.isArray(slot)) {
        return slot.map(pitchClassToken).filter(Boolean);
    }
    return [];
}

function getCellPitchClasses(cell) {
    try {
        const { slots } = normalizeCell(cell);
        if (cellHasEmptyTail(cell)) {
            const parts = [];
            for (let i = 0; i < slots.length - 1; i++) parts.push(...slotToPitchClassTokens(slots[i]));
            return parts.concat(["x"]);
        }
        const parts = [];
        for (const slot of slots) parts.push(...slotToPitchClassTokens(slot));
        return parts;
    } catch (_) {
        if (cellHasEmptyTail(cell)) {
            return cell.slice(0, -1).map((note) => note.slice(0, -1)).concat(["x"]);
        }
        return cell.map((note) => note.slice(0, -1));
    }
}

// Phrase tail when last cell ends with empty marker (tied final note)
function getResolutionTailPitchClasses(phrase) {
    const tail = phrase.slice(-5);
    const t3 = phraseNoteAt(tail, 3);
    const t4 = phraseNoteAt(tail, 4);
    if (tail.length === 5 && t3 && t4 === t3 && /\d$/.test(String(t4))) {
        return tail.slice(0, 4).map((_, i) => phrasePitchClassAt(tail, i)).concat(["x"]);
    }
    return tail.map((_, i) => phrasePitchClassAt(tail, i));
}

/** Full ALT tail including rests — for splicing onto event phrases. */
function altResolutionCellToPhraseTailEvents(cell) {
    if (!getAltResolutionSlots(cell)) return null;
    return cellToEvents(cell);
}

function expandCellToPhraseTail(cell) {
    if (getAltResolutionSlots(cell)) {
        return cellToEvents(cell)
            .filter((e) => !e.rest && e.p)
            .map((e) => e.p);
    }
    if (cellHasEmptyTail(cell)) {
        const flat = cellSoundingNotesFlat(cell);
        const lastNote = flat[flat.length - 1];
        return flat.concat([lastNote]);
    }
    try {
        normalizeCell(cell);
        return cellSoundingNotesFlat(cell);
    } catch (_) {
        return cell.slice();
    }
}

function adjustCellOctavesFromPhraseTail(cell, phrase) {
    const tail = phrase.slice(-5);
    if (!tail.length) {
        try {
            return mapCellPitches(cell, (n) => n);
        } catch (_) {
            return cell.slice();
        }
    }
    const refOctave = noteToPitch(phraseNoteAt(tail, 0))[1];
    const [, cellFirstOctave] = noteToPitch(getCellFirstNote(cell));

    return mapCellPitches(cell, (note) => {
        const [, octave] = noteToPitch(note);
        const name = note.slice(0, -1);
        const newOctave = refOctave + (octave - cellFirstOctave);
        return `${name}${newOctave}`;
    });
}

function expandLeftPartForAppend(leftPart) {
    if (Array.isArray(leftPart) && cellHasEmptyTail(leftPart)) {
        const body = leftPart.slice(0, -1);
        const lastNote = body[body.length - 1];
        return body.concat([lastNote]);
    }
    return leftPart;
}

// Join cells/phrase: right cell after left (time forward)
function appendCell(leftPart, rightCell) {
    if (!rightCell || (Array.isArray(rightCell) && rightCell.length === 0)) {
        return expandLeftPartForAppend(leftPart);
    }

    const leftNotes = Array.isArray(leftPart)
        ? expandLeftPartForAppend(leftPart)
        : leftPart;

    let rightIsRich = false;
    try {
        rightIsRich = !normalizeCell(rightCell).legacyArray;
    } catch (_) {
        rightIsRich = false;
    }

    if (rightIsRich || !Array.isArray(rightCell)) {
        const flat = cellSoundingNotesFlat(rightCell);
        if (cellHasEmptyTail(rightCell)) {
            const body = flat.slice(1);
            const lastNote = body[body.length - 1];
            return leftNotes.concat(body).concat([lastNote]);
        }
        return leftNotes.concat(flat.slice(1));
    }

    if (cellHasEmptyTail(rightCell)) {
        const body = rightCell.slice(1, -1);
        const lastNote = body[body.length - 1];
        return leftNotes.concat(body).concat([lastNote]);
    }

    return leftNotes.concat(rightCell.slice(1));
}

// Prepend left cell before existing phrase (time backward construction)
// Empty tail [y1..y4,x]: right side starts on y4; keep y4 and tie into phrase[0] (no overlap removal)
function prependCell(leftCell, phrase) {
    const flat = cellSoundingNotesFlat(leftCell);
    const rightIsRichCell =
        phrase &&
        typeof phrase === "object" &&
        !Array.isArray(phrase) &&
        Array.isArray(phrase.slots);
    const rightNotes = rightIsRichCell ? cellSoundingNotesFlat(phrase) : phrase;
    if (cellHasEmptyTail(leftCell)) {
        if (rightIsRichCell && cellHasEmptyTail(phrase)) {
            return flat.concat(rightNotes);
        }
        return flat.concat(rightNotes);
    }
    if (rightIsRichCell) {
        if (cellHasEmptyTail(phrase)) {
            return flat.concat(rightNotes);
        }
        return flat.slice(0, -1).concat(rightNotes);
    }
    return flat.slice(0, -1).concat(rightNotes);
}

function isRichCell(cell) {
    return !!(cell && typeof cell === "object" && !Array.isArray(cell) && Array.isArray(cell.slots));
}

function phraseHasEventRhythm(phrase) {
    return !!(
        phrase?.length &&
        typeof phrase[0] === "object" &&
        (phrase[0]?.p != null || phrase[0]?.rest)
    );
}

function connectionOctaveShift(leftAnchorNote, rightAnchorNote) {
    const [leftEndPitch, leftEndOctave] = noteToPitch(leftAnchorNote);
    const [rightStartPitch, rightStartOctave] = noteToPitch(rightAnchorNote);
    if (leftEndPitch === rightStartPitch) {
        return leftEndOctave - rightStartOctave;
    }
    const pitchDiff = (rightStartPitch - leftEndPitch + 12) % 12;
    if (pitchDiff > 6) {
        return leftEndOctave + 1 - rightStartOctave;
    }
    return leftEndOctave - rightStartOctave;
}

function shiftNoteOctaves(note, octaveShift) {
    const [, octave] = noteToPitch(note);
    if (octave === undefined) return note;
    const pitchName = note.slice(0, -1);
    return `${pitchName}${octave + octaveShift}`;
}

function setPhraseTerminalTie(events) {
    if (!events.length) return events;
    events[events.length - 1].d = "tie";
    return events;
}

/**
 * At cell boundary, left keeps the shared attack; right's first event is removed.
 * If that attack is the start of a 16th (or triplet) group on the right, retag the left
 * note so ABC does not render it as a lone eighth before the beam of sixteenths.
 */
function spliceAppendCellEvents(leftEv, rightEv) {
    const left = leftEv.slice();
    let right = rightEv.slice();
    if (!right.length) return left;
    if (!left.length) return right;

    const lastLeft = left[left.length - 1];
    const firstRight = right[0];
    if (lastLeft.p === firstRight.p) {
        if (firstRight.d === "16th" || firstRight.d === "triplet8") {
            lastLeft.d = firstRight.d;
        }
        right = right.slice(1);
    }
    return left.concat(right);
}

/** Join two cells preserving 16th / triplet rhythm (matches appendCell overlap rule). */
function appendCellAsEvents(leftCell, rightCell) {
    const merged = spliceAppendCellEvents(cellToEvents(leftCell), cellToEvents(rightCell));
    return setPhraseTerminalTie(merged);
}

/** Prepend cell before phrase events (matches prependCell overlap rule). */
function prependCellAsEvents(leftCell, phrase) {
    const phraseEv = ensurePhraseEvents(phrase);
    const leftEv = cellToEvents(leftCell);
    const merged = cellHasEmptyTail(leftCell)
        ? leftEv.concat(phraseEv)
        : leftEv.slice(0, -1).concat(phraseEv);
    return setPhraseTerminalTie(merged);
}

function adjustEventsToConnect(leftCell, events) {
    if (!events?.length) return events;
    const shift = connectionOctaveShift(getCellLastNote(leftCell), events[0].p);
    return events.map((ev) => ({ ...ev, p: shiftNoteOctaves(ev.p, shift) }));
}

// Pitch-class name tables for accidental spelling
const PITCH_CLASSES_SHARP = {0: "C", 1: "C#", 2: "D", 3: "D#", 4: "E", 5: "F",
                             6: "F#", 7: "G", 8: "G#", 9: "A", 10: "A#", 11: "B"};
const PITCH_CLASSES_FLAT = {0: "C", 1: "Db", 2: "D", 3: "Eb", 4: "E", 5: "F",
                            6: "Gb", 7: "G", 8: "Ab", 9: "A", 10: "Bb", 11: "B"};

// 7sus4 chord-type spelling: which display keys prefer flats for temporary accidentals
const FLAT_KEYS_7SUS4_DOMINANT = new Set(["C", "Db", "Eb", "F", "Ab", "Bb"]);
const FLAT_KEYS_7SUS4_MINOR = new Set(["C", "D", "Eb", "F", "G", "Ab", "Bb", "Db"]);
const FLAT_KEYS_7SUS4_HALF_DIM = new Set(["C", "D", "E", "F", "G", "A"]);
const DEFAULT_FLAT_KEYS = new Set(["Db", "Ab", "Eb", "Bb", "F", "C"]);

function prefersFlatsForKey(key, chordType = null) {
    if (chordType === "dominant") {
        return FLAT_KEYS_7SUS4_DOMINANT.has(key);
    }
    if (chordType === "minor") {
        return FLAT_KEYS_7SUS4_MINOR.has(key);
    }
    if (chordType === "half_dim") {
        return FLAT_KEYS_7SUS4_HALF_DIM.has(key);
    }
    // Default / non-7sus4: original key-based behavior
    return DEFAULT_FLAT_KEYS.has(key);
}

// Note transposition - EXACT MATCH TO PYTHON transpose_note function
// G-generation (Dm, G7, Bø7): flats except C# and F#; C-generation (Gm, C7, Eø7): flats except F#
const SEVENSUS4_SPELLING_BY_GENERATION_KEY = {
    G: { sharpPitchClasses: new Set([1, 6]) },
    C: { sharpPitchClasses: new Set([6]) },
};

function spell7sus4Accidental(newPitch, generationKey, chordType) {
    const profile = SEVENSUS4_SPELLING_BY_GENERATION_KEY[generationKey];
    if (!profile || !chordType || !["minor", "dominant", "half_dim"].includes(chordType)) {
        return null;
    }
    if (profile.sharpPitchClasses.has(newPitch)) {
        return PITCH_CLASSES_SHARP[newPitch];
    }
    return PITCH_CLASSES_FLAT[newPitch];
}

// Optional chordType selects 7sus4 display-key sharp/flat preference
// generationKey (optional): 7sus4 phrase source key (e.g. G → Dm/G7/Bø7 spelling group)
function transposeNote(note, semitones, key, chordType = null, generationKey = null) {
    const [pitchClass, octave] = noteToPitch(note);
    
    // Handle invalid notes
    if (pitchClass === undefined || octave === undefined) {
        console.error('Invalid note in transposeNote:', note);
        return note; // Return original note if invalid
    }
    
    // Fix JavaScript modulo behavior for negative numbers
    const newPitch = ((pitchClass + semitones) % 12 + 12) % 12;
    const newOctave = octave + Math.floor((pitchClass + semitones) / 12);

    const sevenSus4Spelling = spell7sus4Accidental(newPitch, generationKey, chordType);
    if (sevenSus4Spelling) {
        return `${sevenSus4Spelling}${newOctave}`;
    }
    
    const useFlats = prefersFlatsForKey(key, chordType);
    const pitchClasses = useFlats ? PITCH_CLASSES_FLAT : PITCH_CLASSES_SHARP;
    let pitchName = pitchClasses[newPitch];
    
    // Legacy sharp-key remap when no chord-type policy is active
    if (!chordType && ["F#", "B", "E", "A", "D", "G"].includes(key)) {
        if (["Db", "Eb", "Gb", "Ab", "Bb"].includes(pitchName)) {
            const sharpMap = {1: "C#", 3: "D#", 6: "F#", 8: "G#", 10: "A#"};
            pitchName = sharpMap[newPitch] || pitchName;
        }
    }
    
    return `${pitchName}${newOctave}`;
}

// Adjust right cell octaves to match left cell
function adjustRightCell(leftCell, rightCell) {
    const octaveShift = connectionOctaveShift(getCellLastNote(leftCell), getCellFirstNote(rightCell));
    
    return mapCellPitches(rightCell, (note) => {
        const [pitchClass, octave] = noteToPitch(note);
        
        if (pitchClass === undefined || octave === undefined) {
            console.error("Invalid note detected in adjustRightCell:", note);
            return note;
        }
        
        const pitchName = note.slice(0, -1);
        const newOctave = octave + octaveShift;
        return `${pitchName}${newOctave}`;
    });
}

// Cycler class for randomizing cell selection
class Cycler {
    constructor(items) {
        this.originalItems = items;
        this.permutation = [];
        this.index = 0;
        this.resetPermutation();
    }
    
    resetPermutation() {
        this.permutation = Array.from({length: this.originalItems.length}, (_, i) => i);
        this.shuffle(this.permutation);
        this.index = 0;
    }
    
    shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }
    
    nextItem() {
        if (this.index >= this.permutation.length) {
            this.resetPermutation();
        }
        const item = this.originalItems[this.permutation[this.index]];
        this.index++;
        return item;
    }
}

// Transpose a note down by one octave for display
function transposeNoteDownOneOctave(note) {
    const noteName = note.slice(0, -1);
    const octave = parseInt(note.slice(-1));
    
    // Transpose down by one octave
    const newOctave = octave - 1;
    
    // Ensure we don't go below a reasonable octave range (octave 1)
    if (newOctave < 1) {
        return `${noteName}1`;
    }
    
    return `${noteName}${newOctave}`;
}

function eventsToAbcString(events) {
    const pitches = events.map((e) => (e.rest ? null : e.p));
    const pitchedList = events.filter((e) => !e.rest && e.p).map((e) => e.p);
    const abcForPitched = convertToABCWithAccidentals(pitchedList);
    let pitchedIdx = 0;
    const abcPitches = events.map((ev) => {
        if (ev.rest) return "z";
        return abcForPitched[pitchedIdx++];
    });
    const out = [];
    let beamBuf = [];
    let beamUnits = 0;

    const flushBeam = () => {
        if (!beamBuf.length) return;
        out.push(beamBuf.join(beamBuf.length > 1 ? "" : " "));
        beamBuf = [];
        beamUnits = 0;
    };

    for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        if (ev.rest) {
            beamBuf.push("z");
            beamUnits += 1;
            if (beamUnits >= 4) flushBeam();
            continue;
        }
        if (ev.d === "triplet8") {
            const groupPitches = [];
            const groupAbc = [];
            let j = i;
            while (j < events.length && events[j].d === "triplet8" && groupPitches.length < 3) {
                groupPitches.push(events[j].p);
                groupAbc.push(abcPitches[j]);
                j++;
            }
            if (groupAbc.length === 3) {
                flushBeam();
                out.push(`(3${groupAbc.join("")}`);
                beamUnits += 2;
                if (beamUnits >= 4) flushBeam();
                i = j - 1;
                continue;
            }
        }

        if (
            i > 0 &&
            !ev.rest &&
            !events[i - 1].rest &&
            pitches[i] === pitches[i - 1]
        ) {
            beamBuf.push("-");
        }
        let tok = abcPitches[i];
        if (ev.d === "16th") tok += "/2";
        beamBuf.push(tok);
        beamUnits += ev.d === "16th" ? 0.5 : 1;
        if (beamUnits >= 4) flushBeam();
    }
    flushBeam();
    return out.join(" ");
}

function isLongPartialPhrase(phraseLength, phraseType) {
    if (phraseType) {
        if (
            phraseType === "long_25_major" ||
            phraseType === "long_25_minor" ||
            phraseType === "long_side_step_25" ||
            phraseType.startsWith("long_")
        ) {
            return phraseLength >= 9;
        }
        if (phraseType === "turnaround" || phraseType === "rhythm_changes_56") {
            return phraseLength >= 17;
        }
    }
    return phraseLength >= 17;
}

/** Five anchor indices for long partial preview (0,4,8,12, last). */
function longPartialAnchorIndices(phraseLength) {
    const last = phraseLength - 1;
    if (phraseLength >= 17) {
        return [0, 4, 8, 12, Math.min(16, last)];
    }
    return [
        0,
        Math.min(4, last),
        Math.min(8, last),
        Math.min(12, last),
        last,
    ];
}

function shortPartialAnchorIndices(phraseLength) {
    const last = phraseLength - 1;
    return [0, Math.min(4, last), Math.min(8, last)];
}

function buildPartialAbcFromGaps(abcNotesList, gaps) {
    let abc = abcNotesList[0] || "z";
    for (let i = 1; i < abcNotesList.length; i++) {
        const g = gaps[i - 1] ?? 3;
        abc += ` ${Array(g).fill("z").join(" ")} ${abcNotesList[i]}`;
    }
    return abc;
}

function buildPartialAbcFromAnchorNotes(abcNotesList) {
    return buildPartialAbcFromGaps(
        abcNotesList,
        Array(Math.max(0, abcNotesList.length - 1)).fill(3)
    );
}

/** Partial score length on the eighth grid (long = 17, short = 9). */
function partialPreviewTotalEighths(phraseType, pitchCount, phraseEventLength) {
    const timeline = Math.max(pitchCount, phraseEventLength || 0);
    if (
        phraseType &&
        (phraseType === "turnaround" ||
            phraseType === "rhythm_changes_56" ||
            isLongPartialPhrase(pitchCount, phraseType))
    ) {
        return 17;
    }
    if (phraseType?.startsWith("long_") && timeline >= 17) {
        return 17;
    }
    return 9;
}

/**
 * Eighth-beat positions (0,4,8,…) where partial shows a note; trailing beats are z.
 * ALT long 25: classic 4-slot → anchors 0,4,8; extended 6-slot → 0,4,8,12 (17 eighths grid).
 */
function partialPreviewAnchorEighthSlots(phraseType, phrase, pitchCount) {
    const last = pitchCount - 1;
    if (
        phraseType === "long_25_major" &&
        phrase &&
        phraseHasAltResolutionTail(phrase)
    ) {
        if (altResolutionTailIsSixNote(phrase)) {
            return [
                0,
                Math.min(4, last),
                Math.min(8, last),
                Math.min(12, last),
            ];
        }
        return [0, Math.min(4, last), Math.min(8, last)];
    }
    if (isLongPartialPhrase(pitchCount, phraseType)) {
        if (pitchCount >= 17) {
            return [0, 4, 8, 12, 16];
        }
        return [
            0,
            Math.min(4, last),
            Math.min(8, last),
            Math.min(12, last),
            last,
        ];
    }
    return [0, Math.min(4, last), Math.min(8, last)];
}

/**
 * One pitch per eighth beat (17 long / 9 short). 16ths share one beat; use last pitch of the pair.
 */
function phraseEighthPitchTimeline(phrase, totalEighths) {
    const timeline = new Array(totalEighths).fill(null);
    if (!phrase?.length) return timeline;
    if (!phraseHasEventRhythm(phrase)) {
        for (let i = 0; i < Math.min(phrase.length, totalEighths); i++) {
            timeline[i] = phrase[i];
        }
        return timeline;
    }
    const events = ensurePhraseEvents(phrase);
    let pos = 0;
    let i = 0;
    while (i < events.length && pos < totalEighths) {
        const ev = events[i];
        if (ev.rest) {
            pos++;
            i++;
            continue;
        }
        if (ev.d === "16th") {
            let lastP = ev.p;
            i++;
            if (i < events.length && events[i].d === "16th" && !events[i].rest) {
                lastP = events[i].p;
                i++;
            }
            timeline[pos] = lastP;
            pos++;
            continue;
        }
        if (ev.d === "triplet8") {
            timeline[pos] = ev.p;
            i++;
            while (i < events.length && events[i].d === "triplet8" && !events[i].rest) {
                i++;
            }
            pos += 2;
            continue;
        }
        timeline[pos] = ev.p;
        pos++;
        i++;
    }
    return timeline;
}

/** Place anchors on fixed eighth slots; fill the rest with rests up to totalEighths. */
function buildPartialAbcOnEighthGrid(anchorSlots, abcNotesList, totalEighths) {
    const parts = [];
    let pos = 0;
    for (let i = 0; i < anchorSlots.length; i++) {
        const slot = anchorSlots[i];
        while (pos < slot) {
            parts.push("z");
            pos++;
        }
        parts.push(abcNotesList[i] ?? "z");
        pos++;
    }
    while (pos < totalEighths) {
        parts.push("z");
        pos++;
    }
    return parts.join(" ");
}

function altPhraseTrailingRestCount(phrase) {
    if (!phraseHasEventRhythm(phrase)) return 0;
    const events = ensurePhraseEvents(phrase);
    let trailingRests = 0;
    for (let i = events.length - 1; i >= 0; i--) {
        if (events[i].rest) trailingRests++;
        else break;
    }
    return trailingRests;
}

/** 9-slot ALT with 6 sounding eighth slots (3 rests at tail of phrase / cell). */
function altResolutionTailIsSixNote(phrase) {
    return altPhraseTrailingRestCount(phrase) === 3;
}

/** Classic 4-slot ALT (5th eighth tie + 4 rests) or extended 6-slot (3 rests). */
function phraseHasAltResolutionTail(phrase) {
    if (!phraseHasEventRhythm(phrase)) return false;
  if (altResolutionTailIsSixNote(phrase)) return true;
    const trailingRests = altPhraseTrailingRestCount(phrase);
    if (trailingRests < 4) return false;
    const events = ensurePhraseEvents(phrase);
    const pitched = events.filter((e) => !e.rest && e.p).map((e) => e.p);
    if (pitched.length < 5) return false;
    const tail5 = pitched.slice(-5);
    return tail5[3] === tail5[4];
}

/** Pitches that partial display would show (before Show Full). */
function getPartialPreviewPitches(phrase, phraseType = null) {
    const pitchSource = partialPreviewPitchSource(phrase);
    const len = pitchSource?.length ?? 0;
    if (len < 2) return [];
    const totalEighths = partialPreviewTotalEighths(
        phraseType,
        len,
        phrase?.length
    );
    const anchorSlots = partialPreviewAnchorEighthSlots(
        phraseType,
        phrase,
        len
    );
    const timeline = phraseEighthPitchTimeline(phrase, totalEighths);
    return anchorSlots.map((i) => timeline[i]).filter(Boolean);
}

/** True when every partial-anchor pitch differs (same spelling+octave counts as duplicate). */
function partialPreviewPitchesAreUnique(phrase, phraseType = null) {
    const notes = getPartialPreviewPitches(phrase, phraseType);
    if (notes.length < 2) return true;
    const seen = new Set();
    for (const n of notes) {
        if (seen.has(n)) return false;
        seen.add(n);
    }
    return true;
}

/** Pitches only — for partial anchors when phrase has rest events (ALT tail). */
function partialPreviewPitchSource(phrase) {
    if (phraseHasEventRhythm(phrase)) {
        return phraseToPitchStrings(phrase);
    }
    return phrase;
}

// Generate ABC notation for partial or full phrase (matching LilyPond exactly)
function generateABCScore(phrase, partial = false, phraseLength = 9, phraseType = null) {
    let notes;
    let abcNotes;
    
    const displayPhrase = phrase;
    const pitchSource = partial ? partialPreviewPitchSource(displayPhrase) : displayPhrase;
    const len = pitchSource?.length ?? phraseLength;
    
    if (partial) {
        if (len < 2) {
            throw new Error("Phrase must have at least 2 notes for partial display");
        }
        const totalEighths = partialPreviewTotalEighths(
            phraseType,
            len,
            phraseLength
        );
        const anchorSlots = partialPreviewAnchorEighthSlots(
            phraseType,
            displayPhrase,
            len
        );
        const timeline = phraseEighthPitchTimeline(displayPhrase, totalEighths);
        notes = anchorSlots.map((i) => timeline[i]).filter(Boolean);
        const abcNotesList = convertToABCWithAccidentals(notes);
        abcNotes = buildPartialAbcOnEighthGrid(
            anchorSlots,
            abcNotesList,
            totalEighths
        );
    } else if (phraseHasEventRhythm(phrase)) {
        abcNotes = eventsToAbcString(ensurePhraseEvents(phrase));
        notes = phrase.map((e) => e.p);
    } else {
        notes = displayPhrase;
        const abcNotesList = convertToABCWithAccidentals(notes);
        const abcWithTies = insertAbcTies(notes, abcNotesList);
        abcNotes = groupNotesForBeaming(abcWithTies);
    }
    
    console.log(`Generating ABC score ${partial ? 'partial' : 'full'}: original phrase=${phrase}, display phrase=${displayPhrase}, notes=${notes}, abcNotes=${abcNotes}`);
    
    // Generate ABC notation string
    const abcNotation = `X:1
L:1/8
K:C
${abcNotes}`;
    
    return abcNotation;
}

function insertAbcTies(originalNotes, abcNotesList) {
    const withTies = [];
    for (let i = 0; i < abcNotesList.length; i++) {
        if (i > 0 && originalNotes[i] === originalNotes[i - 1]) {
            withTies.push("-");
        }
        withTies.push(abcNotesList[i]);
    }
    return withTies;
}

// Group notes for proper beaming in ABC notation (eighth notes in groups of 4)
function groupNotesForBeaming(abcNotesList) {
    const beamedGroups = [];
    let group = [];
    let noteCount = 0;

    for (const token of abcNotesList) {
        if (token === "-") {
            group.push(token);
            continue;
        }
        group.push(token);
        noteCount++;
        if (noteCount === 4) {
            beamedGroups.push(group.join(""));
            group = [];
            noteCount = 0;
        }
    }

    if (group.length) {
        beamedGroups.push(group.join(group.length > 1 ? "" : " "));
    }

    return beamedGroups.join(" ");
}

function staffStepKey(note) {
    const name = note.slice(0, -1);
    const octave = parseInt(note.slice(-1), 10);
    const letter = name.charAt(0);
    return `${letter}${octave}`;
}

// Convert notes to ABC notation with proper accidental state tracking (per phrase)
function convertToABCWithAccidentals(notes) {
    const accidentalState = {};

    return notes.map((note) => {
        const noteName = note.slice(0, -1);
        const octave = parseInt(note.slice(-1), 10);
        const letter = noteName.charAt(0);
        const hasSharp = noteName.includes("#");
        const hasFlat = noteName.includes("b");

        const accidentalKey = staffStepKey(note);

        let baseNote = letter.toLowerCase();
        let accidentalSymbol = "";

        if (hasSharp) {
            if (accidentalState[accidentalKey] !== "#") {
                accidentalSymbol = "^";
                accidentalState[accidentalKey] = "#";
            }
        } else if (hasFlat) {
            if (accidentalState[accidentalKey] !== "b") {
                accidentalSymbol = "_";
                accidentalState[accidentalKey] = "b";
            }
        } else {
            if (accidentalState[accidentalKey] === "#" || accidentalState[accidentalKey] === "b") {
                accidentalSymbol = "=";
                accidentalState[accidentalKey] = "natural";
            }
        }
        
        // Apply accidental symbol
        if (accidentalSymbol) {
            baseNote = accidentalSymbol + baseNote;
        }
        
        // Handle octaves relative to octave 4 (middle octave in ABC)
        // For F3-E5 range, we want good staff representation
        if (octave >= 5) {
            // Higher octaves use apostrophes
            const apostrophes = "'".repeat(octave - 4);
            baseNote = baseNote + apostrophes;
        } else if (octave === 4) {
            // Octave 4 stays as is (lowercase)
            baseNote = baseNote;
        } else if (octave === 3) {
            // Octave 3 uses uppercase (good for our F3-E5 range)
            baseNote = baseNote.toUpperCase();
        } else if (octave <= 2) {
            // Lower octaves use commas
            baseNote = baseNote.toUpperCase();
            const commas = ",".repeat(3 - octave);
            baseNote = baseNote + commas;
        }
        
        return baseNote;
    });
}

// Convert note to ABC notation - SIMPLE APPROACH matching LilyPond
function convertToABCNote(note) {
    const noteName = note.slice(0, -1);
    const octave = parseInt(note.slice(-1));
    
    let baseNote = noteName[0].toLowerCase();
    
    // Handle accidentals - simple approach like LilyPond
    if (noteName.length > 1) {
        const accidental = noteName[1];
        if (accidental === "#") {
            baseNote = "^" + baseNote;
        } else if (accidental === "b") {
            baseNote = "_" + baseNote;
        }
    }
    
    // Handle octaves relative to octave 4 (middle octave in ABC)
    // For F3-E5 range, we want good staff representation
    if (octave >= 5) {
        // Higher octaves use apostrophes
        const apostrophes = "'".repeat(octave - 4);
        baseNote = baseNote + apostrophes;
    } else if (octave === 4) {
        // Octave 4 stays as is (lowercase)
        baseNote = baseNote;
    } else if (octave === 3) {
        // Octave 3 uses uppercase (good for our F3-E5 range)
        baseNote = baseNote.toUpperCase();
    } else if (octave <= 2) {
        // Lower octaves use commas
        baseNote = baseNote.toUpperCase();
        const commas = ",".repeat(3 - octave);
        baseNote = baseNote + commas;
    }
    
    return baseNote;
}

// Simple ABC conversion without state management
function convertToABC(notes) {
    return notes.map(note => convertToABCNote(note));
}

function keyNameFromTonicOffset(tonicKey, offsetSemitones) {
    const keyTable = typeof KEYS !== 'undefined' ? KEYS : (typeof window !== 'undefined' ? window.KEYS : null);
    if (!keyTable || keyTable[tonicKey] === undefined) return tonicKey;
    const target = (keyTable[tonicKey] + offsetSemitones) % 12;
    for (const [name, val] of Object.entries(keyTable)) {
        if (val === target) return name;
    }
    return tonicKey;
}

function sharpDominantSpellingKeyFromTonic(tonicKey) {
    const keyTable = typeof KEYS !== 'undefined' ? KEYS : (typeof window !== 'undefined' ? window.KEYS : null);
    if (!keyTable || keyTable[tonicKey] === undefined) return tonicKey;
    const semitones = (keyTable[tonicKey] + 1) % 12;
    const sharpNames = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    const flatNames = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    const flatTonics = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);
    return (flatTonics.has(tonicKey) ? flatNames : sharpNames)[semitones];
}

// Per-note spelling for multi-harmony phrases (dominant-type regions like 7sus4 dominant)
function transposePhraseWithProgressionSpelling(phrase, semitones, segments) {
    const last = phrase.length - 1;
    return phrase.map((note, i) => {
        const pitch = typeof note === "string" ? note : note.p;
        let transposed;
        if (segments.tail && i === last) {
            const t = segments.tail;
            transposed = transposeNote(pitch, semitones, t.spellingKey, t.chordType ?? "dominant");
        } else {
            let spelled = false;
            for (const seg of segments.ranges) {
                if (i >= seg.from && i <= seg.to) {
                    transposed = transposeNote(pitch, semitones, seg.spellingKey, seg.chordType ?? "dominant");
                    spelled = true;
                    break;
                }
            }
            if (!spelled) {
                const fbKey = segments.fallbackSpellingKey || "C";
                transposed = transposeNote(pitch, semitones, fbKey, segments.fallbackChordType ?? null);
            }
        }
        if (typeof note === "string") return transposed;
        return { ...note, p: transposed };
    });
}

// Generate transposed cells for different phrase types
function generateTransposedCells(originalCells, semitones, key) {
    return originalCells.map((cell) => {
        if (cell && cell.slots) return transposeCell(cell, semitones, key);
        if (!Array.isArray(cell)) return cell;
        return cell.map((note) => (isEmptyCellMarker(note) ? note : transposeNote(note, semitones, key)));
    });
}

// Get the key display string for a phrase type
function getKeyDisplayString(phraseType, key) {
    if (KEY_CHORD_MAP[phraseType] && KEY_CHORD_MAP[phraseType][key]) {
        return KEY_CHORD_MAP[phraseType][key];
    }
    return key;
}

// Export functions for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        noteToPitch, transposeNote, transposeNoteDownOneOctave, adjustRightCell, Cycler, convertToABCNote, 
        convertToABCWithAccidentals, groupNotesForBeaming, generateABCScore, convertToABC, generateTransposedCells, getKeyDisplayString
    };
} 

// Make functions available globally for browser environment
if (typeof window !== 'undefined') {
    window.transposeNote = transposeNote;
    window.transposeNoteDownOneOctave = transposeNoteDownOneOctave;
    window.adjustRightCell = adjustRightCell;
    window.prefersFlatsForKey = prefersFlatsForKey;
    window.isEmptyCellMarker = isEmptyCellMarker;
    window.getCellLastNote = getCellLastNote;
    window.getCellFirstNote = getCellFirstNote;
    window.getCellLastPitchClass = getCellLastPitchClass;
    window.getCellFirstPitchClass = getCellFirstPitchClass;
    window.cellHasEmptyTail = cellHasEmptyTail;
    window.getCellPitchClasses = getCellPitchClasses;
    window.getResolutionTailPitchClasses = getResolutionTailPitchClasses;
    window.expandCellToPhraseTail = expandCellToPhraseTail;
    window.adjustCellOctavesFromPhraseTail = adjustCellOctavesFromPhraseTail;
    window.appendCell = appendCell;
    window.prependCell = prependCell;
    window.isRichCell = isRichCell;
    window.phraseHasEventRhythm = phraseHasEventRhythm;
    window.appendCellAsEvents = appendCellAsEvents;
    window.prependCellAsEvents = prependCellAsEvents;
    window.adjustEventsToConnect = adjustEventsToConnect;
    window.cellHasEOnFirstThirdOrFifthNote = cellHasEOnFirstThirdOrFifthNote;
    window.phraseLeftmostCellHasEOnFirstThirdOrFifth = phraseLeftmostCellHasEOnFirstThirdOrFifth;
    window.normalizeCell = normalizeCell;
    window.mapCellPitches = mapCellPitches;
    window.transposeCell = transposeCell;
    window.cellToEvents = cellToEvents;
    window.isAltResolutionNineEighthCell = isAltResolutionNineEighthCell;
    window.phraseHasAltResolutionTail = phraseHasAltResolutionTail;
    window.altResolutionTailIsSixNote = altResolutionTailIsSixNote;
    window.altCellPitchedSlotCount = altCellPitchedSlotCount;
    window.phraseEighthPitchTimeline = phraseEighthPitchTimeline;
    window.altResolutionCellToPhraseTailEvents = altResolutionCellToPhraseTailEvents;
    window.getPartialPreviewPitches = getPartialPreviewPitches;
    window.partialPreviewPitchesAreUnique = partialPreviewPitchesAreUnique;
    window.cellsToPhraseEvents = cellsToPhraseEvents;
    window.cellSoundingNotesFlat = cellSoundingNotesFlat;
    window.ensurePhraseEvents = ensurePhraseEvents;
    window.normalizePhraseToEvents = normalizePhraseToEvents;
    window.phraseNoteAt = phraseNoteAt;
    window.phrasePitchClassAt = phrasePitchClassAt;
    window.cellKey = cellKey;
    window.phraseToPitchStrings = phraseToPitchStrings;
    window.Cycler = Cycler;
    window.noteToPitch = noteToPitch;
    window.keyNameFromTonicOffset = keyNameFromTonicOffset;
    window.sharpDominantSpellingKeyFromTonic = sharpDominantSpellingKeyFromTonic;
    window.transposePhraseWithProgressionSpelling = transposePhraseWithProgressionSpelling;
    console.log('music-utils.js: Functions made available globally');
}

// Functions for 7sus4 chord display and key mapping are now in data.js