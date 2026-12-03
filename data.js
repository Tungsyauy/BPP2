// data.js - Musical data structures converted from Python
// Simplified version - base cells defined once, transposed versions generated programmatically

// ============================================================================
// BASE CELLS DEFINITIONS (Define each pattern only once)
// ============================================================================
// Rich rhythm cells (optional): { slots: [ pitch | [16ths] | { t:"3", n:[...] }, "x" ] }
// Example (commented): { slots: ["D4", { t: "3", n: ["E4","F4","G4"] }, ["F4","E4"], "D4", "x"] }

function firstNoteOfCell(cell) {
    if (Array.isArray(cell)) return cell[0];
    if (cell && Array.isArray(cell.slots)) {
        for (const slot of cell.slots) {
            if (typeof slot === "string" && slot !== "x" && slot !== "X") return slot;
            if (Array.isArray(slot) && slot.length) return slot[0];
            if (slot && slot.t === "3" && slot.n && slot.n.length) return slot.n[0];
        }
    }
    return "";
}

function cellKeyForData(cell) {
    if (typeof window !== "undefined" && typeof window.cellKey === "function") {
        return window.cellKey(cell);
    }
    if (Array.isArray(cell)) return cell.join(" ");
    if (cell && Array.isArray(cell.slots)) return JSON.stringify(cell.slots);
    return String(cell);
}

function cellAllNotesFlat(cell) {
    if (Array.isArray(cell)) {
        return cell.filter((n) => n !== "x" && n !== "X");
    }
    if (cell?.slots) {
        const out = [];
        for (const slot of cell.slots) {
            if (typeof slot === "string" && slot !== "x" && slot !== "X") out.push(slot);
            else if (Array.isArray(slot)) {
                slot.forEach((n) => {
                    if (n !== "x" && n !== "X") out.push(n);
                });
            } else if (slot?.t === "3" && slot.n) {
                slot.n.forEach((n) => {
                    if (n !== "x" && n !== "X") out.push(n);
                });
            }
        }
        return out;
    }
    return [];
}

function lastNoteOfCell(cell) {
    if (Array.isArray(cell)) {
        for (let i = cell.length - 1; i >= 0; i--) {
            const n = cell[i];
            if (n !== "x" && n !== "X") return n;
        }
        return cell[cell.length - 1];
    }
    if (cell && Array.isArray(cell.slots)) {
        for (let i = cell.slots.length - 1; i >= 0; i--) {
            const slot = cell.slots[i];
            if (typeof slot === "string" && slot !== "x" && slot !== "X") return slot;
            if (Array.isArray(slot) && slot.length) {
                for (let j = slot.length - 1; j >= 0; j--) {
                    if (slot[j] !== "x" && slot[j] !== "X") return slot[j];
                }
            }
            if (slot && slot.t === "3" && slot.n && slot.n.length) return slot.n[slot.n.length - 1];
        }
    }
    return "";
}

// Base cells for 7sus4 (dominant) phrases
const BASE_CELLS = [
    ["Bb4", "D4", "F4", "F#4", "A4"],
    ["D4", "F4", "E4", "D4", "C4"],
    ["A4", "G4", "F#4", "G4", "C5"],
    ["E4", "G4", "Bb4", "D5", "C5"],
    ["E4", "G4", "Bb4", "D5", "A4"],
    ["C5", "B4", "Bb4", "A4", "G4"],
    ["C4", "D4", "E4", "G4", "Bb4"],
    //["Bb4", "A4", "G4", "F4", "E4"],
    ["Bb3", "C4", "D4", "F4", "E4"],
    ["G4", "D4", "F4", "Eb4", "E4"],
    ["D4", "F4", "D4", "Eb4", "E4"],
    ["E4", "D4", "C4", "B3", "Bb3"],
    ["E5", "F5", "D5", "Bb4", "A4"],
    ["A4", "Bb4", "F#4", "A4", "G4"],
    ["Bb4", "F4", "F#4", "A4", "G4"],
    ["F#4", "A4", "G#4", "F#4", "G4"],
    ["D4", "F4", "F#4", "A4", "G4"],
    ["G4", "A4", "Bb4", "C5", "D5"],
    //["G4", "F4", "E4", "D4", "C4"],
    ["G4", "Bb4", "D5", "F5", "E5"],
    ["D5", "Ab4", "A4", "C5", "Bb4"],
    ["G4", "F4", "E4", "F4", "D4"],
    ["D5", "Bb4", "A4", "G4", "C5"],
    ["D5", "Bb4", "G4", "F4", "E4"],
    //["Bb3", "C4", "D4", "E4", "F4"],
    //["F4", "F#4", "A4", "Ab4", "G4"],
    ["F4", "D4", "Bb3", "G3", "E4"],
    //["F4", "D4", "F#4", "A4", "G4"],

    {slots:[
        "F4",
        ["G4", "F4"],
        "E4",
        "F4",
        "D4"
      ]},
    //["Bb4", "A4", "G4", "F4", "F#4"],
    ["F#4", "A4", "G4", "F4", "E4"],
    ["F#4", "A4", "G4", "E4", "C4"],
    //7.12
    //["Bb4","F#4","A4","Ab4","G4"],
    ["A4","G4","D4","F4","E4"],
    ["C5","B4","Bb4","C5","D5"],
    //7.20
    ["Bb4", "D4", "Db4", "D4", "A4"],
    ["Bb3", "F4", "D4", "Bb3", "A3"],
    //7.24
    //["F#4", "D4", "F4", "Eb4", "E4"],
    //8.21
    //["E4","F4","E4","D4","C4"],
    //8.27
    ["Bb4","D5","A4","G4","C5"],
    ["C5","Bb4","D4","F4","A4"],
    //["A4","F#4","G4","F4","D4"],
    //["A4","F#4","G4","Bb3","D4"],
    //9.1
    //9.2
    ["Bb4","F#4","A4","G4","D4"],
    ["D5","A4","C5","Bb4","F#4"],
    //["F#4","A4","G4","D4","Bb3"],
    //["A4","F#4","G4","A4","Bb4"], 
    {slots:[
        ["A4", "Bb4"],
        ["A4", "F#4"],
        "G4",
        "A4",
        "Bb4"
      ]},
    //["A4","F#4","G4","F4","E4"], 
    {slots:[
        ["A4", "Bb4"],
        ["A4", "F#4"],
        "G4",
        "F4",
        "E4"
      ]},
    ["Bb4","C5","D5","Bb4","A4"],
    ["D4","E4","F4","F#4","A4"],
    //["A4","Ab4","G4","D4","F4"],
    //["F4","G4","E4","D4","C4"],
    //["C5","G4","Bb4","D5","A4"],
    ["Bb4","D4","Eb4","E4","A4"],
    ["G4","D4","Bb3","G3","A3"],
    //["G4","D4","F4","A4","E4"],
    //["G4","Bb4","A4","G4","C5"], resolution cell
    //9.5
    //["Bb5","G5","F5","Eb5","E5"],
    //["F#4","G4","A4","Bb4","C5"],
    //["A4","Bb4","C5","C#5","D5"],

    //2026.11.17
/*

    ["C5", "B4", "Bb4", "D4", "F4"], //new
    ["F4", "D4", "C4", "Bb3", "A3"], //new
    ["Bb3", "C4", "D4", "F4", "F#4"], //new
    ["A4", "Bb4", "D5", "F5", "F#5"], //new
    ["A4","G4","D4","F4","F#4"], //new
    ["C5", "B4", "Bb4", "F4", "F#4"], //new
    ["F4","A4","G4","Bb3","D4"],//new
    ["D4","F4","E4","G3","Bb3"],//new
    ["Bb3","D4","F4","A4","G4"],//new
    ["G4","Bb3","D4","F4","E4"],//new
    ["E5","G4","Bb4","D5","C5"],//new
    ["Bb4","Db4","D4","A4","G4"],//new
    ["C5","A4","Bb4","D4","F#4"], //new
    ["A4","C5","Bb4","D4","A4"], //new
    ["A4","G4","F#4","D4","F4"], //new
    ["F4","Eb4","E4","G4","Bb4"], //new
    ["F#5","G5","D5","C5","Bb4"],//new
    ["C5","C#5","D5","Bb4","G4"],//new

*/

    ["F#5","G5","Ab5","A5","C6"],
    ["Db5", "D5", "Bb4", "G4","C5"],
    ["Db5", "D5", "A4", "C5", "Bb4"],
    //["A4","Ab4","G4","F4","D4"],
    //["Bb4","D4","F4","G4","E4"],
    {slots:[
        "Bb4",
        "D4",
        ["F4", "G4"],
        ["F4", "D4"],
        "E4"
      ]},
    //["A4","Bb4","G4","Ab4","A4"],
    ["C5","Bb4","F#4","A4","G4"]

];

// Additional cells unique to CELLS2 (these are only in CELLS2, not in base CELLS)
const BASE_CELLS2_ADDITIONAL = [
    //["D5", "Bb4", "A4", "G4", "F#4"],//new
    //["G4", "A4", "Bb4", "C5", "Db5"],
    //["G4", "F4", "E4", "F4", "Db4"],
    //["D5", "Bb4", "A4", "G4", "Ab4"],
    //["C5", "B4", "Bb4", "A4", "Ab4"],
    //["Bb3", "D4", "F4", "A4", "Ab4"],
    //["D4", "F4", "F#4", "A4", "Ab4"],
    //8.27
    

    //2026.11.17
    ["A4", "C5", "A4", "Bb4", "F#4"],
    ["D5", "A4", "C5", "Bb4", "F#4"],
    ["D5", "Bb4", "G4", "D4", "F#4"],
    ["A4", "C5", "Bb4", "A4", "Ab4"],
    ["D4", "F4", "A4", "G4", "Ab4"],
    ["Bb4", "D4", "F4", "A4", "Ab4"],
    ["E4","G3","Bb3","C4","Db4"],
    ["E3","G3","Bb3","C4","Db4"],
    ["A4", "C5", "A4", "Bb4", "Db5"],




    
    //these two to the #9 can't follow resolution cells that go up
    ["G4", "A4", "Bb4", "C5", "Eb5"],//new
    //["C5", "Bb4", "A4", "Bb4", "Eb5"],//new


    ["C5", "A4", "Bb4", "Eb5", "x"],
    ["D4", "A4", "G4", "Eb4", "x"],


];

