import { BESTIARY_DB } from '../story/Journal.js';

/**
 * Journal UI: Field Notes/Audio Logs and Enemy Bestiary.
 */
export class JournalUI {
  constructor(story) {
    this.story = story;
    this.subTab = 'docs';
    this.selectedDocId = 'doc_flight_manifest';
  }

  render(container) {
    const docs = this.story.journal.getUnlockedDocs();
    const total = this.story.journal.getAllDocsCount();
    const activeDoc = docs.find((d) => d.id === this.selectedDocId) || docs[0];

    container.innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:14px;">
        <button class="hub-tab ${this.subTab === 'docs' ? 'active' : ''}" data-jtab="docs">Documents (${docs.length}/${total})</button>
        <button class="hub-tab ${this.subTab === 'bestiary' ? 'active' : ''}" data-jtab="bestiary">Bestiary (${this.story.journal.seenBestiary.size}/${BESTIARY_DB.length})</button>
      </div>
      ${
        this.subTab === 'docs'
          ? `<div style="display:grid;grid-template-columns:300px 1fr;gap:16px;">
               <div style="display:flex;flex-direction:column;gap:8px;max-height:420px;overflow-y:auto;">
                 ${docs.map((d) => `
                   <button class="wardrobe-card ${d.id === activeDoc?.id ? 'active' : ''}" data-doc="${d.id}">
                     <div style="font-size:11px;color:#d9822b;">${d.type.toUpperCase()}</div>
                     <div style="font-weight:700;font-size:14px;">${d.title}</div>
                   </button>
                 `).join('')}
               </div>
               <div class="panel-metal" style="padding:20px;">
                 ${
                   activeDoc
                     ? `<div style="font-size:12px;color:#2fb5a3;letter-spacing:0.12em;">${activeDoc.type.toUpperCase()} · ${activeDoc.author}</div>
                        <h3 class="font-display" style="font-size:22px;margin-top:6px;">${activeDoc.title}</h3>
                        <p style="margin-top:14px;line-height:1.65;color:#dfd7c7;font-size:15px;">${activeDoc.body}</p>`
                     : ''
                 }
               </div>
             </div>`
          : `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;">
               ${BESTIARY_DB.map((b) => {
                 const seen = this.story.journal.seenBestiary.has(b.id);
                 return `
                   <div class="panel-metal" style="padding:16px;opacity:${seen ? 1 : 0.5};">
                     <div style="font-size:11px;color:#e0483e;font-weight:700;">${seen ? b.threat.toUpperCase() : 'UNIDENTIFIED THREAT'}</div>
                     <div class="font-display" style="font-size:18px;margin-top:4px;">${seen ? b.name : '???'}</div>
                     <div style="font-size:13px;color:#2fb5a3;margin-top:6px;">Weakness: ${seen ? b.weakness : 'Encounter to study'}</div>
                     <p style="font-size:13px;color:#9b9589;margin-top:8px;line-height:1.45;">${seen ? b.desc : 'Data pending field observation.'}</p>
                   </div>
                 `;
               }).join('')}
             </div>`
      }
    `;

    container.querySelectorAll('[data-jtab]').forEach((b) => b.addEventListener('click', () => {
      this.subTab = b.dataset.jtab;
      this.render(container);
    }));
    container.querySelectorAll('[data-doc]').forEach((b) => b.addEventListener('click', () => {
      this.selectedDocId = b.dataset.doc;
      this.render(container);
    }));
  }
}
