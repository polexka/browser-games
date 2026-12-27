/** Английские подписи и тексты внутри вложенных папок (по id узла из folderTrees). */
export const NESTED_NODE_EN: Record<string, { label?: string; content?: string }> = {
  'ph-vac': { label: 'vacation_2003' },
  'ph-beach': {
    label: 'beach.jpg',
    content: 'The sand whispers. The sun looks like a burnt pixel.',
  },
  'ph-cat': {
    label: 'blurry_cat.png',
    content: 'The cat exists only in JPEG uncertainty.',
  },
  'ph-corp': { label: 'office_party_2005' },
  'ph-team': {
    label: 'team_at_tree.jpg',
    content: 'Everyone smiles the same — as if it were in the contract.',
  },
  'ph-cake': {
    label: 'cake_cut.jpg',
    content: 'The frosting holds on honesty and old photographs.',
  },
  'ph-scans': { label: 'scans_from_album' },
  'ph-grandma': {
    label: 'grandma_sofa.tif',
    content: 'Film remembered more than the scanner had time to digest.',
  },
  'ph-sys': { label: 'system_do_not_touch' },
  'ph-readme': {
    label: '0_START.txt',
    content: 'There are no photos here. There is honesty.',
  },
  'deep-7': { label: '📁 another_folder' },
  'deep-6': { label: '📁 level_6' },
  'deep-5': { label: '📁 level_5' },
  'deep-4': { label: '📁 level_4' },
  'deep-3': { label: '📁 level_3' },
  'deep-2': { label: '📁 level_2' },
  'deep-1': { label: '📁 level_1' },
  'deep-prize': {
    label: 'secret_at_the_end.txt',
    content: `Congratulations.

You went through 7 levels of nesting for this one file.
The system is proud of your stubbornness and slightly embarrassed.

P.S. Renaming files on the desktop is its own sport.`,
  },
}
