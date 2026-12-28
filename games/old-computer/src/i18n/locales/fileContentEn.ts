/** Английские тексты файлов и описаний папок (основная сюжетная линия и ярлыки). */
export const FILE_CONTENT_EN: Record<string, string> = {
  readme: `Short version: Old Computer Simulator is not an OS — it is a desktop puzzle game.

The main thing is 1_PROTOCOL.txt (icon on the desk). It says what to look for. It does not say where: the protocol was written by people in a hurry.

Everything else on the desk pretends to be a trifle: the bin, the lights, the broken network. Trifles here are usually right.

After you open this file once, mail and logs will start arriving with a delay — the session likes quiet.`,

  protocol: `MEMORY SYNCHRONIZATION PROTOCOL (draft)

Goal: finish a «workday» that never ended.

The code is made of three traces, in the same order as listed here:
1) the number of the segment where the workday got stuck (two characters, after 0x)
2) the number of flashes on the film (one digit)
3) the abbreviation of the quiet neighbor (three letters)

The system never keeps a whole trace in one place: half is in a file, half is somewhere nobody looks. This used to be a security policy. Now it is just a habit.

When the sources of all three traces are found, TERMINAL.APP will appear on the desk. Command:
  sync <CODE>
With or without hyphens — the system forgives format, not inattention.

Optional, but this desk notices: renamed files, late letters, conversations with strangers.

Reset session: «new game…» in the top-right corner (with confirmation).`,

  journal: `12.04 — quiet. The fan hums like distant surf.

I leave notes here because «My Documents» feels more honest than people.

Today I cut one table out of the dump and threw it away. I did not want anyone to see the number where everything stopped. The dump itself I left on the desk: without the table it proves nothing.

If you are reading this, the desk has assembled again. Do not fear the tremor: it is not an error, it is a reminder.

P.S. If the protocol feels frighteningly official — it is a mask. Under the mask someone is usually bored.`,

  system_cfg: `[shell]
theme=classic
transparency=0

[memory]
checksum=??????
note=do not open fragment.dat until you are ready to hear the echo

[telemetry]
hint=sometimes the answer is not in the text but in the rhythm: how often the screen «breathes»`,

  waveform: `FILM: flash recording
STATE: developed

  /\\    /\\       /\\    /\\    /\\
 /  \\  /  \\     /  \\  /  \\  /  \\
/    \\/    \\___/    \\/    \\/    \\

A flash is one full rise and one full fall.
The flat stretch between them is a pause. Pauses do not count.

The operator left the total blank. The operator went home. The film did not.

// recording over, noise continues`,

  neighbors: `#\tflat\tname\tnote
01\t12\tIvanov\tfootsteps in the hallway
02\t7\t▒▒▒▒▒\tquiet. Not a sound since 12.04
03\t3\tSmirnov\toften turns off the lights

The name in row 02 was smudged at the tenant's request. Or instead of one.

Abbreviations are not listed here: they are only in the house register, and the house register has moved to the network.`,

  fragment: `MEMORY DUMP, fragment

state:      workday, not finished
segment:    0x▒▒
reason:     number cut out together with the segment table
table:      deleted by user

Deleted things do not vanish. They lie where they were thrown and wait for someone to come back.

// SEGMENT: userland dreams // stack trace truncated
// KERNEL WHISPERS: you were here before`,

  memory_log: `Memory file #004

We do not store your secrets. We store traces of how you looked at the screen when it was lonely.

Sometimes «delete» means «move to shadow». Sometimes an «empty desktop» is the loudest signal.

— system voice, very quiet`,

  delayed_mail: `From: no-reply@local.session
To: you@desktop.local
Subject: a letter that was not in a hurry

Body:

«I walked toward you for 90 seconds. That is little for a human and a lot for waiting.

If you are still here — thank you. Memory likes people who do not close the window right after opening it.»`,

  deep_scan: `DEEP SCAN (~4 minutes of presence)

Observation A: icons «breathe» slightly — that is normal.
Observation B: the Recycle Bin sometimes holds things you do not remember.
Observation C: the sync protocol is not a threat. It is an instruction in care.

If you reached this file, you already gave the session a piece of real time.`,

  visitor: `[visitor]
mood=calm
intent=observation

[message]
text=You stayed long enough to become a «guest», not a «click».
text=That is rare. Keep that feeling — it helps outside the game, too.`,

  drift_letter: `A letter that drifted for twelve minutes

Sometimes the story is not a riddle but distance.

If you are reading this, you really lived on the desk: opened, waited, came back. That is the «game» as I need it to be.

The final secret is modest: synchronization is not about the code. The code is an excuse. It is about looking closely at junk, logs, the bin, the lights.

— remainder of a process`,

  terminal_app: 'Session console. Type help.',

  vault: `SYNCHRONIZATION: OK

Segments aligned. The workday has been closed, retroactively.

What follows is not a reward but a place:
you can close everything and leave, or keep a window open like a night light.

For a «soft ending» — open end.txt.
For the post-code ending — open finale.txt.`,

  finale: `ENDING (after synchronization)

The workday is over. Not on time, but over.

You did it not «correctly» but for real: read, compared, went back for what was thrown away, turned off lights other people left on.

That is what a small victory over hurry looks like.

If you want to live it again — the «new game…» button in the corner clears the save.`,


  system_settings: 'Desktop theme and «special» interface mode.',

  notepad_app: 'Simple notepad. Text persists between sessions.',

  paint: 'Draw with the mouse. Palette colors; the drawing is saved with the game (Save writes straight into the save file).',

  games_hub: 'Like the old «Games» menu: Minesweeper, Snake, and quick access to .exe files.',

  media_player: 'Playlist with procedural synthesized sound. Turn sound on in the panel — otherwise only the progress bar moves.',

  net_doctor: 'Line diagnostics: match the colors. After success the «Browser» shortcut is «online» again.',

  mg_click_rush: '10 seconds — click the target. Each hit is a point.',

  mg_reaction: 'Reaction test: when it turns green — click immediately. The faster, the higher the score.',

  mg_memo: 'Memory: 4 pairs. Fewer flips — higher score.',

  office_suite: 'Word and spreadsheets in one window. Open from the «Office» folder on the desk.',

  desk_office: 'Browser, mail, office suite, and the rename wizard.',

  desk_fun: 'Games, minigames, lights, Paint, and the player.',

  desk_net: 'Fix the line, «chat», and a strange guest after the protocol.',

  app_browser: 'Local browser without internet until you repair net_doctor.exe. Page catalog and quizzes.',

  app_mail: 'Inbox without SMTP: two letters and silence.',

  app_pager: 'Contacts and short lines. stranger.exe in the list after you open the protocol.',

  rename_wizard: 'Rename «Rename_me.txt» on the desk — that quest.',

  stranger_chat: 'Direct dialogue after reading the protocol. Branches and screen «artifacts» follow your choices.',

  slippery_quest: 'A dialog where the buttons dislike the cursor.',

  rename_me:
    'You can rename this file via the «Rename_wizard» shortcut. After confirming, a surprise appears on the desk.',

  rename_cookie:
    'You cleared the bureaucratic rename quest. The cookie is virtual; the checkmark in your soul is real.',

  my_photos: 'A folder of «photos». Open nested folders.',

  nested_fun: 'Many folders inside. At the end — a file worth clicking for.',

  lights:
    'Mini-puzzle: turn all lights off. A click toggles a cell and its neighbors on the sides and up/down (not diagonally).',

  recycle_bin: 'Deleted objects (restore does not guarantee «truth», only presence).',

  lost_memo: `Restored note: segment table

0x6E  the way to work
0x6F  turnstile
0x70  first mug
 ...  then in sequence, no gaps
0x7D  lunch
0x7E  status meeting
0x▒▒  workday
0x80  the way home

«I thought deletion was cleanliness. Turns out it is moving to another kind of attention».

There is coffee on the number. But the numbers ran in sequence, and coffee cannot count.

// returned from the bin, kept for as long as someone remembers`,

  lights_reward: `Nice.

The lights like stubbornness more than «cleverness».

The reward is modest: darkness. Eyes rest in it, and film develops.`,

  end_note: `Thank you for staying.

If it glitches — that is not punishment. It is a clumsy, gentle attempt to keep the warmth of an old interface.

You can close the windows. The desktop will remain.

P.S. If you open vault.log — this text becomes even more honest.`,
}

/** Английские версии `contentUntil`: текст, пока не выполнено условие. */
export const FILE_CONTENT_UNTIL_EN: Record<string, string> = {
  waveform: `FILM: flash recording
STATE: overexposed

░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░

Nothing to count: someone left the lights on in the room.
The film will develop by itself once the last light goes out.

// not looking for the guilty, looking for the switch`,
}