// Base cells for major phrases (C major cells)
const BASE_MAJOR_CELLS = [

/*
    ["G4", "A4", "B4", "D5", "C5"],
    ["E4", "G4", "B4", "D5", "C5"],
    ["E4", "G4", "B4", "D5", "B4"],
    ["B4", "C5", "D5", "Db5", "C5"],
    ["E5", "Bb4", "B4", "D5", "C5"],
    ["C5", "B4", "A4", "Ab4", "G4"],
    ["C4", "D4", "E4", "G4", "B4"],
    ["C5", "E4", "G4", "B4", "A4"],
    ["B4", "A4", "G4", "F4", "E4"],
    ["D4", "C4", "B3", "C4", "E4"],
    ["E4", "G4", "A4", "B4", "D5"],
    ["D5", "C5", "B4", "A4", "G4"],
    ["E4", "G4", "B4", "A4", "G4"],
    ["B4", "A4", "G#4", "F#4", "G4"],
    ["G4", "F4", "E4", "D4", "B3"],
    ["G4", "E4", "D4", "C4", "B3"],
    ["G4", "E4", "B3", "G3", "A3"],
    ["B3", "C4", "E4", "G4", "B4"],
    ["D5", "C5", "E4", "G4", "B4"],
    ["E5", "D5", "Bb4", "B4", "D5"],
    ["B4", "A4", "G4", "E4", "D4"],
    ["D5", "Db5", "C5", "E5", "B4"],
    ["C5", "E4", "G4", "B4", "A4"],
    ["A4", "G4", "G#4", "F#4", "G4"],
    ["A4", "G#4", "G4", "F4", "E4"],
    ["A4", "G4", "C4", "F4", "E4"],
    ["G4", "B3", "C4", "F4", "E4"],
    ["G4", "F4", "D4", "Eb4", "E4"],
    ["B4", "C5", "G#4", "B4", "A4"],
    ["E4", "C4", "B3", "A3", "D4"],
    ["C5", "E4", "Eb4", "E4", "B4"],
    ["A4", "C5", "B4", "A4", "G4"],
    ["C5", "G4", "Ab4", "B4", "A4"],
    //8.16
    ["B4", "C5", "G4", "E4", "A4"],
    //9.5
    //["G4","E4","F4","C4","E4"],
    //["C5","G4","B4","A4","G4"],
    ["B4","C5","G4","F4","E4"],
    //["C5","Bb4","G4","F4","E4"],
    //["B4","C5","G4","F4","Eb4"],
    //["B4","A4","G4","F4","Eb4"],
    //["D4","C4","B3","C4","Eb4"],
    //["C5","Bb4","G4","F4","Eb4"],
    //["Eb4","E4","F4","F#4","G4"],
    //["Eb4","E4","F4","Eb4","E4"],
    //["Eb4","E4","G4","F4","E4"],
    //["Eb4","E4","A4","Ab4","G4"]
*/

    ["C5", "B4", "A4", "Ab4", "G4"],
    ["C4", "D4", "E4", "G4", "B4"],
    ["C5", "E4", "G4", "B4", "A4"],
    ["E4", "D4", "C4", "B3", "D4"],
    ["E4", "G4", "B4", "A4", "G4"],
    ["G4", "B3", "C4", "F4", "E4"],
    // Legacy: ["G4", "E4", "F4", "G4", "E4"] — five slots; slot 4 is 16ths
    { slots: [
        "G4",
        "E4",
        "F4",
        ["G4", "F4"],
        "E4"
      ] },
    ["B4", "C5", "D5", "C#5", "C5"],
    ["B4", "A4", "G4", "F4", "E4"],
    ["B4", "C5", "G4", "E4", "A4"],
    ["D4", "C4", "B3", "C4", "E4"],
    // Legacy: ["D4", "B3", "C4", "D4", "B3"] — five slots; slot 4 is 16ths
    { slots: [
        "D4",
        "B3",
        "C4",
        ["D4", "C4"],
        "B3"
      ] },

    ["D4", "C4", "G#3", "B3", "A3"],
    ["A4", "G4", "C4", "F4", "E4"],
    ["A4", "G#4", "G4", "F4", "E4"],
    ["A4", "E4", "C4", "A3", "D4"],

    ["Eb4", "E4", "F4", "F#4", "G4"],
    ["Eb4", "E4", "G4", "F4", "E4"],
    //["Eb4", "E4", "D4", "C#4", "C4"], //16th
    {slots:[
        "Eb4",
        ["E4", "Eb4"],
        "D4", "C#4", "C4"
      ]},
    ["Eb4", "E4", "A4", "Ab4", "G4"],
    ["Eb4", "E4", "B3", "D4", "C4"], 
    ["Eb4", "E4", "F4", "Eb4", "E4"],
    ["Eb4", "E4", "C4", "A3", "C4"],


    
];

// Major cells allowed only on the left side of the phrase (short major: 1st cell;
// long major: 1st–3rd cells from the left). Must not appear in the rightmost cell slot.
const BASE_MAJOR_CELLS_LEFT = [

    ["D4", "C4", "B3", "C4", "Eb4"],
    ["B4", "A4", "G4", "F4", "Eb4"],
    ["C5", "Bb4", "G4", "F4", "Eb4"],
    ["G4", "A4", "C5", "D5", "Eb5"],
    //["C4", "D4", "A3", "C4", "Eb4"], //16th
    {slots:[
        "C4",
        ["D4", "C4"],
        "A3", "C4", "Eb4"
      ]},

    ["G4", "A4", "C5", "Eb5", "B4"]

];

// Major cells allowed only on the right side (short major: 2nd/right cell;
// long major: 4th/rightmost cell). Must not appear in left-side slots.
const BASE_MAJOR_CELLS_RIGHT = [
    ["E4", "C4", "A3", "G3", "C4"],

    ["G4", "F4", "E4", "D4", "B3"],
];

// Long 25 major — optional right side: 9 eighth slots (notes, x, {t:"3",n:...} = 2 eighths, [16ths] = 1 eighth)
const BASE_ALT_RESOLUTION_PHRASE = [
    ["C5", "A4", "Bb4", "F#4", "x", "x", "x", "x", "x"],
    ["E4", "F4", "G4", "C4", "x", "x", "x", "x", "x"],
    ["E4", "G4", "Db4", "C4", "x", "x", "x", "x", "x"],
    ["A4", "C5", "Bb4", "F#4", "x", "x", "x", "x", "x"],
    { slots: [
        "F#4",  
        ["G4","G#4"],"A4", "E4",
        "x", "x", "x", "x", "x"
      ] },
    

    { slots: [
        "A4", "G4", 
        ["F#4", "G4"],["G#4", "A4"],
        "G4", "D4", "x", "x", "x"
      ] },
    { slots: [
        "G4", "F4", 
        { t: "3", n: ["E4", "G4", "Bb4"] },
        "Db5", "C5", "x", "x", "x"
      ] },
    ["D5", "Bb4", "A4", "G4", "C5", "F#4", "x", "x", "x"]

];

// Base cells for major resolution (C dominant resolving to F major)
const BASE_MAJOR_RESOLUTION_CELLS = [
    
    
    ["C5", "Ab4", "E4", "C4", "G4"],
    ["E4", "Db4", "C4", "Bb3", "A3"],
    ["E4", "Db5", "C5", "Bb4", "A4"],
    ["E4", "G4", "Bb4", "Db5", "C5"],
    ["E4", "G4", "Db4", "B3", "C4"],
    //["G4", "F4", "Db4", "Bb3", "A3"],
    ["G4", "Ab4", "E4", "Db4", "C4"],
    ["Bb4", "Ab4", "E4", "C4", "G4"],
    ["Bb4", "Ab4", "E4", "Db4", "C4"],
    //["Db4", "Eb4", "C4", "Bb3", "A3"],
    {slots:[
        "Db4",
        ["Eb4", "Db4"],
        "C4", "Bb3", "A3"
      ]},


    ["Eb4", "Db4", "C4", "Bb3", "A3"],
    ["Eb4", "Db4", "Ab3", "Bb3", "C4"],
    ["Eb4", "Db4", "Ab3", "E3", "C4"],
    //["F#4", "E4", "Eb4", "Db4", "C4"],
    ["F#4", "A4", "G4", "E4", "C4"],
    ["A4", "G4", "Gb4", "G4", "C5"],
    ["A4", "Ab4", "E4", "C4", "G4"],
    //["A4", "G4", "Eb4", "E4", "G4"],
    ["A4", "Ab4", "E4", "Db4", "C4"],
    ["Ab4", "E4", "Eb4", "Db4", "C4"],
    //["Ab4", "E5", "Eb5", "Db5", "C5"],
    //9.1


    ["Eb4", "C4", "Db4", "Eb4", "C4"],
    ["Db4", "E4", "A4", "Ab4", "G4"],
    ["Db5", "E4", "A4", "Db5", "C5"],
    ["C5", "Bb4", "F#4", "G4", "A4"],
    ["C5", "Bb4", "Ab4", "E4", "G4"],
    ["G4", "C4", "D4", "E4", "G4"],
    ["Bb4", "C5", "Db5", "Eb5", "C5"],
    ["G4","Bb4","A4","G4","C5"],

    // Empty tail: 5th element "x" — final note tied, no overlap to next cell
    ["E4", "A4", "E4", "G4", "x"],
    ["Bb4", "A4", "G4", "C5", "x"],
    ["A4", "C5", "Ab4", "G4", "x"],
    ["A4", "E4", "F4", "G4", "x"],
    ["Ab4", "E4", "F4", "G4", "x"],
    ["Ab4", "Eb5", "Db5", "C5", "x"],


    //2026.12.2
    {slots:[
        ["F#5", "G5"],
        ["F#5", "E5"],
        "Eb5",
        "Db5",
        "C5"
      ]},

];

