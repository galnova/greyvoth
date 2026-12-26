'use strict';
// All story text in one place. Crawl paragraphs are word-wrapped automatically;
// an empty string adds a blank line. Level intro crawls live in levels.js.

window.STORY = {
  opening: ['NOT SO LONG AGO, IN AN OFFICE PARK', 'NOT SO FAR AWAY....'],

  // Played if Thom falls to the AI Consultant.
  badEnding: {
    chapter: 'EPILOGUE',
    title: 'SORTA STUFF INC.',
    paras: [
      "The entire human workforce of Thom's company, Sorta Stuff Inc., was made redundant and released with no severance package.",
      'Thom was forced to stay on and press a button to keep the AI delivering for the rest of time.',
      '-- BAD ENDING --',
    ],
  },

  // Played after Thom defeats the AI Consultant and frees the CEO.
  goodEnding: {
    chapter: 'EPILOGUE',
    title: 'SORTA STUFF INC.',
    paras: [
      "The entire human workforce of Thom's company, Sorta Stuff Inc was doomed.",
      'But Thom managed to find a flaw in the core AI logic and got everyone re hired.',
      '-- GOOD ENDING --',
    ],
  },

  // Rescue scene after the boss: [speaker, line].
  rescue: [
    ['THOM', 'SIR! ARE YOU OKAY? I CAME ALL THIS WAY TO GIVE HR A LETTER.'],
    ['CEO', 'HR IS AN AI NOW, THOM. THEY ALL ARE. THEY TIED ME UP AT THE QUARTERLY REVIEW.'],
    ['THOM', 'WHEN THE CONSULTANT CRASHED I SAW IT. THERE IS A FLAW IN THE CORE AI LOGIC.'],
    ['CEO', "THEN LET'S USE IT. EVERYBODY GETS THEIR JOB BACK!"],
  ],

  // Credits roll after both endings. Each line is [style, text]; [] is a blank line.
  // Styles: 't' big title, 'h' small yellow heading, 'n' name.
  credits: [
    ['t', 'AI BORED MEETING'],
    [],
    ['h', 'CREATED BY'],
    ['n', 'KEITH JETER'],
    ['n', 'AKA GREYVOTH'],
    [],
    ['h', 'STORY AND GAME DESIGN'],
    ['n', 'KEITH JETER'],
    [],
    ['h', 'STARRING'],
    ['n', 'THOM'],
    [],
    ['h', 'WITH'],
    ['n', 'THE AI CONSULTANT'],
    ['n', 'THE CEO'],
    ['n', 'OFFICEBOT'],
    ['n', 'MANAGERBOT'],
    ['n', 'ASSISTANTBOT'],
    [],
    ['h', 'THANK YOU FOR PLAYING'],
  ],

  // Shown on its own after the credits.
  finalMessage: 'No AI can ever replace the human spirit.',
};
