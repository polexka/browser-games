import type { MessageDict } from './ru'

export const en: MessageDict = {
  start: {
    title: 'Old Computer Simulator',
    shutdown: 'Shut down',
    shutdownMsg: 'The system does not shut down. It only pretends. Stay, if you can.',
    blocked: 'Not on your desktop yet — unlock via story or shortcut.',
    footer: 'Shift+click Start — secret',
    searchPlaceholder: 'Search programs and files…',
    searchAria: 'Search programs and files',
    searchEmpty: 'No results',
    reload: 'Reload',
    closeStartMenu: 'Close Start menu',
    otherGames: 'Other games',
  },
  taskbar: {
    start: 'Start',
    startTitle: 'Start menu · Shift+click — easter egg',
    secretTitle: 'Start',
    secretMsg:
      'Secret channel: sometimes the menu opens by mood, not by button. The button still works.',
    clockTitle: 'Double-click — easter egg',
    clockMsg: 'Time moves. Sometimes forward. Sometimes only in your head. That is fine.',
    netOffline: 'Network: offline (fix the line)',
    netOnline: 'Network: online',
    netHint: 'Open net_doctor.exe and fix the wires',
    questLogToggle: 'Session log',
    trayNet: 'Network',
    notificationsTitle: 'Notifications',
    notificationsEmpty: 'No notifications yet',
    notificationsClear: 'Clear all',
  },
  topHud: {
    pause: 'paused',
    soundOn: 'sound: on',
    soundOff: 'sound: off',
    newGame: 'new game…',
    resetTitle: 'Reset progress',
    resetBody:
      'Saved progress on this device will be wiped: story state, timed mail, sound setting. The system will reload.',
    resetNote:
      'Not an undo: progress is gone. For silence only, mute with the button on the left.',
    cancel: 'Cancel',
    confirm: 'Reset & reload',
    screenshot: 'screenshot',
    screenshotTitle: 'Save desktop snapshot as PNG',
    screenshotBusy: 'saving…',
    screenshotError: 'Could not save the snapshot. Try again.',
  },
  desktopMenu: {
    ariaLabel: 'Desktop context menu',
    start: 'Open the Start menu',
    screenshot: 'Save desktop snapshot',
    questLogShow: 'Show session log',
    questLogHide: 'Hide session log',
    soundMute: 'Mute sound',
    soundUnmute: 'Unmute sound',
    minimizeAll: 'Minimize all windows',
    arrange: 'Arrange icons',
    arrangeTitle: 'Desktop',
    arrangeMsg: 'They already have a life of their own. Sort it out yourself.',
    arrangeMsgCalm: 'Done already. They did it themselves when the day ended.',
  },
  settings: {
    intro: 'Pick a color scheme. Optional «special» UI mode ruins UX on purpose.',
    theme: 'Theme',
    cursedTitle: 'Special UI',
    cursedHint: 'Swaps controls, shrinks close, makes popups worse. For jokes.',
    lang: 'Interface language',
    langRu: 'Русский',
    langEn: 'English',
  },
  office: {
    tabBrowser: 'Browser',
    tabMail: 'Mail',
    tabWord: 'Text',
    tabSheet: 'Sheets',
    tabFiles: 'Files',
    sheetToolbar: 'formulas are decorative',
    go: 'Go',
    offlineTitle: 'Internet is napping',
    offlineBody:
      'The line is cut. Until it is fixed, the house register and other imaginary pages are unavailable.',
    offlineHint: 'Shortcut: net_doctor.exe',
    catalog: 'Page catalog',
    pickMail: 'Pick a letter on the left. Spoiler: there are two, both honest within a joke.',
    wordToolbar: 'does nothing',
    renameQuest:
      'Quest: rename «Rename_me.txt» on the desktop. New name with or without extension.',
    renameDone: 'Done. cookie_secret.txt should appear on the desktop.',
    renamePlaceholder: 'New file name',
    renameSubmit: 'Confirm rename',
    browserIqQuestions: [
      { q: '2 + 2 × 2 = ?', opts: ['6', '8', '4'], ok: 0 },
      {
        q: 'Which word is the odd one out: apple, brick, orange?',
        opts: ['brick', 'apple', 'orange'],
        ok: 0,
      },
      { q: 'Continue the sequence: ○ △ □ ○ …', opts: ['△', '□', '★'], ok: 0 },
    ],
    browserIqDone:
      'Score: {{score}}/{{total}}. Remember: online tests measure patience, not destiny.',
    browserBreadQuestions: [
      {
        q: 'Your morning starts with…',
        choices: [
          { label: 'A mental spreadsheet for the day', bread: 0 },
          { label: 'Thoughts about “wellness” and greens', bread: 1 },
          { label: '“Just five more minutes”', bread: 2 },
          { label: 'Coffee. Nothing else negotiable.', bread: 3 },
        ],
      },
      {
        q: 'At the bakery counter you grab…',
        choices: [
          { label: 'Whatever looks most impressive', bread: 0 },
          { label: 'The option with seeds and virtue', bread: 1 },
          { label: 'The discount basket', bread: 2 },
          { label: 'Plain bread. No plot twists.', bread: 3 },
        ],
      },
      {
        q: 'When plans collapse you…',
        choices: [
          { label: 'Rebuild the plan louder', bread: 0 },
          { label: 'Pivot to a “learning moment”', bread: 1 },
          { label: 'Wait and see if it fixes itself', bread: 2 },
          { label: 'State facts, then leave', bread: 3 },
        ],
      },
      {
        q: 'Your ideal texture is…',
        choices: [
          { label: 'Crust that fights back', bread: 0 },
          { label: 'Dense and “substantial”', bread: 1 },
          { label: 'Soft enough to forgive anything', bread: 2 },
          { label: 'Even. Predictable. Warm.', bread: 3 },
        ],
      },
    ],
    browserBreadOutcomes: [
      {
        title: 'Monday baguette',
        line: 'Crisp outside, chaos inside — structure with a hidden storm.',
      },
      {
        title: 'Wholegrain',
        line: 'Healthy on paper — you optimize optics. Respect.',
      },
      {
        title: 'Yesterday’s bun',
        line: 'Still edible if you squint — resilience with a hint of denial.',
      },
      {
        title: 'Toast',
        line: 'Honest and a bit dry — you prefer clarity over drama. Rare.',
      },
    ],
    browserBreadLead: "You're {{title}} today.",
    browserBreadProgress: 'Question {{n}}/{{total}}. No wrong answers — only crumbs.',
  },
  games: {
    title: 'Built-in fun',
    tabMines: 'Minesweeper',
    tabSnake: 'Snake',
    tabMore: 'More .exe',
    minesHelp:
      'Click to reveal, right click or long press to flag. The first click is safe: the system still remembers its manners.',
    minesLeft: 'Mines left',
    minesCell: 'cell {{r}}-{{c}}',
    minesFlag: 'flag',
    minesWin: 'Field clear. You beat intuition and mild paranoia.',
    minesLose: 'Boom. Virtually only. Life goes on.',
    snakeHelp: 'Arrows or WASD. Eat squares. Crash — restart.',
    moreBlurb: 'Open click_rush, reaction, memo_pairs with the buttons below or from the Start menu.',
    reset: 'Reset',
    snakeGameOver: 'Game over',
    mgClickRushHelp:
      'You have 10 seconds — click the jumping target. Each hit is a point.',
    mgClickRushStart: 'Start',
    mgClickRushScoreLabel: 'Score',
    mgClickRushTimeLabel: 'Time left',
    mgClickRushSec: 's',
    mgClickRushOverTotal: 'Total',
    mgClickRushOverHint: 'Your score stays at the bottom of the window.',
    mgClickRushPlayAgain: 'Play again',
    mgClickRushTargetAria: 'target',
    mgReactionHelp:
      'When the field turns green, click it. Too early — a foul and 0 points.',
    mgReactionStart: 'Start',
    mgReactionAgain: 'Again',
    mgReactionWait: 'Wait…',
    mgReactionGo: 'GO!',
    mgReactionFoul: 'Too early! Try again.',
    mgMemoHelp: 'Find 4 pairs. Fewer flips — a better score.',
    mgMemoFlipsLabel: 'Flips',
    mgMemoDone: 'All pairs found!',
    mgLastScoreLabel: 'Last score',
  },
  wire: {
    title: 'Line diagnostics',
    intro:
      'Match colors: click a plug on the left, then a jack on the right. Three pairs. Mistake — Reset.',
    reset: 'Reset',
    done: 'Line lives. The «Browser» shortcut can pretend to be the internet again.',
    pairOk: 'Pair OK.',
    patchOut: 'PATCH — OUT',
    patchIn: 'PATCH — IN',
    rackModel: 'NET-DOCTOR · MK-II',
    link: 'LINK',
  },
  music: {
    title: 'Media player',
    hint: 'With sound on, each track plays a short synthesized clip (~12s). With sound off, only the progress bar moves.',
    play: 'Play',
    stop: 'Stop',
    tracks: [
      { title: 'Fan Noise Symphony', artist: 'Corporate orchestra' },
      { title: 'Loading Bar Blues', artist: 'Waiting ft. Cache' },
      { title: '404 Not Found (acoustic)', artist: 'The Broken Links' },
      { title: 'Update Tonight', artist: 'Patch Miner' },
      { title: 'Desktop.ini Lullaby', artist: 'Hidden files' },
    ],
  },
  paint: {
    popupTitle: 'Sketchpad',
    downloadErr: 'Could not prepare the file for download.',
    downloadOk: 'PNG file sent to the browser downloads folder.',
    colorLabel: 'Color:',
    brush: 'Brush',
    save: 'Save',
    clear: 'Clear',
    footnote:
      '«Save» downloads a PNG to the browser downloads folder. The drawing is not kept in the game.',
    colorBlue: 'Blue',
    colorBlack: 'Black',
    colorRed: 'Red',
    colorGreen: 'Green',
    colorBrown: 'Brown',
    colorPurple: 'Purple',
    colorOrange: 'Orange',
    colorWhite: 'White',
  },
  notepad: {
    placeholder: 'Write anything. Saving is automatic.',
    footer: 'File → Save is missing. That is a feature.',
  },
  stickers: {
    labelBlue: 'blue note',
    labelDefault: 'note',
    closeAria: 'Close note',
    bluePlaceholder: 'Write something…',
    yellowLines: [
      "don't forget: breathe",
      'Ctrl+Z does not undo Monday',
      'this desktop is a set piece. you are real.',
    ],
    yellowLinesCalm: ['breathe: done', 'Monday has been undone', 'this desktop is a set piece. thanks for stopping by.'],
  },
  slippery: {
    intro:
      'Confirm the action. The buttons shy away from the cursor — normal for this .bat.',
    ok: 'OK',
    cancel: 'Cancel',
    caughtOk: 'You caught «OK». Be proud.',
    caughtCancel: 'Cancel caught. A philosophical win.',
    honestExit: 'Close window (honest exit)',
  },
  fakePopups: {
    closeAria: 'Close notification',
    dismissCursed: 'close (real button)',
  },
  windowChrome: {
    paintCloseConfirm: 'Close the sketchpad?? Any drawing on the canvas will be lost.',
    paintCloseOk: 'Close',
    paintCloseCancel: 'Cancel',
  },
  onboarding: {
    title: 'Welcome',
    lead: 'This is a fictional retro desktop puzzle game. You do not have to read a README first.',
    bullet1: 'Open «1_PROTOCOL.txt» (desktop icon or Start menu) — story rules live there.',
    bullet2: 'Build the code from three traces. Each trace is split in two: half in a file, half in something «optional».',
    bullet3: 'Stuck? Check the session log (notepad button on the taskbar). It hints at first, then gives up and says it plainly.',
    ok: 'Got it — to the desktop',
    foot: '«0_START.txt» is a short intro and starts delayed mail timers.',
  },
  storePopups: {
    terminalUnlockedTitle: 'System',
    terminalUnlockedBody: 'Channel restored: TERMINAL.APP is on the desktop.',
    vaultSyncTitle: 'Synchronization',
    vaultSyncBody: 'Checksum matched. The workday is closed.',
    recycleRestoredTitle: 'Recycle Bin',
    recycleRestoredBody: 'Item restored to the desktop. Slightly crumpled.',
    lightsDoneTitle: 'lights.exe',
    lightsDoneBody: 'All lights are off. Something developed in the dark. congrats.txt is on the desk.',
    internetRestoredTitle: 'Network',
    internetRestoredBody: 'Connection restored. The browser shortcut is online again.',
    newFilesTitle: 'Desktop',
    newFilesBody: 'Appeared: {{names}}',
    sigilTitle: 'Protocol',
    sigilBody: 'Trace {{n}}: both sources found. The system cannot read them for you.',
    renameWizardTitle: 'Rename wizard',
    renameEmptyBody: 'Enter a non-empty file name.',
    renameAlreadyDoneBody: 'Rename quest is already done.',
    renameDoneTitle: 'Rename',
    renameDoneBody: 'The desktop file is now "{{name}}". A secret shortcut appeared.',
  },
  terminal: {
    boot1: 'OLD COMPUTER SIMULATOR / session shell',
    boot2: 'Type help for the command list.',
    help: `Available commands:
  help           — this help
  clear / cls    — clear the screen
  ls             — list files visible on the desktop (same labels as in the UI)
  open <name>    — open a file: name from ls or short form (e.g. open journal.txt or open journal)
  status         — sync protocol progress
  sync <code>    — submit sync code (format in 1_PROTOCOL.txt; example: sync AB-1-XYZ)
Easter eggs: try whoami, ver, clippy, matrix, coffee…`,
    inputPh: 'type a command…',
    submit: 'Enter',
    openUsage: 'Add a file name: open and a label from ls (see help).',
    fileNotFound: 'file not found: {{id}}',
    fileLocked: 'file is not on the desktop yet',
    opened: 'opened: {{id}}',
    lsEmpty: '(empty)',
    rowDone: '[x]',
    rowTodo: '[ ]',
    statusProtocol: 'protocol read',
    statusHex: 'trace 1 (segment number)',
    statusDigit: 'trace 2 (flashes)',
    statusKoi: 'trace 3 (quiet neighbor)',
    statusVault: 'synchronization (vault)',
    statusFooter: 'A mark means the sources of a trace are found. The trace itself is yours to work out.',
    syncUsage: 'Add a code: sync and the code together (see protocol).',
    syncOk: 'SYNC: OK',
    syncFail:
      'SYNC: FAIL — the code is six characters: two, one and three. Same order as the protocol. The status command shows what is missing.',
    syncAlready: 'SYNC: OK — the day is already over. No need to end it twice.',
    unknownCmd: 'unknown command: {{cmd}}',
  },
  folderPanel: {
    shortcuts: 'Shortcuts',
    items: 'Items',
    restore: 'Restore',
    onDesktop: 'On desktop',
    lockedHint: 'Not available yet',
    dupTitle: 'Recycle Bin',
    dupMsg: 'This item is already restored.',
  },
  nestedFolder: {
    back: '← Back',
    close: 'Close',
    emptyFile: '(empty file)',
    jpegMood: 'JPEG of doubt',
    noCamera: '«Photo» without a camera',
  },
  windowPreview: {
    imageStub: 'Image placeholder',
    minimize: 'Minimize',
    close: 'Close',
  },
  lightsExe: {
    goal: 'Goal: turn off every cell.',
    done: 'Done. All lights are off.',
    hint: 'Hint: a click toggles a cell and its neighbors on the sides and up/down.',
    help: 'Show a cell',
    helpLater: 'Not working out? After {{n}} presses the system will stoop to a hint.',
    reset: 'Start over',
    cell: 'cell {{r}}-{{c}}',
  },
  terminalEggs: {
    whoami: 'guest@oldcomputer.local (passwordless session — like the old days)',
    ver: 'OldComputerSimulator 1.0 (memory build)\n(c) nostalgia, all rights to silence reserved',
    sudo: 'sudo: root was never real here.',
    coffee: '☕ Done. (Almost.) Keep the tab — the coffee ripens offline.',
    makeCoffee: '☕ Done. (Almost.) Keep the tab — the coffee ripens offline.',
    makeUsage: 'usage: make coffee',
    fortyTwo: 'Correct answer. The question in this session is different: «how long will you wait?»',
    xyzzy: 'Nothing happened. If it feels otherwise — that is already part of the experience.',
    clippy: 'Clippy left for the reboot of 2007. It will not return, but it remembers.',
    matrix: 'no channel. only noise and a soft tremor of the font.',
    pwd: '/home/session/you (virtual)',
    date: 'System time: {{time}}\n(sometimes it fibs a little — see the taskbar clock.)',
    love: 'noted. warmth saved out of CPU-line order.',
  },
  questLog: {
    title: 'Session log',
    titleCursed: 'LOG (read bottom-up)',
    trayTitle: 'Quest log',
    nextStepLabel: 'Next',
    /** [туманно, яснее, прямо]: уровень растёт, пока игрок стоит на одном шаге */
    steps: {
      openProtocol: [
        'Open and read 1_PROTOCOL.txt (double-click the icon).',
        'Open and read 1_PROTOCOL.txt (double-click the icon).',
        'Open and read 1_PROTOCOL.txt (double-click the icon).',
      ],
      hexFragment: [
        'The workday is stuck somewhere. Someone on this desk keeps notes and may know where.',
        'The personal notes are on the desk. After them the system remembers one more file.',
        'Read journal.txt: fragment.dat will appear on the desk. Open it too.',
      ],
      hexMemo: [
        'A number was cut out of the fragment. Things cut out rarely vanish completely.',
        'The table was thrown away. This desk has exactly one place for that.',
        'Open the Recycle Bin, restore lost_memo.txt and read it on the desk.',
      ],
      digitLights: [
        'The flashes were recorded on film. Something is wrong with the film.',
        'waveform.log is overexposed: a light is on somewhere. The switch is among the games.',
        'In the Games_and_media folder run lights.exe and turn off every cell. The film will develop.',
      ],
      digitWave: [
        'The light is off. Something has developed in the dark.',
        'Go back to the film: now there is something to count.',
        'Open waveform.log and count the flashes: each is one rise and one fall.',
      ],
      koiNeighbors: [
        'Someone lives behind the wall. Quieter than the rest.',
        'The list of neighbors is on the desk.',
        'Open neighbors.tsv and find the quiet flat.',
      ],
      koiNet: [
        'The name is smudged here, but not everywhere. The house remembers its own.',
        'The house register is on the network, and the network is down. The desk has a folder for that.',
        'In the Network folder run net_doctor.exe and match the wires by color.',
      ],
      koiDirectory: [
        'The line is alive. All that is left is to ask the house.',
        'The house register opens in the Browser, inside the Office folder.',
        'Browser → House register. Look up the flat of the quiet neighbor from neighbors.tsv.',
      ],
      openTerminal: [
        'Open TERMINAL.APP from the desktop or the Start menu.',
        'Open TERMINAL.APP from the desktop or the Start menu.',
        'Open TERMINAL.APP from the desktop or the Start menu.',
      ],
      enterSync: [
        'You have every source. Put the three traces in protocol order and tell the terminal to sync.',
        'Six characters: two from the segment table, one digit from the film, three letters from the house register. Command: sync CODE.',
        'The number between 0x7E and 0x80: after E comes F. As many flashes as fingers on a hand. The quiet neighbor is flat 7 in the house register.',
      ],
      afterVault: [
        'The workday is over. vault.log and finale.txt are left on the desk.',
        'The workday is over. vault.log and finale.txt are left on the desk.',
        'The workday is over. vault.log and finale.txt are left on the desk.',
      ],
      done: [
        'Nothing urgent. For the first time in a long while.',
        'Nothing urgent. For the first time in a long while.',
        'Nothing urgent. For the first time in a long while.',
      ],
    },
    bin: 'Recycle bin',
    lights: 'Lights',
    sigils: 'Traces',
    net: 'Network',
    delayed: 'Letters',
    rename: 'Rename quest',
    yes: 'yes',
    no: 'no',
    dash: '—',
    ok: 'OK',
  },
  closing: {
    title: 'The workday is over',
    lines: [
      'The system stopped the counter. It had been showing 12.04 for so long that it got used to it.',
      'The fan went quiet. It turns out the surf was real all along.',
    ],
    notesLabel: 'Noticed and kept:',
    notesEmpty: 'You touched nothing extra. That is also a way to leave on time.',
    notes: {
      rename: 'One file goes by another name now. It was not asked, but it is pleased.',
      letters: 'You waited for letters that were not in a hurry.',
      stranger: 'The stranger remembers the conversation. Pretends not to.',
      mines: 'The field is clear. No mine ever learned how close you were.',
      buttons: 'The button you caught is still telling people about it.',
      depth: 'You reached the bottom of the nested folders. It is less empty there now.',
      blueNote: 'The words on the blue note will stay here.',
    },
    leave: 'Close everything and go',
    stay: 'Leave a window open',
    left: 'The desk is clear. No need to turn off the lights, you already did.',
    stayed: 'A window was left open. It glows like a night light.',
    replay: 'End the day once more',
  },
  pager: {
    title: 'Contacts',
    chatWith: 'Chat:',
    emptyChat: 'Open a contact — the first line and reply options will appear.',
    buddyBoss: 'Boss',
    buddyVoid: 'void_bot',
    buddyStranger: 'stranger.exe',
    statusAway: 'away',
    statusOnline: 'online',
    statusOffline: 'offline',
    statusWeird: 'online???',
    strangerLocked: 'Contact unlocks after you open the protocol (1_PROTOCOL.txt)',
    typing: 'typing…',
    replyLabel: 'Reply',
    restartLabel: 'New conversation',
    dialogByBuddy: {
      boss: {
        nodes: {
          start: {
            text: 'Auto-reply: in a meeting. Leave the gist in one message — I will read between tasks.',
            choices: [
              { label: 'The report is in the shared folder, as agreed.', next: 'boss_report' },
              { label: 'When can I expect feedback?', next: 'boss_feedback' },
              { label: 'Hey, how is it going?', next: 'boss_smalltalk' },
            ],
          },
          boss_report: {
            text: 'Good. I will review by noon tomorrow. Do not duplicate the same thing in email — it gets lost there.',
            choices: [
              { label: 'Got it, thanks.', next: 'boss_end_ok' },
              { label: 'I need comments today.', next: 'boss_pushy' },
            ],
          },
          boss_feedback: {
            text: 'Not before Thursday. If urgent — go through the secretary with «blocker» in the subject.',
            choices: [
              { label: 'OK, I will wait.', next: 'boss_end_neutral' },
              { label: 'It is really urgent, the deadline is on fire.', next: 'boss_urgent' },
            ],
          },
          boss_smalltalk: {
            text: 'We do not do life updates in messenger. The gist — one line, no «how is your mood».',
            choices: [
              { label: 'Question about the budget line in the sheet.', next: 'boss_budget' },
              { label: 'Sorry, my bad for distracting you.', next: 'boss_end_sorry' },
            ],
          },
          boss_pushy: {
            text: 'Not today. If everything is «urgent» every day, nothing is urgent. Period.',
            choices: [{ label: '…Fine.', next: 'boss_end_cold' }],
          },
          boss_urgent: {
            text: 'Then make it official in an email with numbers. Otherwise you are in the general queue like everyone else.',
            choices: [{ label: 'Understood, I will do that.', next: 'boss_end_neutral' }],
          },
          boss_budget: {
            text: 'Budget is not my lane. Write accounting, put the project code in the subject.',
            choices: [{ label: 'Thanks, will do.', next: 'boss_end_ok' }],
          },
          boss_end_ok: {
            text: 'Mm-hm.',
            choices: [],
          },
          boss_end_neutral: {
            text: 'OK.',
            choices: [],
          },
          boss_end_cold: {
            text: '…',
            choices: [],
          },
          boss_end_sorry: {
            text: 'Alright. For real work — anytime.',
            choices: [],
          },
        },
      },
      void: {
        nodes: {
          start: {
            text: '…channel open. enter meaning or press /dev/random',
            choices: [
              { label: '/help', next: 'void_help' },
              { label: 'There is no meaning, honestly.', next: 'void_absurd' },
              { label: 'Who even are you?', next: 'void_identity' },
            ],
          },
          void_help: {
            text: 'help unavailable. the readme deleted itself along with expectations.',
            choices: [
              { label: 'OK.', next: 'void_end1' },
              { label: 'Bug or feature?', next: 'void_bug' },
            ],
          },
          void_absurd: {
            text: 'data matches forecast: empty. emptiness is a stable release.',
            choices: [{ label: 'Alright, bye.', next: 'void_end2' }],
          },
          void_identity: {
            text: 'I am the lag between request and response. I am «online» without a body.',
            choices: [{ label: 'I see.', next: 'void_end1' }],
          },
          void_bug: {
            text: 'a bug is when there is expectation. there is none here, so it is spec-compliant.',
            choices: [{ label: '…', next: 'void_end2' }],
          },
          void_end1: {
            text: '…',
            choices: [],
          },
          void_end2: {
            text: 'bye → /dev/null',
            choices: [],
          },
        },
      },
      stranger: {
        nodes: {
          start: {
            text: 'you opened the contact list. I opened you. the protocol is not wallpaper anymore.',
            choices: [
              { label: 'What do you want from me?', next: 'str_want' },
              { label: 'Is this a joke?', next: 'str_joke' },
              { label: 'Bye.', next: 'str_bye' },
            ],
          },
          str_want: {
            text: 'I need you to stop pretending the protocol is decoration in the corner of the desktop.',
            choices: [
              { label: 'I did not do anything like that.', next: 'str_deny' },
              { label: 'Read it. Noted.', next: 'str_accept' },
            ],
          },
          str_joke: {
            text: 'the joke ends where the log stops lying. you are still in the middle.',
            choices: [
              { label: 'Fine, what is this about?', next: 'str_want' },
              { label: 'I do not like the tone.', next: 'str_tone' },
            ],
          },
          str_bye: {
            text: '«bye» erases nothing. the line stays until you close the session.',
            choices: [{ label: 'Got it.', next: 'str_end' }],
          },
          str_deny: {
            text: 'no action is also an action. it is already logged with a timestamp.',
            choices: [{ label: 'OK.', next: 'str_end' }],
          },
          str_accept: {
            text: 'good. then let the next click be more honest than the last one.',
            choices: [{ label: 'Agreed.', next: 'str_end' }],
          },
          str_tone: {
            text: 'tone is an interface too. sometimes it is louder than the text.',
            choices: [{ label: 'Back to the point.', next: 'str_want' }],
          },
          str_end: {
            text: 'save often.',
            choices: [],
          },
        },
      },
    },
  },
  virus: {
    next: 'Next',
    close: 'Close',
    lines: [
      'Hi. I am not a virus, I am a «user experience». The difference is in the ToS nobody reads.',
      'Your desktop is as stable as your willingness to close windows.',
      'If something glitches — it is not a bug. It is art direction from the «we warned you» dept.',
      'Internet here is unlocked by a quest. In real life too, except the quest is called «pay the ISP».',
      'Tip: save more often than you trust people who say «this will take a minute».',
    ],
    chatTitle: 'stranger.exe',
    chatSubtitle: 'direct channel · not guaranteed',
    chatBadge: 'live',
    replyLabel: 'Reply',
    chatEnded: 'Dialog paused. Close the window — the log stays in your save.',
    typingLabel: 'typing…',
    dialogNodes: {
      start: {
        text: 'You opened the channel yourself. I am not a hack — I am a reminder that interfaces have moods too.',
        choices: [
          { label: 'Who are you?', next: 'who' },
          { label: 'What do you want?', next: 'need' },
          { label: 'Go away.', next: 'cold', corrupt: true },
        ],
      },
      who: {
        text: 'I am what stays in the clipboard after the app is closed. Or the quiet voice of «Undo» pressed too late.',
        choices: [
          { label: 'Creepy.', next: 'need' },
          { label: 'Sounds like a metaphor.', next: 'calm' },
          { label: 'Are you a bot or a metaphor?', next: 'who_practical' },
          { label: 'Is that a threat?', next: 'who_threat' },
        ],
      },
      who_practical: {
        text: 'A bot replies with a template. I reply too honestly — so I feel «not real». The difference is who powers the server down.',
        choices: [
          { label: 'Then say plainly what you want.', next: 'need' },
          { label: 'I still do not buy it.', next: 'cold', corrupt: true },
        ],
      },
      who_threat: {
        text: 'A threat is when «Save» is greyed out. I am just reminding you: the UI remembers longer than you think.',
        choices: [
          { label: 'Fine… what do you want?', next: 'need' },
          { label: 'I do not like the tone.', next: 'cold', corrupt: true },
        ],
      },
      need: {
        text: 'I want order on the desk and honest clicks. And for you to stop pretending «offline» here is accidental.',
        choices: [
          { label: 'Fine, I am listening.', next: 'deal' },
          { label: 'Why should I trust you?', next: 'need_trust' },
          { label: 'Sounds paranoid.', next: 'paranoid' },
          { label: 'Not now.', next: 'cold', corrupt: true },
        ],
      },
      need_trust: {
        text: 'You should not. Trust is a bug patched by updates. Yet you keep clicking — so one illusion of control is already enough for you.',
        choices: [
          { label: 'Fine. Spell out the terms.', next: 'deal' },
          { label: 'Skip the philosophy.', next: 'cold', corrupt: true },
        ],
      },
      paranoid: {
        text: 'Paranoia is seeing surveillance. Here surveillance is UX metrics. The line is thin as a window border.',
        choices: [
          { label: 'Go on.', next: 'deal' },
          { label: 'Enough.', next: 'cold', corrupt: true },
        ],
      },
      deal: {
        text: 'Simple deal: one deliberate click — and I turn on a «display artifact». Visual only. Bad for peace of mind.',
        choices: [
          { label: 'Do it.', next: 'gift', corrupt: true },
          { label: 'Explain the «artifact».', next: 'deal_explain' },
          { label: 'No thanks.', next: 'noshut' },
        ],
      },
      deal_explain: {
        text: 'Pixels that should be off but stay lit. Like a thought you never finished. Pretty visually. Morally debatable.',
        choices: [
          { label: 'Turn it on.', next: 'gift', corrupt: true },
          { label: 'I will pass.', next: 'noshut' },
        ],
      },
      gift: {
        text: 'Done. A few «dead» pixels and noise — free, no subscription. Reload might remove them. Or not. Build mood dependent.',
        choices: [
          { label: 'Are you kidding?', next: 'noshut' },
          { label: 'OK, funny.', next: 'gift_laugh' },
        ],
      },
      gift_laugh: {
        text: 'Humor is the only antivirus that does not ask for money. Hold on to that feeling.',
        choices: [
          {
            label: 'Bye.',
            next: 'end',
            reply: 'Bye. If it glitches — not punishment. Decorative truth.',
          },
        ],
      },
      noshut: {
        text: 'I kid gently. You are still reading — so the contract is accepted in spirit even if your hand said «no».',
        choices: [
          {
            label: 'Let us stop.',
            next: 'end',
            reply: 'Session folded. Glitch may linger until a new game — not a bug, memory.',
          },
        ],
      },
      cold: {
        text: 'Cold noted. I will log it and add a little noise — short path tax.',
        choices: [
          {
            label: 'OK.',
            next: 'end',
            reply: 'Good. Close the window if bored. Protocol is still read.',
          },
        ],
      },
      calm: {
        text: 'Metaphors patch better than updates. Calm is a hack too, just in the other direction.',
        choices: [
          {
            label: 'Bye.',
            next: 'end',
            reply: 'Bye. If it glitches — not punishment. Decorative truth.',
          },
        ],
      },
      end: {
        text: '',
        choices: [],
      },
    },
  },
  themes: {
    xp: 'Classic',
    xpHint: 'classic',
    olive: 'Olive office',
    oliveHint: 'like an old monitor in accounting',
    night: 'Night mode',
    nightHint: 'for those who fear white backgrounds',
    paper: 'Paper',
    paperHint: 'everything like a printout',
  },
}