// Base cells for minor phrases (original cells)
const BASE_MINOR_B_CELLS_ORIGINAL = [
    ["D4", "C4", "B3", "A3", "G#3"],
    ["B3", "D4", "F4", "A4", "G#4"],
    ["B4", "D4", "F4", "A4", "G#4"],
    //["A4", "C5", "B4", "A4", "G#4"],
    ["F4", "D4", "B3", "A3", "G#3"],
    ["B4", "F4", "A4", "G4", "G#4"],



    //2026.1125
    ["G4", "F4", "E4", "D4", "B3"],
    ["F4", "E4", "Eb4", "E4", "G4"],
    ["F4", "G4", "E4", "B3", "D4"],
    ["E3", "E4", "B3", "D4", "C4"],
];

// Base cells for minor phrases (will be initialized with original + BASE_CELLS down a perfect fourth)
let BASE_MINOR_B_CELLS = [...BASE_MINOR_B_CELLS_ORIGINAL];

const BASE_MINOR_C_CELLS = [

/*
    ["G#4", "F4", "E4", "D4", "C4"],
    ["G#3", "F4", "E4", "D4", "C4"],
    ["G#3", "B3", "E4", "D4", "C4"],
    ["G#3", "B3", "D4", "F4", "E4"],
    ["G#4", "F4", "D4", "D#4", "E4"],
    ["G#3", "F4", "D4", "D#4", "E4"],
    ["G#4", "B4", "F4", "D#4", "E4"],
    //7.12
    ["E5","C5","G#4","E4","B4"],
    ["E5","C5","G#4","F4","E4"],
    ["E5","A#4","B4","D5","C5"],

    //["B3", "C4", "G#3", "F3", "E3"],

    ["D4", "C4", "G#3", "E3", "B3"],
    ["D4", "C4", "G#3", "F3", "E3"],
    //7.31
    //["F5","G5","E5","D5","C5"],
    //["G5","F5","E5","D5","C5"],

    ["G5","F5","C5","G#4","E5"],
    //["G5","F5","C5","D5","E5"],

    ["C5","G#4","G4","F4","E4"],
    //["C5","G#4","F4","D4","E4"],
    //8.27
    ["G#3","F4","E4","B3","D4"],
    ["G#3","A3","Bb3","B3","D4"],
    //9.1
    ["F4","E4","Bb3","B3","D4"],
    ["F4","G3","Ab3","E4","D4"],

*/

    //2026.11.17
    ["G4", "F4", "E4", "D4", "B3"],
    ["F4", "E4", "Eb4", "E4", "G4"],
    ["F4", "G4", "E4", "B3", "D4"],
    ["E3", "E4", "B3", "D4", "C4"],

    //new
    //["G4", "Ab4", "G4", "F4", "E4"],
    ["F4", "D4", "E4", "D4", "C4"],
    //["E3", "F3", "E3", "D3", "C3"],
    ["E3", "B2", "D3", "E3", "C3"],

    //["D4", "C4", "B3", "A3", "C4"],

    ["E4", "B3", "C4", "D4", "x"],
    ["B3", "E4", "B3", "D4", "x"],
];

// IV7 – I7 family (in C)
const BASE_HSUP_RES_CELLS = [
    ["F4", "A3", "C4", "Eb4", "E4"],
    ["A4", "G4", "D4", "F4", "E4"],
    ["C5", "Ab4", "G4", "F4", "E4"],
    ["Eb4", "F#4", "F4", "Eb4", "E4"],
    ["G4", "D4", "F4", "Eb4", "E4"],
    ["D4", "F4", "D4", "Eb4", "E4"],
];

const BASE_IV7_CELLS = [
    ["F4", "E4", "Eb4", "F4", "G4"],
    ["C4", "Ab4", "F4", "F#4", "G4"],
    ["D5", "C5", "Ab4", "C5", "G4"],
    ["F#4", "A4", "Ab4", "F#4", "G4"],
    ["F#4", "A4", "C5", "Eb5", "E5"],
    ["F#5", "A4", "C5", "Eb5", "E5"],
    ["Eb4", "F#4", "B4", "A4", "G4"]
];

const BASE_IV7_CELLS2 = [
    ["A4", "C4", "Eb4", "F4", "F#4"],
    ["A3", "C4", "Eb4", "F4", "F#4"],
    ["D4", "F4", "D4", "Eb4", "F#4"],
    ["G4", "Eb4", "F4", "F#4", "x"],
    ["F4", "D4", "Eb4", "F#4", "x"],
];

// Extra left cells for IV7 – #IV° – I7 short only
const IV7_IV_SHARP_I7_SHORT_LEFT_EXTRA = [
    ["E4", "G4", "Bb4", "C5", "C#5"],
    ["E5", "G4", "Bb4", "C5", "C#5"],
];

// IV7 – I7 long, 2nd-from-right pool (step 5)
const IV7_I7_LONG_SECOND_FROM_RIGHT_EXTRA = [
    ["B4", "D5", "B4", "C5", "Eb5"],
];

const BASE_II7_CELLS = [
    ["D4", "A3", "C4", "Bb3", "B3"],
    ["F#4", "D5", "A4", "C5", "B4"],
    ["A4", "C5", "A4", "Bb4", "B4"],
    ["C4", "D4", "E4", "C4", "B3"],
    ["E5", "D5", "A4", "C5", "B4"],
    ["B4", "A4", "D5", "C5", "B4"],
];

const BASE_STARTING_ON_7TH = [
    ["Bb4", "D5", "A4", "G4", "C5"],
    ["Bb3", "C4", "D4", "F4", "E4"],
    //["Bb4", "D4", "F4", "G4", "E4"],
    {slots:[
        "Bb4", "D4", 
        ["F4", "G4"],
        ["F4", "D4"],
        "E4"
      ]},
    ["Bb4", "F#4", "A4", "Ab4", "G4"],
    ["Bb4", "F4", "F#4", "A4", "G4"],
    ["Bb3", "D4", "F#4", "A4", "Bb4"],
    ["Bb4", "F#4", "A4", "G4", "D4"],
    ["Bb4", "D4", "Eb4", "E4", "A4"],
    ["Bb4", "F5", "D5", "Bb4", "A4"],
    ["Bb3", "C4", "D4", "F#4", "A4"],
];

// Excluded from HSUP ∪ IV7 for IV7 – #IV° – I7 variants
const HSUP_IV7_EXCLUDED_CELL = ["G4", "D4", "F4", "Eb4", "E4"];

// Base turnaround cells
const BASE_TURNAROUND_CELLS_1 = [
    ["A4", "G4", "E4", "F4", "Gb4"],
    ["A4", "E4", "G4", "F4", "Gb4"],
    ["A4", "C4", "E4", "G4", "Gb4"],
    ["A4", "C5", "E5", "G5", "Gb5"],
    ["C5", "Bb4", "A4", "G4", "Gb4"],
    ["C4", "D4", "E4", "G4", "Gb4"],
];

// Base cells for rhythm changes bar 5-6 resolution (DFB)
const BASE_DFB = [
    ["A4", "C5", "Eb5", "F#5", "G5"],
    ["C4", "Eb4", "F#4", "A4", "G4"],
    ["F#4", "A4", "G#4", "F#4", "G4"],
    ["D#4", "F#4", "B4", "A4", "G4"],
    //["D#4", "A4", "G#4", "F#4", "G4"],
    ["D#4", "C4", "A3", "F#3", "G3"],
    //8.16
    //["D#4","F#4","A4","F#4","G4"],
    ["F#4", "A4", "C5", "D#5", "E5"],
    ["A4", "F#4", "Eb4", "A4", "G4"],
    ["C5", "A4", "F#4", "D#4", "E4"],
    ["B4", "A4", "G#4", "A4", "C5"],
    ["D4", "C4", "B3", "A3", "C4"],
    //["D4", "C4", "B3", "A3", "G4"],
    ["D4", "Eb4", "B3", "D4", "C4"],
];

// Base cells for iii to biii° phrases (pre-selection)
const PRE_BASE_BIIICELLS = [
    ["B4","C5","G#4","B4","A4"],//yes
    ["D4","C4","B3","C4","F4"],//yes
    ["D4","C4","B3","A3","C4"],//yes
    ["C4", "Eb4", "B3", "Ab3", "A3"],//yes
    ["D4","B3","C4","D4","D#4"],//yes
    ["A4","G4","E4","F4","F#4"] //yes
];

