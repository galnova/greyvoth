'use strict';
// Tiny chiptune sequencer: pulse lead, pulse arpeggio, triangle bass, noise drums.
// Each track is written as one bar per string: 16 sixteenth-note steps.
//   lead:   note (C5, Eb5, F#4), '-' hold previous note, '.' rest
//   chords: one chord per bar (Am, F, C7, Bb, F#m, Gsus4...), auto-arpeggiated and used for the bass
//   bass:   one bar rhythm: R root, F fifth, O octave, '.' rest
//   drums:  one bar: k kick, s snare, h hat, '.' none

const TRACKS = {
  // drippy, dubby sewer groove
  sewer: {
    bpm: 100, arpOct: 3, arpEvery: 2, leadVol: 0.04,
    chords: ['Am', 'Am', 'F', 'E', 'Am', 'Dm', 'F', 'E'],
    bass: 'R . . R . . O . R . . R . R F .',
    drums: 'k . . h s . . h k . k h s . . h',
    lead: [
      'A5 . . . C6 . . . E5 - - - . . D5 .',
      '. . A5 . . . G5 . E5 - - - - - - .',
      'F5 . . . A5 . . . C6 - - - B5 . A5 .',
      'G#5 - - - - - E5 . . . B4 . . . . .',
      'A5 . . . C6 . . . E6 - - - D6 . C6 .',
      'D6 - - - C6 . A5 . F5 - - - . . . .',
      'F5 . A5 . C6 . A5 . F5 . E5 . D5 . C5 .',
      'B4 - - - G#4 - - - E4 - - - . . . .',
    ],
  },
  // fast electronic arpeggios for the mainframe and the clone fight
  mainframe: {
    bpm: 150, arpOct: 4, arpEvery: 1, leadVol: 0.035,
    chords: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Bb', 'Gm', 'A'],
    bass: 'R O R O R O R O R O R O F O F O',
    drums: 'k h k h s h k h k h k h s h s s',
    lead: [
      'D5 F5 A5 D6 . A5 F5 D5 E5 F5 A5 E6 . A5 F5 E5',
      'D6 - - . Bb5 - - . F5 - D6 - C6 - Bb5 -',
      'C6 - E6 - G6 - E6 - C6 - G5 - E5 - G5 -',
      'A5 - C#6 - E6 - - - C#6 - A5 - E5 - C#5 -',
      'D5 F5 A5 D6 . A5 F5 D5 E5 F5 A5 E6 . A5 F5 E5',
      'D6 - - . Bb5 - - . F5 - D6 - C6 - Bb5 -',
      'G5 Bb5 D6 G6 . D6 Bb5 G5 A5 C6 E6 A6 . E6 C6 A5',
      'C#6 - - - E6 - - - A6 - - - - - - -',
    ],
  },
  // end credits: fast, loud, triumphant chiptune rock
  outro: {
    bpm: 164, arpOct: 4, arpEvery: 1, leadVol: 0.05,
    chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'B'],
    bass: 'R R R R O R R R R R R R F F O O',
    drums: 'k h s h k k s h k h s h k s s s',
    lead: [
      'E5 - E5 G5 - E5 B5 - A5 - G5 - E5 - D5 -',
      'E5 - - - G5 - C6 - B5 - G5 - E5 - - -',
      'D5 - G5 - B5 - D6 - C6 - B5 - G5 - A5 -',
      'F#5 - - - A5 - - - D6 - C#6 - A5 - F#5 -',
      'E6 - D6 - B5 - G5 - E5 - G5 - B5 - E6 -',
      'E6 - - - D6 - C6 - B5 - C6 - D6 - E6 -',
      'F#6 - E6 - D6 - A5 - F#5 - A5 - D6 - F#6 -',
      'D#6 - - - - - B5 - F#5 - B5 - D#6 - - -',
    ],
  },
  // slow heroic fanfare for the story crawls
  crawl: {
    bpm: 84, arpOct: 4, arpEvery: 2, leadVol: 0.05,
    chords: ['Bb', 'Gm', 'Eb', 'F', 'Bb', 'Gm', 'Cm', 'F'],
    bass: 'R . . . . . . . R . . . F . . .',
    drums: 'k . . . . . . . s . . . . . . .',
    lead: [
      'Bb4 - - - D5 - F5 - Bb5 - - - A5 - F5 -',
      'G5 - - - F5 - D5 - Eb5 - - - D5 - C5 -',
      'Eb5 - - - G5 - Bb5 - C6 - - - Bb5 - G5 -',
      'A5 - - - - - F5 - C5 - - - - - - -',
      'Bb4 - - - D5 - F5 - Bb5 - - - C6 - D6 -',
      'D6 - - - C6 - Bb5 - G5 - - - Bb5 - D6 -',
      'C6 - - - Bb5 - A5 - G5 - - - Eb5 - G5 -',
      'F5 - - - - - - - . . . . . . . .',
    ],
  },
  title: {
    bpm: 96, arpOct: 4, arpEvery: 2, leadVol: 0.045,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'E', 'E'],
    bass: 'R . . . . . . . R . . . O . . .',
    drums: 'k . . . . . h . k . . . . . h .',
    lead: [
      'A4 - - - C5 - - - E5 - - - D5 - C5 -',
      'C5 - - - A4 - - - F4 - - - G4 - A4 -',
      'G4 - - - E4 - - - G4 - - - C5 - - -',
      'B4 - - - D5 - - - B4 - G4 - - - - -',
      'A4 - - - C5 - - - E5 - - - A5 - G5 -',
      'F5 - - - E5 - - - C5 - - - A4 - - -',
      'G#4 - - - B4 - - - E5 - - - D5 - B4 -',
      'G#4 - - - - - - - . . . . . . . .',
    ],
  },
  office: {
    bpm: 128, arpOct: 4, arpEvery: 1, leadVol: 0.04,
    chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'],
    bass: 'R . R R . R O . R . R R . R F O',
    drums: 'k . h . s . h k k . h . s . h h',
    lead: [
      'C5 . E5 . G5 - E5 . A5 - G5 . E5 . D5 .',
      'C5 . E5 . A5 - G5 . E5 - - . C5 . D5 .',
      'F5 . E5 . D5 - C5 . A4 - C5 . D5 . F5 .',
      'G5 - - . F5 . E5 . D5 - - . B4 . D5 .',
      'C5 . E5 . G5 - E5 . C6 - B5 . A5 . G5 .',
      'A5 - G5 . E5 - C5 . E5 - G5 . A5 . C6 .',
      'A5 - - . G5 . F5 . E5 - D5 . C5 . D5 .',
      'B4 - D5 . G5 - - - . . G4 . B4 . D5 .',
    ],
  },
  server: {
    bpm: 140, arpOct: 4, arpEvery: 1, leadVol: 0.035,
    chords: ['Em', 'C', 'D', 'Bm', 'Em', 'C', 'Am', 'B'],
    bass: 'R R . R R . O . R R . R F . O R',
    drums: 'k . h k s . h . k . h k s . h s',
    lead: [
      'E5 - . E5 G5 - . B5 - . A5 - G5 . F#5 .',
      'E5 - - - . . G5 . C6 - B5 . G5 - E5 .',
      'F#5 - . F#5 A5 - . D6 - . C#6 - A5 . F#5 .',
      'D5 - - - F#5 - - - B5 - - - A5 - F#5 -',
      'E5 - . E5 G5 - . B5 - . A5 - G5 . F#5 .',
      'E5 - - - . . G5 . C6 - B5 . G5 - E5 .',
      'A5 - . A5 C6 - . E6 - . D6 - C6 . B5 .',
      'D#6 - - - B5 - - - F#5 - - - D#5 - B4 -',
    ],
  },
  boss: {
    bpm: 152, arpOct: 4, arpEvery: 1, leadVol: 0.04,
    chords: ['Cm', 'Cm', 'Ab', 'Bb', 'Cm', 'Cm', 'Fm', 'G'],
    bass: 'R R O R R R O R R R O R F F O O',
    drums: 'k h s h k k s h k h s h k k s s',
    lead: [
      'C5 C5 . C5 Eb5 . C5 . G5 - F5 . Eb5 . D5 .',
      'C5 C5 . C5 Eb5 . G5 . C6 - Bb5 . G5 . Eb5 .',
      'Ab5 - . Ab5 G5 - . F5 Eb5 - . C5 Eb5 . F5 .',
      'D5 - - - F5 - - - Bb5 - - - D6 - - -',
      'C5 C5 . C5 Eb5 . C5 . G5 - F5 . Eb5 . D5 .',
      'C5 C5 . C5 Eb5 . G5 . C6 - Bb5 . G5 . Eb5 .',
      'F5 - . Ab5 C6 - . Ab5 F5 - . C5 F5 . Ab5 .',
      'B5 - - - G5 - - - D5 - - - B4 - D5 -',
    ],
  },
};

