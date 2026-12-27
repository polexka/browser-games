/** Английские тексты файлов и описаний папок (основная сюжетная линия и ярлыки). */
export const FILE_CONTENT_EN: Record<string, string> = {
  readme: `Short version: Old Computer Simulator is not an OS — it is a desktop puzzle game.

The main thing is to open 1_PROTOCOL.txt (icon on the desk): it has the «memory sync protocol» and what to look for in the logs.
journal.txt unlocks fragment.dat. The «Browser» wakes up after net_doctor.exe in the «Network» folder.

On the desk: «Office», «Games_and_media», «Network», and other shortcuts.

After you open this file once, mail and logs will start arriving with a delay — the session likes quiet.`,

  protocol: `MEMORY SYNCHRONIZATION PROTOCOL (draft)

Goal: restore the integrity of a «workday» that never ended.

You will need three «sigils» — not magic, but three different kinds of proof the system once scattered across files:
1) a trace from a low-level segment (often looks like 0x..)
2) a number from the «flashes» (count carefully, do not rush)
3) a short «neighbors» code (three letters)

When everything is in place, TERMINAL.APP will appear. Sync command:
  sync <CODE>
You may type the code with or without hyphens — the system forgives format, not inattention.

Side quests (optional, but deepen the session):
— Recycle Bin: sometimes «deleted» can be brought back.
— lights.exe: a small puzzle. It does not need lore; it needs order.

Reset session: «new game…» in the top-right corner (with confirmation).`,

  journal: `12.04 — quiet. The fan hums like distant surf.

I leave notes here because «My Documents» feels more honest than people.

If you are reading this, the desk has assembled again. Do not fear the tremor: it is not an error, it is a reminder.

P.S. If protocol feels frighteningly official — it is a mask. Under the mask someone is usually bored.`,

  system_cfg: `[shell]
theme=classic
transparency=0

[memory]
checksum=??????
note=do not open fragment.dat until you are ready to hear the echo

[telemetry]
hint=sometimes the answer is not in the text but in the rhythm: how often the screen «breathes»`,

  waveform: `SEGMENT: visual flash log (approximate)

Below are «peaks». Count only full peaks (▲), not slopes.

   ▲     ▲  ▲      ▲        ▲
  / \\   / \\/ \\    / \\      / \\
 /   \\_/   \\   \\__/   \\____/   \\

Total full peaks: five.

(If you counted differently — wait a minute and count again. Haste breaks memory.)`,

  neighbors: `id\tname\tunit\tnote
01\tIvanov\t12\thallway noise
02\tKOI\t7\trow marked «quiet»
03\tSmirnov\t3\tofften turns off the lights

Protocol hint: «three letters» is not a person's name — it is the row code the system once used as a key alias.`,

  fragment: `Code piece from the protocol (low-level trace)

First half for the sync command — two hex digits. Type them as shown, without the "0x" prefix:
  7F

Corrupted tail of the file below:
SEGMENT 0x7F: userland dreams // stack trace truncated // KERNEL WHISPERS: you were here before`,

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

Segments aligned. The checksum phrase is built from silence and attention.

What follows is not a reward but a place:
you can close everything and leave, or keep a window open like a night light.

For a «soft ending» — open end.txt.
For the post-code ending — open finale.txt.`,

  finale: `ENDING (after synchronization)

You did it not «correctly» but for real: read, compared, came back.

That is what a small victory over hurry looks like.

If you want to replay — the reset button in the corner clears the save.`,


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

  lost_memo: `Restored note

«I thought deletion was cleanliness. Turns out it is moving to another kind of attention».

If you brought this back from the bin — you already cleared a tiny quest without the protocol.`,

  lights_reward: `Nice.

The lights like stubbornness more than «cleverness».

The reward is modest: you can sit with a task. That is rare.`,

  end_note: `Thank you for staying.

If it glitches — that is not punishment. It is a clumsy, gentle attempt to keep the warmth of an old interface.

You can close the windows. The desktop will remain.

P.S. If you open vault.log — this text becomes even more honest.`,
}