// Base cells for biii° to ii phrases
const BASE_BIIICELLS = [
    ["D4","D#4","B3","D4","C4"],
    ["B4","C5","G#4","B4","A4"],
    ["D4","C4","B3","C4","F4"],
    ["G#4","F#4","F4","Eb4","D4"],
    ["B4","A4","G#4","F#4","F4"],
    ["F4","Eb4","D4","C4","B3"],
    ["B4","A4","G#4","A4","C5"],
    ["D#4","F#4","B4","A4","G4"],
    ["D4","C4","B3","A3","C4"],
    ["D#4","F#4","B4","A4","C5"],
    //8.6
    ["D4","B3","C4","D4","D#4"],
    ["B4","A4","F#4","G4","G#4"],
    //8.16
    ["A4","D5","B4","F#4","D#4"],
    ["A4","D5","F5","C5","D#5"],
    ["C4","F4","D4","A3","F#3"],
    ["C4","F4","Ab4","Eb4","F#4"],
];

// Long cells for positions 2 and 3 in iii to biii and vi to II7b9 phrases
const BASE_LONG_BIIICELLS = [
    ["D#5","F#4","B4","D#5","C5","Eb4", "Ab4", "C5", "A4"],
    ["D#4","F#4","D4","B3","C4", "Eb4", "B3", "Ab3", "A3"],
    ["C4", "F4", "Ab4", "Eb4", "F#4","B4","D5","A4","C5"],
    ["A4","D5","B4","F#4","D#4","Ab4","F4","C4","A3"],
    ["D#5","B4","F#4","D5","C5", "Ab4", "Eb4", "B4", "A4"],
    ["B3","C4","F4","A4","D4","Eb4","Ab4","C5","F4"],
];

// Debug: Log when long cells are defined
console.log('BASE_LONG_BIIICELLS defined with', BASE_LONG_BIIICELLS.length, 'cells');
console.log('Sample long cell:', BASE_LONG_BIIICELLS[0]);

// ============================================================================
// TRANSPOSITION HELPER FUNCTIONS (using music-utils.js functions)
// ============================================================================

// These functions will be available after music-utils.js is loaded
// We'll use lazy evaluation to ensure proper initialization

// ============================================================================
// GENERATED CELL SETS (Same names and content as original, but generated)
// ============================================================================

// Direct assignments for non-transposed sets
window.CELLS = [...BASE_CELLS];
window.CELLS2 = [...BASE_CELLS, ...BASE_CELLS2_ADDITIONAL];
window.CELLS2_ADDITIONAL = [...BASE_CELLS2_ADDITIONAL];
window.MAJOR_CELLS = [...BASE_MAJOR_CELLS];
window.MAJOR_CELLS_LEFT = [...BASE_MAJOR_CELLS_LEFT];
window.MAJOR_CELLS_RIGHT = [...BASE_MAJOR_CELLS_RIGHT];
window.MAJOR_RESOLUTION_CELLS = [...BASE_MAJOR_RESOLUTION_CELLS];
window.ALT_RESOLUTION_PHRASE = [...BASE_ALT_RESOLUTION_PHRASE];
window.HSUP_RES_CELLS = [...BASE_HSUP_RES_CELLS];
window.IV7_CELLS = [...BASE_IV7_CELLS];
window.II7_CELLS = [...BASE_II7_CELLS];
window.STARTING_ON_7TH = [...BASE_STARTING_ON_7TH];

function majorCellKey(cell) {
    if (typeof window !== "undefined" && typeof window.cellKey === "function") {
        return window.cellKey(cell);
    }
    if (Array.isArray(cell)) return cell.join(" ");
    if (cell && Array.isArray(cell.slots)) return JSON.stringify(cell.slots);
    return String(cell);
}

/** Left slots: MAJOR_CELLS (excl. right-only) ∪ MAJOR_CELLS_LEFT (excl. right-only) */
window.getMajorCellsForLeftPositions = function getMajorCellsForLeftPositions() {
    const rightOnlyKeys = new Set(window.MAJOR_CELLS_RIGHT.map(majorCellKey));
    const fromMajor = window.MAJOR_CELLS.filter(cell => !rightOnlyKeys.has(majorCellKey(cell)));
    const leftExtras = window.MAJOR_CELLS_LEFT.filter(cell => !rightOnlyKeys.has(majorCellKey(cell)));
    return [...fromMajor, ...leftExtras];
};

/** Rightmost slots: MAJOR_CELLS (excl. left-only) ∪ MAJOR_CELLS_RIGHT (excl. left-only) */
window.getMajorCellsForRightPositions = function getMajorCellsForRightPositions() {
    const leftOnlyKeys = new Set(window.MAJOR_CELLS_LEFT.map(majorCellKey));
    const fromMajor = window.MAJOR_CELLS.filter(cell => !leftOnlyKeys.has(majorCellKey(cell)));
    const rightExtras = window.MAJOR_CELLS_RIGHT.filter(cell => !leftOnlyKeys.has(majorCellKey(cell)));
    return [...fromMajor, ...rightExtras];
};



// Filtered versions for long 251 major phrases
// Position 0 (leftmost, last in time): uses CELLS, exclude cells starting with E
window.CELLS_FILTERED_NO_E = BASE_CELLS.filter((cell) => {
    const first = firstNoteOfCell(cell);
    return first && !first.startsWith("E");
});
console.log(`CELLS filtered for position 0 from ${BASE_CELLS.length} to ${window.CELLS_FILTERED_NO_E.length} cells (excluded E starts)`);

// Position 2 (third from left): uses CELLS2, exclude cells starting with F (but keep F#)  
window.CELLS2_FILTERED_NO_F = [...BASE_CELLS, ...BASE_CELLS2_ADDITIONAL].filter((cell) => {
    const first = firstNoteOfCell(cell);
    return first && !first.startsWith("F4") && !first.startsWith("F5") && !first.startsWith("F3");
});
console.log(`CELLS2 filtered for position 2 from ${window.CELLS2.length} to ${window.CELLS2_FILTERED_NO_F.length} cells (excluded F starts)`);

// MINOR_B_CELLS will be updated in initializeTransposedCells() to include transposed BASE_CELLS
window.MINOR_B_CELLS = [...BASE_MINOR_B_CELLS_ORIGINAL];
window.MINOR_C_CELLS = [...BASE_MINOR_C_CELLS];
window.TURNAROUND_CELLS_1 = [...BASE_TURNAROUND_CELLS_1];
window.DFB = [...BASE_DFB];
window.PRE_BIIICELLS = [...PRE_BASE_BIIICELLS];
window.BASE_BIIICELLS = [...BASE_BIIICELLS];
window.BIIICELLS = [...BASE_BIIICELLS];
window.BASE_LONG_BIIICELLS = [...BASE_LONG_BIIICELLS];
console.log('window.BASE_LONG_BIIICELLS assigned with', window.BASE_LONG_BIIICELLS.length, 'cells');

