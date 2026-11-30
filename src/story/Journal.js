/**
 * Journal notes, audio logs, and Bestiary entries for ASHEN RELIC.
 */
export const JOURNAL_DOCS = [
  {
    id: 'doc_flight_manifest',
    chapter: 1,
    type: 'Note',
    title: 'Charter Flight Manifest #408',
    author: 'Aria Vance',
    body: 'Departure: Puerto Caldera -> Isla Cenizas. Cargo: Climbing harness, signal receiver, Daniel’s emergency coordinates. Storm shear hit at 2,400 ft. If anyone recovers this log, follow the smoke toward the river gorge.',
  },
  {
    id: 'doc_daniel_beacon',
    chapter: 1,
    type: 'Audio Log',
    title: 'Daniel’s Distress Transmission',
    author: 'Daniel Vance',
    body: '[03:14] "Aria, Dr. Hale lied about the mineral survey. They cracked an obsidian seal beneath the temple. The spores glow cyan in the dark—within six hours the field crew stopped answering to their own names."',
  },
  {
    id: 'doc_ranger_warning',
    chapter: 1,
    type: 'Note',
    title: 'Scratched Bark Warning',
    author: 'Unknown Scout',
    body: 'DO NOT FOLLOW THE BLUE LIGHTS. Wolves drank from the runoff below the dig camp and went rabid. Fire burns the spore clusters clean.',
  },
  {
    id: 'doc_fisherman_diary',
    chapter: 1,
    type: 'Diary',
    title: 'Old Mateo’s Hut Ledger',
    author: 'Mateo Ruiz',
    body: 'Men in white coats built floodlights up the ridge two weeks ago. Paid me in silver to stay inside after dusk. Left an Ink Ribbon and spare bandage under the table. If the fire stays lit, the mist stays out.',
  },
  {
    id: 'doc_hale_memo',
    chapter: 1,
    type: 'Memo',
    title: 'Helix Directive 19-B',
    author: 'Dr. Marcus Hale',
    body: 'Specimen "Bloom-Alpha" demonstrates rapid neural takeover and chitinous bone reinforcement. Abandon evacuation protocol. Seal the Sunken Temple gate until the extraction chopper clears the ridge.',
  },
  {
    id: 'doc_cultist_scribble',
    chapter: 1,
    type: 'Diary',
    title: 'Torn Field Notebook',
    author: 'Researcher Klein',
    body: 'I can hear the Ashen Relic humming inside my ribs. Hale says the fever passes, that we are becoming vessels for the first harvest. Forgive me, I hid the dig tent key by the fuel barrels.',
  },
  {
    id: 'doc_botany_report',
    chapter: 1,
    type: 'Research',
    title: 'Bloom Mycelium Vulnerability',
    author: 'Helix Bio-Lab',
    body: 'Tissue samples ignite violently on contact with phosphorus-treated arrows or high-velocity trauma. Aim for luminous cyan nodules—cranial disruption immediately severs parasitic motor control.',
  },
  {
    id: 'doc_temple_rubbing',
    chapter: 1,
    type: 'Archaeology',
    title: 'Sun-Gate Alignment Rubbing',
    author: 'Aria’s Field Sketch',
    body: 'The pre-Columbian guardians built three rotating obelisks before the Sunken Temple. Align all three carved golden faces inward toward the central doorway to release the stone counterweight.',
  },
  {
    id: 'doc_ammo_ledger',
    chapter: 1,
    type: 'Note',
    title: 'Quartermaster Crate Tally',
    author: 'Helix Security',
    body: 'Issued 9mm tactical sidearm and three cases of shells to Camp B. Remaining motorcycles fueled for ridge patrol. Keep spare keys locked in the command tent.',
  },
  {
    id: 'doc_daniel_trail',
    chapter: 1,
    type: 'Audio Log',
    title: 'Echoes at the Causeway',
    author: 'Daniel Vance',
    body: '[06:42] "I made it across the broken causeway before the bridge stones gave way. I’m heading down into the Sunken Temple to cut the Relic’s power array. Don’t trust Hale."',
  },
];

export const BESTIARY_DB = [
  {
    id: 'infected_wolf',
    name: 'Bloom-Touched Wolf',
    threat: 'Fast Pack Stalker',
    weakness: 'Headshots / Stealth Arrow / Fire',
    desc: 'Local island wolves overtaken by cyan mycelium spores. They hunt in flanking packs along the river gorge and lunge fiercely when alerted.',
  },
  {
    id: 'infected_cultist',
    name: 'Infected Helix Guard',
    threat: 'Armed Hostile',
    weakness: 'Headshots / Backstab Takedown',
    desc: 'Former Helix Biotech mercenaries and dig-site crew driven mad by the Relic’s spores. Capable of rushing with blades or firing erratic bursts.',
  },
  {
    id: 'helix_mutant',
    name: 'Bloom Stalker Mutant',
    threat: 'Heavy Bio-Horror',
    weakness: 'Glowing Chest Core / Fire Arrows / Shotgun',
    desc: 'Advanced host fused with glowing bioluminescent tendrils. Resistant to body shots until its luminous thoracic node is ruptured.',
  },
  {
    id: 'the_warden',
    name: 'The Ashen Warden',
    threat: 'Apex Guardian (Ch.4 Preview)',
    weakness: 'Exposed Spore Sacs / Heavy Rifle',
    desc: 'Towering fused vessel guarding the Relic chamber in Ember Descent. Encountered in full in Chapter 4 (available to test via Debug F3).',
  },
];

export class JournalManager {
  constructor(eventBus) {
    this.bus = eventBus;
    this.unlockedDocs = new Set(['doc_flight_manifest']);
    this.seenBestiary = new Set();
  }

  unlockDoc(docId) {
    if (this.unlockedDocs.has(docId)) return false;
    const doc = JOURNAL_DOCS.find((d) => d.id === docId);
    if (!doc) return false;
    this.unlockedDocs.add(docId);
    this.bus.emit('journalUnlocked', doc);
    this.bus.emit('toast', `Journal Added: ${doc.title}`);
    return true;
  }

  unlockEnemy(enemyType) {
    if (this.seenBestiary.has(enemyType)) return;
    const entry = BESTIARY_DB.find((b) => b.id === enemyType);
    if (entry) {
      this.seenBestiary.add(enemyType);
      this.bus.emit('bestiaryUnlocked', entry);
    }
  }

  getUnlockedDocs() {
    return JOURNAL_DOCS.filter((d) => this.unlockedDocs.has(d.id));
  }

  getAllDocsCount() {
    return JOURNAL_DOCS.length;
  }

  serialize() {
    return {
      docs: Array.from(this.unlockedDocs),
      bestiary: Array.from(this.seenBestiary),
    };
  }

  deserialize(data) {
    if (!data) return;
    this.unlockedDocs = new Set(data.docs || ['doc_flight_manifest']);
    this.seenBestiary = new Set(data.bestiary || []);
  }
}