const MUSIC = (() => {
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
                 dim: [0, 3, 6], sus4: [0, 5, 7], '5': [0, 7] };
  const midiOf = (name) => {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  };
  const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  const chordOf = (name) => {
    const m = /^([A-G])(#|b)?(.*)$/.exec(name);
    const root = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return { root, tones: QUAL[m[3]] || QUAL[''] };
  };

  let ac = null, out = null, pulse25 = null, noiseBuf = null, track = null, name = null;
  let step = 0, nextT = 0, timer = null, volume = 0.8, muted = false;

  function init(ctx) {
    if (ac) return;
    ac = ctx;
    out = ac.createGain();
    out.gain.value = volume;
    out.connect(ac.destination);
    // 25% duty pulse for the lead (the classic NES-ish timbre)
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) im[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * 0.25);
    pulse25 = ac.createPeriodicWave(re, im);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function tone(f, t, dur, type, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    if (type === 'pulse') o.setPeriodicWave(pulse25); else o.type = type;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function drum(kind, t) {
    if (kind === 'k') {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.16);
      return;
    }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    f.type = kind === 'h' ? 'highpass' : 'bandpass';
    f.frequency.value = kind === 'h' ? 7000 : 1800;
    const len = kind === 'h' ? 0.04 : 0.12;
    g.gain.setValueAtTime(kind === 'h' ? 0.05 : 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len);
  }

  function scheduleStep(t) {
    const tr = track, sd = 60 / tr.bpm / 4;
    const bar = Math.floor(step / 16) % tr.lead.length, s = step % 16;
    const chord = chordOf(tr.chords[bar % tr.chords.length]);
    // lead
    const toks = tr.lead[bar].trim().split(/\s+/);
    const tok = toks[s];
    if (tok && tok !== '-' && tok !== '.') {
      let len = 1;
      while (toks[s + len] === '-') len++;
      tone(freq(midiOf(tok)), t, sd * len * 0.95, 'pulse', tr.leadVol);
    }
    // arpeggio over the bar's chord
    if (s % tr.arpEvery === 0) {
      const i = (s / tr.arpEvery) % (chord.tones.length + 1);
      const semis = i < chord.tones.length ? chord.tones[i] : 12;
      tone(freq(12 * (tr.arpOct + 1) + chord.root + semis), t, sd * tr.arpEvery * 0.8, 'square', 0.018);
    }
    // bass
    const b = tr.bass.split(/\s+/)[s];
    if (b && b !== '.') {
      const semis = b === 'F' ? 7 : b === 'O' ? 12 : 0;
      tone(freq(12 * 3 + chord.root + semis), t, sd * 0.9, 'triangle', 0.13);
    }
    const dk = tr.drums.split(/\s+/)[s];
    if (dk && dk !== '.') drum(dk, t);
  }

  function tick() {
    if (!ac || !track) return;
    while (nextT < ac.currentTime + 0.12) {
      scheduleStep(nextT);
      nextT += 60 / track.bpm / 4;
      step++;
    }
  }

  return {
    init,
    play(trackName) {
      if (!ac || name === trackName) return;
      name = trackName;
      track = TRACKS[trackName] || null;
      step = 0;
      nextT = ac.currentTime + 0.05;
      if (!timer) timer = setInterval(tick, 25);
    },
    stop() { track = null; name = null; },
    setVolume(v) {
      volume = v;
      if (out && !muted) out.gain.value = volume;
    },
    toggleMute() {
      muted = !muted;
      if (out) out.gain.value = muted ? 0 : volume;
      return muted;
    },
    get muted() { return muted; },
    get current() { return name; },
  };
})();