// Deferred initialization for transposed sets (will be initialized after music-utils.js loads)
function initializeTransposedCells() {
    // Create the complete PRE_BIIICELLS by combining PRE_BASE_BIIICELLS with BASE_MAJOR_CELLS
    // but filtering out cells that end with E or G
    const filteredMajorCells = BASE_MAJOR_CELLS.filter((cell) => {
        const last = lastNoteOfCell(cell);
        if (!last) return false;
        const lastNote = last.slice(0, -1);
        return lastNote !== "E" && lastNote !== "G";
    });
    
    // Combine PRE_BASE_BIIICELLS with filtered BASE_MAJOR_CELLS
    window.PRE_BIIICELLS = [...PRE_BASE_BIIICELLS, ...filteredMajorCells];
    console.log('PRE_BIIICELLS created:', window.PRE_BIIICELLS.length, 'cells');
    console.log('Filtered out', BASE_MAJOR_CELLS.length - filteredMajorCells.length, 'cells ending with E or G');
    
    console.log('initializeTransposedCells() called - starting initialization...');
    
    // Check if transposeNote is available
    if (typeof transposeNote !== 'function') {
        console.error('transposeNote function not available! Retrying in 100ms...');
        setTimeout(initializeTransposedCells, 100);
        return;
    }
    
    // Use the transposeNote function from music-utils.js
    function transposeCells(baseCells, semitones, key = "C") {
        return baseCells.map((cell) => {
            if (cell && cell.slots && typeof transposeCell === "function") {
                return transposeCell(cell, semitones, key);
            }
            if (!Array.isArray(cell)) return cell;
            return cell.map((note) =>
                (note === "x" || note === "X") ? note : transposeNote(note, semitones, key)
            );
        });
    }
    
    // Filter cells to exclude those starting with specific note
    function filterCellsStartingWith(cells, excludeNote) {
        const firstNote = (cell) =>
            (typeof getCellFirstNote === "function" ? getCellFirstNote(cell) : cell[0]);
        return cells.filter((cell) => {
            const first = firstNote(cell);
            return first && !first.startsWith(excludeNote);
        });
    }
    
    // Generate transposed cell sets
    console.log('Generating CELLSM5...');
    window.CELLSM5 = transposeCells(BASE_CELLS, -5, "C");
    console.log('CELLSM5 generated:', window.CELLSM5.length, 'cells');
    
    console.log('Generating MAJOR_CELLS_down5...');
    window.MAJOR_CELLS_down5 = transposeCells(BASE_MAJOR_CELLS, -5, "C");
    console.log('MAJOR_CELLS_down5 generated:', window.MAJOR_CELLS_down5.length, 'cells');
    
    console.log('Generating BASE_MAJOR_RESOLUTION_CELLS_down5...');
    window.BASE_MAJOR_RESOLUTION_CELLS_down5 = transposeCells(BASE_MAJOR_RESOLUTION_CELLS, -5, "C");
    console.log('BASE_MAJOR_RESOLUTION_CELLS_down5 generated:', window.BASE_MAJOR_RESOLUTION_CELLS_down5.length, 'cells');
    
    console.log('Generating MAJOR_RESOLUTION_CELLS_down5...');
    // First, identify the problematic cell in the original BASE_MAJOR_RESOLUTION_CELLS
    const problematicCell2 = ["F#4", "A4", "G4", "E4", "C4"];
    // Transpose it to see what it becomes after -5 semitones
    const transposedProblematicCell2 = problematicCell2.map(note => transposeNote(note, -5, "C"));
    console.log('Original problematic cell 2:', problematicCell2);
    console.log('Transposed problematic cell 2:', transposedProblematicCell2);
    
    window.MAJOR_RESOLUTION_CELLS_down5 = transposeCells(BASE_MAJOR_RESOLUTION_CELLS, -5, "C");
    // Filter out the transposed version of the problematic cell
    window.MAJOR_RESOLUTION_CELLS_down5 = window.MAJOR_RESOLUTION_CELLS_down5.filter((cell) => {
        if (!Array.isArray(cell) || cell.length !== 5) return true;
        return !(
            cell[0] === transposedProblematicCell2[0] &&
            cell[1] === transposedProblematicCell2[1] &&
            cell[2] === transposedProblematicCell2[2] &&
            cell[3] === transposedProblematicCell2[3] &&
            cell[4] === transposedProblematicCell2[4]
        );
    });
    console.log('MAJOR_RESOLUTION_CELLS_down5 generated:', window.MAJOR_RESOLUTION_CELLS_down5.length, 'cells');
    
    console.log('Generating CELLS2_down2...');
    // First, identify the problematic cell in the original CELLS2
    const problematicCell1 = ["G4", "F4", "E4", "F4", "Db4"];
    // Transpose it to see what it becomes after -2 semitones
    const transposedProblematicCell1 = problematicCell1.map(note => transposeNote(note, -2, "C"));
    console.log('Original problematic cell 1:', problematicCell1);
    console.log('Transposed problematic cell 1:', transposedProblematicCell1);
    
    window.CELLS2_down2 = transposeCells(window.CELLS2, -2, "C");
    // Filter out the transposed version of the problematic cell
    window.CELLS2_down2 = window.CELLS2_down2.filter((cell) => {
        if (!Array.isArray(cell) || cell.length !== 5) return true;
        return !(
            cell[0] === transposedProblematicCell1[0] &&
            cell[1] === transposedProblematicCell1[1] &&
            cell[2] === transposedProblematicCell1[2] &&
            cell[3] === transposedProblematicCell1[3] &&
            cell[4] === transposedProblematicCell1[4]
        );
    });
    console.log('CELLS2_down2 generated:', window.CELLS2_down2.length, 'cells');
    
    console.log('Generating CELLS2_up2...');
    window.CELLS2_up2 = transposeCells(window.CELLS2, 2, "C");
    console.log('CELLS2_up2 generated:', window.CELLS2_up2.length, 'cells');
    
    console.log('Generating CELLS2_up1...');
    window.CELLS2_up1 = transposeCells(window.CELLS2, 1, "C");
    console.log('CELLS2_up1 generated:', window.CELLS2_up1.length, 'cells');
    
    console.log('Generating CELLS2_up5...');
    window.CELLS2_up5 = transposeCells(window.CELLS2, 5, "C");
    console.log('CELLS2_up5 generated:', window.CELLS2_up5.length, 'cells');
    
    console.log('Generating BASE_MAJOR_RESOLUTION_CELLS_up5...');
    window.BASE_MAJOR_RESOLUTION_CELLS_up5 = transposeCells(BASE_MAJOR_RESOLUTION_CELLS, 5, "C");
    console.log('BASE_MAJOR_RESOLUTION_CELLS_up5 generated:', window.BASE_MAJOR_RESOLUTION_CELLS_up5.length, 'cells');
    
    console.log('Generating MAJOR_CELLS_up5...');
    window.MAJOR_CELLS_up5 = transposeCells(BASE_MAJOR_CELLS, 5, "C");
    console.log('MAJOR_CELLS_up5 generated:', window.MAJOR_CELLS_up5.length, 'cells');
    
    console.log('Generating MAJOR_CELLS_down4...');
    window.MAJOR_CELLS_down4 = transposeCells(BASE_MAJOR_CELLS, -4, "C");
    // Add the specific cell [F4, Ab4, F4, F#4, G4] directly to MAJOR_CELLS_down4
    window.MAJOR_CELLS_down4.push(["F4", "Ab4", "F4", "F#4", "G4"]);
    console.log('MAJOR_CELLS_down4 generated:', window.MAJOR_CELLS_down4.length, 'cells');
    
    // Filter out cells that contain the note Bb
    console.log('Filtering out cells containing Bb from MAJOR_CELLS_up5...');
    const originalMAJOR_CELLS_up5Count = window.MAJOR_CELLS_up5.length;
    window.MAJOR_CELLS_up5 = window.MAJOR_CELLS_up5.filter(
        (cell) => !cellAllNotesFlat(cell).some((note) => note.includes("Bb"))
    );
    const filteredMAJOR_CELLS_up5Count = window.MAJOR_CELLS_up5.length;
    console.log(`Filtered out ${originalMAJOR_CELLS_up5Count - filteredMAJOR_CELLS_up5Count} cells containing Bb from MAJOR_CELLS_up5`);
    console.log('MAJOR_CELLS_up5 after filtering:', window.MAJOR_CELLS_up5.length, 'cells');
    
    console.log('Generating CELLS_down2...');
    window.CELLS_down2 = transposeCells(BASE_CELLS, -2, "C");
    console.log('CELLS_down2 generated:', window.CELLS_down2.length, 'cells');
    
    console.log('Generating CELLS_down4...');
    window.CELLS_down4 = transposeCells(BASE_CELLS, -4, "C");
    console.log('CELLS_down4 generated:', window.CELLS_down4.length, 'cells');
    
    console.log('Generating MINOR_C_CELLS_DOWN2...');
    window.MINOR_C_CELLS_DOWN2 = transposeCells(BASE_MINOR_C_CELLS, -2, "C");
    console.log('MINOR_C_CELLS_DOWN2 generated:', window.MINOR_C_CELLS_DOWN2.length, 'cells');
    
    // Drop BASE cells starting on F before transpose (↑n then F→F#, not E→F)
    const baseCellsNoFStart = filterCellsStartingWith(BASE_CELLS, "F");

    console.log('Generating CELLS_up5...');
    window.CELLS_up5 = transposeCells(baseCellsNoFStart, 5, "C");
    console.log('CELLS_up5 generated:', window.CELLS_up5.length, 'cells');
    
    console.log('Generating CELLS_up1...');
    window.CELLS_up1 = transposeCells(baseCellsNoFStart, 1, "C");
    console.log('CELLS_up1 generated:', window.CELLS_up1.length, 'cells');
    
    console.log('Generating CELLS_up2...');
    window.CELLS_up2 = transposeCells(baseCellsNoFStart, 2, "C");
    console.log('CELLS_up2 generated:', window.CELLS_up2.length, 'cells');
    
    console.log('Generating CELLS_up6...');
    window.CELLS_up6 = transposeCells(BASE_CELLS, 6, "C");
    console.log('CELLS_up6 generated:', window.CELLS_up6.length, 'cells');
    console.log('CELLS_up6 sample:', window.CELLS_up6[0]);
    console.log('CELLS_up6 is now available globally:', window.CELLS_up6 ? 'YES' : 'NO');
    
    console.log('Generating CELLS_down5...');
    window.CELLS_down5 = transposeCells(baseCellsNoFStart, -5, "C");
    console.log('CELLS_down5 generated:', window.CELLS_down5.length, 'cells');
    
    // Update BASE_MINOR_B_CELLS to include BASE_CELLS transposed down a perfect fourth
    console.log('Updating BASE_MINOR_B_CELLS with BASE_CELLS down a perfect fourth...');
    const baseCellsDownPerfectFourth = transposeCells(BASE_CELLS, -5, "C");
    BASE_MINOR_B_CELLS = [...BASE_MINOR_B_CELLS_ORIGINAL, ...baseCellsDownPerfectFourth];
    console.log('BASE_MINOR_B_CELLS updated:', BASE_MINOR_B_CELLS.length, 'cells total');
    
    // Filter out cells that start with 'A' or 'G'
    console.log('Filtering out cells that start with "A", "G", or "C" (except allowlisted ["A4","F4","E4","D4","G4"])...');
    const originalCount = BASE_MINOR_B_CELLS.length;
    const allowlistedMinorBCell = ["A4","F4","E4","D4","G4"];
    BASE_MINOR_B_CELLS = BASE_MINOR_B_CELLS.filter((cell) => {
        const isAllowlisted =
            Array.isArray(cell) &&
            cell.length === 5 &&
            cell[0] === allowlistedMinorBCell[0] &&
            cell[1] === allowlistedMinorBCell[1] &&
            cell[2] === allowlistedMinorBCell[2] &&
            cell[3] === allowlistedMinorBCell[3] &&
            cell[4] === allowlistedMinorBCell[4];
        if (isAllowlisted) return true;
        if (!Array.isArray(cell)) return true;
        const first = firstNoteOfCell(cell);
        return first && !first.startsWith("A") && !first.startsWith("G") && !first.startsWith("C");
    });
    const filteredCount = BASE_MINOR_B_CELLS.length;
    console.log(`Filtered out ${originalCount - filteredCount} cells starting with "A", "G", or "C" (with allowlist applied)`);
    console.log('BASE_MINOR_B_CELLS after filtering:', BASE_MINOR_B_CELLS.length, 'cells total');
    
    // Update the global MINOR_B_CELLS to reflect the new BASE_MINOR_B_CELLS
    window.MINOR_B_CELLS = [...BASE_MINOR_B_CELLS];
    console.log('MINOR_B_CELLS updated:', window.MINOR_B_CELLS.length, 'cells');

    // Update the global MINOR_B_CELLS reference
    MINOR_B_CELLS = window.MINOR_B_CELLS;

    // biii° – ii (four cells, C reference); E filter on ↓5 cells at generation time (before key transpose)
    window.MINOR_B_CELLS_down5 = transposeCells(window.MINOR_B_CELLS, -5, "C");
    window.MINOR_C_CELLS_down5_NO_FSHARP_LAST = transposeCells(BASE_MINOR_C_CELLS, -5, "C").filter((cell) => {
        const last = lastNoteOfCell(cell);
        if (!last || last === "x" || last === "X") return true;
        return last.slice(0, -1) !== "F#";
    });
    
    const hsupIv7Combined = [...BASE_HSUP_RES_CELLS, ...BASE_IV7_CELLS];
    const excludeKey = cellKeyForData(HSUP_IV7_EXCLUDED_CELL);
    window.HSUP_IV7_CELLS = hsupIv7Combined;
    window.HSUP_IV7_CELLS_FILTERED = hsupIv7Combined.filter(
        (c) => cellKeyForData(c) !== excludeKey
    );
    window.IV7_CELLS2 = [...BASE_IV7_CELLS2];

    const cellsUp5Base = transposeCells(BASE_CELLS, 5, "C");
    const baseCellsFirstNoteEOrG = BASE_CELLS.filter((cell) => {
        const first = firstNoteOfCell(cell);
        if (!first) return false;
        const pc = first.slice(0, -1);
        return pc === "E" || pc === "G";
    });
    const cellsUp5FromEG = transposeCells(baseCellsFirstNoteEOrG, 5, "C");
    // Short left: BASE_CELLS ↑5 only (E/G before transpose); not IV7_CELLS2
    window.CELLS_up5_IV7_IV_SHARP_SHORT_LEFT = [
        ...cellsUp5FromEG,
        ...IV7_IV_SHARP_I7_SHORT_LEFT_EXTRA
    ];
    // IV7 – I7 long, 2nd from right: BASE↑5 ∪ IV7_2 (no G) → no Bb → no G-start → + extra cell
    function firstPitchClass(note) {
        if (!note || note === "x" || note === "X") return null;
        return note.slice(0, -1);
    }
    function cellHasBb(cell) {
        return cellAllNotesFlat(cell).some((note) => note.includes("Bb"));
    }
    function isGStartingCell(cell) {
        const first = firstNoteOfCell(cell);
        return firstPitchClass(first) === "G";
    }
    const iv7Cells2NoG = BASE_IV7_CELLS2.filter(cell => !isGStartingCell(cell));
    const cellsUp5AndIv7Cells2Union = [
        ...cellsUp5Base,
        ...iv7Cells2NoG
    ];
    window.CELLS_up5_AND_IV7_CELLS2_NO_BB_NO_G_STARTING = [
        ...cellsUp5AndIv7Cells2Union
            .filter(cell => !cellHasBb(cell))
            .filter(cell => !isGStartingCell(cell)),
        ...IV7_I7_LONG_SECOND_FROM_RIGHT_EXTRA
    ];
    window.CELLS_up5_AND_IV7_CELLS2_NO_BB = window.CELLS_up5_AND_IV7_CELLS2_NO_BB_NO_G_STARTING;
    window.HSUP_RES_CELLS_down3 = transposeCells(BASE_HSUP_RES_CELLS, -3, "C");
    window.HSUP_RES_CELLS_down4 = transposeCells(BASE_HSUP_RES_CELLS, -4, "C");
    window.HSUP_RES_CELLS_down5 = transposeCells(BASE_HSUP_RES_CELLS, -5, "C");
    // I7–#I7 long phrases: 7th cells (↑1) start on B; HSUP_res ↓5 only ends on E — add II7 ↓5 (ends B3/B4)
    window.II7_CELLS_down5 = transposeCells(BASE_II7_CELLS, -5, "C");
    window.HSUP_II7_MIDDLE_POOL_down5 = [
        ...window.HSUP_RES_CELLS_down5,
        ...window.II7_CELLS_down5,
    ];
    window.CELLS_ENDING_BB_down5 = window.CELLS_down5.filter((cell) => {
        const last = lastNoteOfCell(cell);
        if (!last) return false;
        if (typeof window.noteToPitch === "function") {
            return window.noteToPitch(last)[0] === 10;
        }
        const name = last.slice(0, -1);
        return name === "Bb" || name === "A#";
    });
  // I7 – #I7 – (#I7): 3rd slot — STARTING_ON_7TH_up1 begins B; HSUP ends E, add II7 ↓5
    window.I7_SHARP_HASH_MIDDLE_POOL = [
        ...window.HSUP_RES_CELLS_down5,
        ...window.II7_CELLS_down5,
    ];
    window.II7_CELLS_down1 = transposeCells(BASE_II7_CELLS, -1, "C");
    window.II7_CELLS_down4 = transposeCells(BASE_II7_CELLS, -4, "C");
    window.II7_CELLS_up5 = transposeCells(BASE_II7_CELLS, 5, "C");
    window.STARTING_ON_7TH_up1 = transposeCells(BASE_STARTING_ON_7TH, 1, "C");
    window.CELLS_AND_STARTING_ON_7TH = [...BASE_CELLS, ...BASE_STARTING_ON_7TH];
    window.HSUP_DOWN4_AND_CELLS_UP1 = [
        ...window.HSUP_RES_CELLS_down4,
        ...window.CELLS_up1
    ];

    console.log('IV7-I7 transposed cell sets initialized');

    console.log('Transposed cell sets initialized successfully');
    
    // Also make them available as global constants for backward compatibility
    window.CELLSM5_GLOBAL = window.CELLSM5;
    window.MINOR_C_CELLS_DOWN2_GLOBAL = window.MINOR_C_CELLS_DOWN2;
    window.CELLS_up5_GLOBAL = window.CELLS_up5;
    window.CELLS_up2_GLOBAL = window.CELLS_up2;
    window.CELLS_up1_GLOBAL = window.CELLS_up1;
    window.CELLS2_up1_GLOBAL = window.CELLS2_up1;
    window.CELLS_down5_GLOBAL = window.CELLS_down5;
    window.CELLS_down4_GLOBAL = window.CELLS_down4;
    window.MAJOR_CELLS_down4_GLOBAL = window.MAJOR_CELLS_down4;
}

// ============================================================================
// KEYS AND CHORD MAPPINGS (Unchanged from original)
// ============================================================================

// Keys and transposition
window.KEYS = {
    "C": 0, "G": 7, "D": 2, "A": 9, "E": 4, "B": 11,
    "F#": 6, "Db": 1, "Ab": 8, "Eb": 3, "Bb": 10, "F": 5
};

// Make data structures available globally without window prefix
const KEYS = window.KEYS;
const KEY_CHORD_MAP = window.KEY_CHORD_MAP;
const CELLS = window.CELLS;
const MAJOR_CELLS = window.MAJOR_CELLS;
const MAJOR_CELLS_LEFT = window.MAJOR_CELLS_LEFT;
const MAJOR_CELLS_RIGHT = window.MAJOR_CELLS_RIGHT;
const MAJOR_RESOLUTION_CELLS = window.MAJOR_RESOLUTION_CELLS;
// MINOR_B_CELLS will be updated after initializeTransposedCells() is called
let MINOR_B_CELLS = window.MINOR_B_CELLS;
const MINOR_C_CELLS = window.MINOR_C_CELLS;
const TURNAROUND_CELLS_1 = window.TURNAROUND_CELLS_1;
const DFB = window.DFB;
const BIIICELLS = window.BIIICELLS;

// Transposed cell sets will be available after initializeTransposedCells() is called
// These will be initialized in the DOMContentLoaded event
let CELLS_down4 = window.CELLS_down4;
let MAJOR_CELLS_down4 = window.MAJOR_CELLS_down4;

// Pitch classes
window.PITCH_CLASSES_SHARP = {0: "C", 1: "C#", 2: "D", 3: "D#", 4: "E", 5: "F",
                             6: "F#", 7: "G", 8: "G#", 9: "A", 10: "A#", 11: "B"};
window.PITCH_CLASSES_FLAT = {0: "C", 1: "Db", 2: "D", 3: "Eb", 4: "E", 5: "F",
                            6: "Gb", 7: "G", 8: "Ab", 9: "A", 10: "Bb", 11: "B"};

// Keys that prefer flats
window.FLAT_KEYS = new Set(["Db", "Ab", "Eb", "Bb", "F", "C"]);

// Chord mappings for each key
window.KEY_CHORD_MAP = {
    "7sus4": {
        "C": "usable on Gm, C7, Eø7, F#7Alt",
        "G": "usable on Dm, G7, Bø7, Db7Alt",
        "D": "usable on Am, D7, F#ø7, Ab7Alt",
        "A": "usable on Em, A7, C#ø7, Eb7Alt",
        "E": "usable on Bm, E7, G#ø7, Bb7Alt",
        "B": "usable on F#m, B7, D#ø7, F7Alt",
        "F#": "usable on C#m, F#7, A#ø7, C7Alt",
        "Db": "usable on Abm, Db7, Fø7, G7Alt",
        "Ab": "usable on Ebm, Ab7, Cø7, D7Alt",
        "Eb": "usable on Bbm, Eb7, Gø7, A7Alt",
        "Bb": "usable on Fm, Bb7, Dø7, E7Alt",
        "F": "usable on Cm, F7, Aø7, B7Alt"
    },
    "major": {
        "C": "C",
        "G": "G",
        "D": "D",
        "A": "A",
        "E": "E",
        "B": "B",
        "F#": "F#",
        "Db": "Db",
        "Ab": "Ab",
        "Eb": "Eb",
        "Bb": "Bb",
        "F": "F"
    },
    "short_25_major": {
        "C": "in the key of F",
        "G": "in the key of C",
        "D": "in the key of G",
        "A": "in the key of D",
        "E": "in the key of A",
        "B": "in the key of E",
        "F#": "in the key of B",
        "Db": "in the key of F#",
        "Ab": "in the key of Db",
        "Eb": "in the key of Ab",
        "Bb": "in the key of Eb",
        "F": "in the key of Bb"
    },
    "long_25_major": {
        "C": "in the key of F",
        "G": "in the key of C",
        "D": "in the key of G",
        "A": "in the key of D",
        "E": "in the key of A",
        "B": "in the key of E",
        "F#": "in the key of B",
        "Db": "in the key of F#",
        "Ab": "in the key of Db",
        "Eb": "in the key of Ab",
        "Bb": "in the key of Eb",
        "F": "in the key of Bb"
    },
    "short_25_minor": {
        "C": "in the key of Am",
        "G": "in the key of Em",
        "D": "in the key of Bm",
        "A": "in the key of F#m",
        "E": "in the key of C#m",
        "B": "in the key of Abm",
        "F#": "in the key of Ebm",
        "Db": "in the key of Bbm",
        "Ab": "in the key of Fm",
        "Eb": "in the key of Cm",
        "Bb": "in the key of Gm",
        "F": "in the key of Dm"
    },
    "long_25_minor": {
        "C": "in the key of Am",
        "G": "in the key of Em",
        "D": "in the key of Bm",
        "A": "in the key of F#m",
        "E": "in the key of C#m",
        "B": "in the key of Abm",
        "F#": "in the key of Ebm",
        "Db": "in the key of Bbm",
        "Ab": "in the key of Fm",
        "Eb": "in the key of Cm",
        "Bb": "in the key of Gm",
        "F": "in the key of Dm"
    },
    "turnaround": {
        "C": "in the key of C",
        "G": "in the key of G",
        "D": "in the key of D",
        "A": "in the key of A",
        "E": "in the key of E",
        "B": "in the key of B",
        "F#": "in the key of F#",
        "Db": "in the key of Db",
        "Ab": "in the key of Ab",
        "Eb": "in the key of Eb",
        "Bb": "in the key of Bb",
        "F": "in the key of F"
    },
    "rhythm_changes_56": {
        "C": "in the key of C",
        "G": "in the key of G",
        "D": "in the key of D",
        "A": "in the key of A",
        "E": "in the key of E",
        "B": "in the key of B",
        "F#": "in the key of F#",
        "Db": "in the key of Db",
        "Ab": "in the key of Ab",
        "Eb": "in the key of Eb",
        "Bb": "in the key of Bb",
        "F": "in the key of F"
    },
    "ii7_to_v7": {
        "C": "in the key of C",
        "G": "in the key of G",
        "D": "in the key of D",
        "A": "in the key of A",
        "E": "in the key of E",
        "B": "in the key of B",
        "F#": "in the key of F#",
        "Db": "in the key of Db",
        "Ab": "in the key of Ab",
        "Eb": "in the key of Eb",
        "Bb": "in the key of Bb",
        "F": "in the key of F"
    },
    "biii_to_ii": {
        "C": "Eb° – Dm",
        "G": "Bb° – Am",
        "D": "F° – Em",
        "A": "C° – Bm",
        "E": "G° – F#m",
        "B": "D° – C#m",
        "F#": "A° – G#m",
        "Db": "E° – Dbm",
        "Ab": "B° – Abm",
        "Eb": "G° – Fm",
        "Bb": "D° – Cm",
        "F": "A° – Gm"
    },
    "backdoor_25": {
        "C": "Fm Bb7 C",
        "G": "Cm F7 G",
        "D": "Gm C7 D",
        "A": "Dm G7 A",
        "E": "Am D7 E",
        "B": "Em A7 B",
        "F#": "Bm E7 F#",
        "Db": "F#m B7 C#",
        "Ab": "C#m F#7 G#",
        "Eb": "Abm Db7 Eb",
        "Bb": "Ebm Ab7 Bb",
        "F": "Bbm Eb7 F"
    },
    "tritone_sub_25_major": {
        "C": "in the key of C",
        "G": "in the key of G",
        "D": "in the key of D",
        "A": "in the key of A",
        "E": "in the key of E",
        "B": "in the key of B",
        "F#": "in the key of F#",
        "Db": "in the key of Db",
        "Ab": "in the key of Ab",
        "Eb": "in the key of Eb",
        "Bb": "in the key of Bb",
        "F": "in the key of F"
    },
    "tritone_sub_25_minor": {
        "C": "in the key of Am",
        "G": "in the key of Em",
        "D": "in the key of Bm",
        "A": "in the key of F#m",
        "E": "in the key of C#m",
        "B": "in the key of Abm",
        "F#": "in the key of Ebm",
        "Db": "in the key of Bbm",
        "Ab": "in the key of Fm",
        "Eb": "in the key of Cm",
        "Bb": "in the key of Gm",
        "F": "in the key of Dm"
    },
    "iv_iv": {
        "C": "F – Fm –",
        "G": "C – Cm –",
        "D": "G – Gm –",
        "A": "D – Dm –",
        "E": "A – Am –",
        "B": "E – Em –",
        "F#": "B – Bm –",
        "Db": "Gb – Gbm –",
        "Ab": "Db – Dbm –",
        "Eb": "Ab – Abm –",
        "Bb": "Eb – Ebm –",
        "F": "Bb – Bbm –"
    },
    "short_iv_iv": {
        "C": "F – Fm –",
        "G": "C – Cm –",
        "D": "G – Gm –",
        "A": "D – Dm –",
        "E": "A – Am –",
        "B": "E – Em –",
        "F#": "B – Bm –",
        "Db": "Gb – Gbm –",
        "Ab": "Db – Dbm –",
        "Eb": "Ab – Abm –",
        "Bb": "Eb – Ebm –",
        "F": "Bb – Bbm –"
    },
    "iv7_iv_sharp_i7": {
        "C": "IV7 – I7",
        "G": "IV7 – I7",
        "D": "IV7 – I7",
        "A": "IV7 – I7",
        "E": "IV7 – I7",
        "B": "IV7 – I7",
        "F#": "IV7 – I7",
        "Db": "IV7 – I7",
        "Ab": "IV7 – I7",
        "Eb": "IV7 – I7",
        "Bb": "IV7 – I7",
        "F": "IV7 – I7"
    },
    "i7_sharp_i7_hash": {
        "C": "I7 – #I7",
        "G": "I7 – #I7",
        "D": "I7 – #I7",
        "A": "I7 – #I7",
        "E": "I7 – #I7",
        "B": "I7 – #I7",
        "F#": "I7 – #I7",
        "Db": "I7 – #I7",
        "Ab": "I7 – #I7",
        "Eb": "I7 – #I7",
        "Bb": "I7 – #I7",
        "F": "I7 – #I7"
    },
    "i7_sharp_i7_ii7": {
        "C": "I7 – #I7 (II7)",
        "G": "I7 – #I7 (II7)",
        "D": "I7 – #I7 (II7)",
        "A": "I7 – #I7 (II7)",
        "E": "I7 – #I7 (II7)",
        "B": "I7 – #I7 (II7)",
        "F#": "I7 – #I7 (II7)",
        "Db": "I7 – #I7 (II7)",
        "Ab": "I7 – #I7 (II7)",
        "Eb": "I7 – #I7 (II7)",
        "Bb": "I7 – #I7 (II7)",
        "F": "I7 – #I7 (II7)"
    },
    "i7_sharp_i7_i7": {
        "C": "I7 – #I7 (I7)",
        "G": "I7 – #I7 (I7)",
        "D": "I7 – #I7 (I7)",
        "A": "I7 – #I7 (I7)",
        "E": "I7 – #I7 (I7)",
        "B": "I7 – #I7 (I7)",
        "F#": "I7 – #I7 (I7)",
        "Db": "I7 – #I7 (I7)",
        "Ab": "I7 – #I7 (I7)",
        "Eb": "I7 – #I7 (I7)",
        "Bb": "I7 – #I7 (I7)",
        "F": "I7 – #I7 (I7)"
    },
    "d7_to_db": {
        "C": "II7 – bII –",
        "G": "II7 – bII –",
        "D": "II7 – bII –",
        "A": "II7 – bII –",
        "E": "II7 – bII –",
        "B": "II7 – bII –",
        "F#": "II7 – bII –",
        "Db": "II7 – bII –",
        "Ab": "II7 – bII –",
        "Eb": "II7 – bII –",
        "Bb": "II7 – bII –",
        "F": "II7 – bII –"
    }
};

// Functions from data.py line 318 onwards - EXACT MATCH TO PYTHON

// Half-dim display prefers flat key names for Eb/Bb even when phrase uses sharps
function normalize_7sus4_half_dim_display_key(key) {
    if (key === "D#") return "Eb";
    if (key === "A#") return "Bb";
    return key;
}

// Map flat half-dim designate keys to the sharp names stored in KEY_CHORD_MAP
function half_dim_lookup_keys(target_key) {
    if (target_key === "Eb") return ["Eb", "D#"];
    if (target_key === "Bb") return ["Bb", "A#"];
    return [target_key];
}

function get_7sus4_chord_display(key, chord_type) {
    /** Chord label under the staff (no “in the key of” prefix). */
    if (chord_type === "minor") {
        return `${key}m`;
    } else if (chord_type === "dominant") {
        return `${key}7`;
    } else if (chord_type === "half_dim") {
        const displayKey = normalize_7sus4_half_dim_display_key(key);
        return `${displayKey}ø7`;
    } else if (chord_type === "altered") {
        return `${key}7Alt`;
    }
    return key;
}

function find_7sus4_generation_key(target_key, chord_type) {
    /**Find which key's 7sus4 phrase should be used to generate phrases for the target chord*/
    // Create candidate target chord strings (half-dim allows Eb/Bb ↔ D#/A#)
    let target_chords;
    if (chord_type === "minor") {
        target_chords = [`${target_key}m`];
    } else if (chord_type === "dominant") {
        target_chords = [`${target_key}7`];
    } else if (chord_type === "half_dim") {
        target_chords = half_dim_lookup_keys(target_key).map(k => `${k}ø7`);
    } else if (chord_type === "altered") {
        target_chords = [`${target_key}7Alt`];
    } else {
        return target_key;
    }
    
    // Search through all 7sus4 mappings to find which key's phrase is usable on target_chord
    for (const [generation_key, chord_text] of Object.entries(window.KEY_CHORD_MAP["7sus4"])) {
        if (chord_text.includes("usable on ")) {
            const chords = chord_text.replace("usable on ", "").split(", ");
            if (target_chords.some(tc => chords.includes(tc))) {
                return generation_key;
            }
        }
    }
    
    // If not found, return the original key
    return target_key;
}

function find_7sus4_target_key_for_display(generation_key, chord_type) {
    /**Find which target key should be displayed given a generation key and chord type in random mode*/
    // Get the chord list for this generation key
    if (!(generation_key in window.KEY_CHORD_MAP["7sus4"])) {
        return generation_key;
    }
    
    const chord_text = window.KEY_CHORD_MAP["7sus4"][generation_key];
    if (!chord_text.includes("usable on ")) {
        return generation_key;
    }
    
    const chords = chord_text.replace("usable on ", "").split(", ");
    
    // Find the chord that matches our chord type
    for (const chord of chords) {
        if (chord_type === "minor" && chord.endsWith("m")) {
            return chord.slice(0, -1); // Remove 'm' suffix
        } else if (chord_type === "dominant" && chord.endsWith("7") && !chord.endsWith("ø7") && !chord.endsWith("Alt")) {
            return chord.slice(0, -1); // Remove '7' suffix
        } else if (chord_type === "half_dim" && chord.endsWith("ø7")) {
            return normalize_7sus4_half_dim_display_key(chord.slice(0, -2)); // Keep Eb/Bb names
        } else if (chord_type === "altered" && chord.endsWith("Alt")) {
            return chord.slice(0, -4); // Remove '7Alt' suffix
        }
    }
    
    // If no match found, return the generation key
    return generation_key;
}

// Add new mappings for specific 7sus4 chord types - EXACT MATCH TO PYTHON
window.KEY_CHORD_MAP["7sus4_minor"] = {};
window.KEY_CHORD_MAP["7sus4_dominant"] = {};
window.KEY_CHORD_MAP["7sus4_half_dim"] = {};
window.KEY_CHORD_MAP["7sus4_altered"] = {};

// Populate the new mappings - EXACT MATCH TO PYTHON
for (const key of Object.keys(window.KEY_CHORD_MAP["7sus4"])) {
    window.KEY_CHORD_MAP["7sus4_minor"][key] = get_7sus4_chord_display(key, "minor");
    window.KEY_CHORD_MAP["7sus4_dominant"][key] = get_7sus4_chord_display(key, "dominant");
    window.KEY_CHORD_MAP["7sus4_half_dim"][key] = get_7sus4_chord_display(key, "half_dim");
    window.KEY_CHORD_MAP["7sus4_altered"][key] = get_7sus4_chord_display(key, "altered");
}

// Random Cycler for 7sus4 chord types (from random_cycler.py)
class Random7sus4Cycler {
    constructor() {
        this.chord_types = ["7sus4_minor", "7sus4_dominant", "7sus4_half_dim"];
        this.current_round = [];
        this.current_index = 0;
        this.round_count = 0;
        this._start_new_round();
    }
    
    _start_new_round() {
        this.current_round = [...this.chord_types];
        this._shuffle(this.current_round);
        this.current_index = 0;
        this.round_count++;
        console.log(`Starting round ${this.round_count}: ${this.current_round.map(ct => ct.replace('7sus4_', ''))}`);
    }
    
    _shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }
    
    get_next_chord_type() {
        // If we've used all chord types in this round, start a new round
        if (this.current_index >= this.current_round.length) {
            this._start_new_round();
        }
        
        // Get the current chord type and advance the index
        const chord_type = this.current_round[this.current_index];
        this.current_index++;
        const chord_name = chord_type.replace('7sus4_', '');
        console.log(`Generated chord type: ${chord_name} (position ${this.current_index} of round ${this.round_count})`);
        return chord_type;
    }
}

// Random Cycler for keys
class RandomKeyCycler {
    constructor() {
        this.keys = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
        this.current_round = [];
        this.current_index = 0;
        this.round_count = 0;
        this._start_new_round();
    }
    
    _start_new_round() {
        this.current_round = [...this.keys];
        this._shuffle(this.current_round);
        this.current_index = 0;
        this.round_count++;
        console.log(`Starting key round ${this.round_count}: ${this.current_round}`);
    }
    
    _shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }
    
    get_next_key() {
        // If we've used all keys in this round, start a new round
        if (this.current_index >= this.current_round.length) {
            this._start_new_round();
        }
        
        // Get the current key and advance the index
        const key = this.current_round[this.current_index];
        this.current_index++;
        console.log(`Generated key: ${key} (position ${this.current_index} of round ${this.round_count})`);
        return key;
    }
}

// Global instances for the random cyclers
window.random_7sus4_cycler = new Random7sus4Cycler();
window.random_key_cycler = new RandomKeyCycler();

// Now make them available globally without window prefix
const random_7sus4_cycler = window.random_7sus4_cycler;
const random_key_cycler = window.random_key_cycler;

// Make KEYS globally accessible for browser environment
window.KEYS = KEYS;

// Initialize transposed cells when the page loads
if (typeof window !== 'undefined') {
    // Function to attempt initialization with retry logic
    function attemptInitialization() {
        console.log('Attempting initialization...');
        console.log('window.transposeNote type:', typeof window.transposeNote);
        console.log('window.transposeNote available:', window.transposeNote ? 'YES' : 'NO');
        
        if (typeof window.transposeNote === 'function') {
            console.log('transposeNote function available, initializing transposed cells...');
            initializeTransposedCells();
            console.log('Transposed cells initialized on page load');
        } else {
            console.log('transposeNote function not available yet, retrying in 200ms...');
            setTimeout(attemptInitialization, 200);
        }
    }
    
    // Wait for DOM to be ready and all scripts to be loaded
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            // Start attempting initialization
            attemptInitialization();
        });
    } else {
        // DOM is already loaded, start attempting initialization
        attemptInitialization();
    }
}

// Export everything for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        CELLS, CELLS2, MAJOR_CELLS, MAJOR_CELLS_LEFT, MAJOR_CELLS_RIGHT, MAJOR_RESOLUTION_CELLS, MINOR_B_CELLS, MINOR_C_CELLS,
        getMajorCellsForLeftPositions, getMajorCellsForRightPositions,
        TURNAROUND_CELLS_1, DFB, BASE_LONG_BIIICELLS,
        KEYS, PITCH_CLASSES_SHARP, PITCH_CLASSES_FLAT, FLAT_KEYS, KEY_CHORD_MAP, 
        get_7sus4_chord_display, find_7sus4_generation_key, find_7sus4_target_key_for_display,
        Random7sus4Cycler, RandomKeyCycler, random_7sus4_cycler, random_key_cycler,
        initializeTransposedCells, MAJOR_CELLS_down4
    };
}

// New BACKDOOR_RESOLUTION cells for short backdoor 25 phrases
// These replace MAJOR_RESOLUTION_CELLS_down5 for better backdoor-specific resolution patterns
window.BACKDOOR_RESOLUTION = [
    ["G4", "F4", "Bb4", "Ab4", "G4"],
    ["C4", "Ab3", "G3", "F3", "E3"],
    ["D4", "C4", "Ab3", "F3", "E3"],
    ["D4", "Eb4", "C4", "Ab3", "G3"],
    ["F4", "G4", "Ab4", "Bb4", "G4"],
    ["Ab3", "Bb3", "G3", "F3", "E3"],
    ["Bb3", "Ab3", "G3", "F3", "E3"],
    ["Bb3", "Ab3", "Eb3", "F3", "G3"],
    ["Bb3", "Ab3", "Eb3", "C3", "G3"],
    //["E4", "D4", "Db4", "D4", "G4"],
    ["E4", "C4", "Ab3", "E3", "B3"],
    ["Eb4", "C4", "Bb3", "Ab3", "G3"],
    ["Ab4", "C4", "Eb4", "E4", "G4"],
    //["Ab4", "C4", "B3", "C4", "G4"],
    ["Ab3", "Eb4", "C4", "Ab3", "G3"],
];

// Functions for 7sus4 chord display and key mapping are now included here - COMPLETE MATCH TO PYTHON
