import { ITEM_DB } from '../survival/ItemDatabase.js';
import { RECIPES, CraftingSystem } from '../survival/Crafting.js';

/**
 * Survival Grid Inventory + Drag-and-Drop + Combine + Crafting + Safe Room Chest.
 */
export class InventoryUI {
  constructor(inventory, player, audio, eventBus) {
    this.inventory = inventory;
    this.player = player;
    this.audio = audio;
    this.bus = eventBus;
    this.selectedIdx = null;
    this.combineSourceIdx = null;
    this.isSafeRoom = false;
  }

  render(container, isSafeRoom = false) {
    this.isSafeRoom = isSafeRoom;
    const inv = this.inventory;
    const selSlot = this.selectedIdx !== null ? inv.slots[this.selectedIdx] : null;
    const selDef = selSlot ? ITEM_DB[selSlot.id] : null;

    container.innerHTML = `
      <div class="inv-layout">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-weight:700;letter-spacing:0.08em;">FIELD BACKPACK (${inv.capacity} SLOTS)</span>
            <span class="font-mono" style="font-size:13px;color:#d9822b;">Upgrade Parts: ${inv.upgradeParts} · Relics: ${inv.relicFragments}</span>
          </div>
          <div class="inv-grid">
            ${Array.from({ length: inv.capacity }).map((_, i) => {
              const s = inv.slots[i];
              const def = s ? ITEM_DB[s.id] : null;
              const isSel = this.selectedIdx === i;
              const isCombine = this.combineSourceIdx === i;
              return `
                <div class="inv-slot ${isSel ? 'selected' : ''}" draggable="${Boolean(s)}" data-slot="${i}" style="${isCombine ? 'border-color:#2fb5a3;' : ''}">
                  ${
                    def
                      ? `<div style="display:flex;justify-content:space-between;align-items:center;">
                           <span style="width:10px;height:10px;border-radius:2px;background:${def.color};display:inline-block;"></span>
                           <span class="font-mono" style="font-size:12px;color:#d9822b;">x${s.qty}</span>
                         </div>
                         <div style="font-size:12px;font-weight:700;line-height:1.1;transform:${s.rotated ? 'rotate(2deg)' : 'none'}">${def.name}</div>`
                      : `<span style="font-size:11px;color:rgba(155,149,137,0.35);">EMPTY</span>`
                  }
                </div>
              `;
            }).join('')}
          </div>

          <div style="margin-top:14px;padding:12px;background:rgba(14,18,22,0.85);border:1px solid rgba(155,149,137,0.22);border-radius:4px;">
            ${
              selDef
                ? `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                     <div>
                       <div style="font-weight:700;font-size:16px;color:#fff2dc;">${selDef.name}</div>
                       <div style="font-size:13px;color:#9b9589;margin-top:3px;">${selDef.desc}</div>
                     </div>
                     <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
                       <button class="btn-relic primary" data-act="use">Use</button>
                       <button class="btn-relic" data-act="combine">${this.combineSourceIdx === this.selectedIdx ? 'Cancel Combine' : 'Combine'}</button>
                       <button class="btn-relic" data-act="rotate">Rotate</button>
                       ${this.isSafeRoom ? '<button class="btn-relic teal" data-act="store">Store</button>' : ''}
                       <button class="btn-relic danger" data-act="discard">Drop</button>
                     </div>
                   </div>`
                : `<div style="font-size:13px;color:#9b9589;">Select an item slot to Use, Combine, Rotate, or drag slots to reorganize.</div>`
            }
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="panel-metal" style="padding:14px;">
            <div style="font-weight:700;letter-spacing:0.08em;margin-bottom:8px;">FIELD CRAFTING</div>
            <div style="display:flex;flex-direction:column;gap:8px;max-height:240px;overflow-y:auto;">
              ${RECIPES.map((r) => {
                const can = CraftingSystem.canCraft(inv, r);
                const out = ITEM_DB[r.output.id];
                const ingTxt = r.inputs.map((inp) => `${ITEM_DB[inp.id].name} x${inp.qty}`).join(' + ');
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;background:rgba(16,21,26,0.85);border:1px solid rgba(155,149,137,0.2);border-radius:4px;gap:8px;">
                    <div>
                      <div style="font-size:14px;font-weight:700;color:${can ? '#ede6d6' : '#857f74'}">${out.name} x${r.output.qty}</div>
                      <div style="font-size:12px;color:#9b9589;">${ingTxt}</div>
                    </div>
                    <button class="btn-relic ${can ? 'primary' : ''}" style="padding:6px 12px;font-size:12px;" data-craft="${r.id}" ${can ? '' : 'disabled'}>Craft</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          ${
            this.isSafeRoom
              ? `<div class="panel-metal" style="padding:14px;">
                   <div style="font-weight:700;letter-spacing:0.08em;margin-bottom:8px;color:#2fb5a3;">SAFE ROOM STORAGE CHEST</div>
                   ${
                     inv.chest.length === 0
                       ? `<div style="font-size:13px;color:#9b9589;">Chest is empty. Select an item in your bag and press Store.</div>`
                       : `<div style="display:flex;flex-direction:column;gap:6px;max-height:170px;overflow-y:auto;">
                            ${inv.chest.map((c, ci) => `
                              <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:rgba(14,18,22,0.8);border:1px solid rgba(47,181,163,0.25);border-radius:4px;">
                                <span style="font-size:13px;">${ITEM_DB[c.id]?.name || c.id} x${c.qty}</span>
                                <button class="btn-relic teal" style="padding:4px 10px;font-size:12px;" data-take="${ci}">Take</button>
                              </div>
                            `).join('')}
                          </div>`
                   }
                 </div>`
              : ''
          }
        </div>
      </div>
    `;

    // Bind slot clicks & drag/drop
    container.querySelectorAll('[data-slot]').forEach((el) => {
      const idx = parseInt(el.dataset.slot, 10);
      el.addEventListener('click', () => {
        if (this.combineSourceIdx !== null && this.combineSourceIdx !== idx) {
          if (CraftingSystem.tryCombineItems(inv, this.combineSourceIdx, idx)) {
            this.audio?.sfx?.playUI('confirm');
            this.combineSourceIdx = null;
          } else {
            this.bus.emit('toast', 'Cannot combine those two items.');
            this.combineSourceIdx = null;
          }
          this.render(container, this.isSafeRoom);
          return;
        }
        this.selectedIdx = idx;
        this.render(container, this.isSafeRoom);
      });

      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', String(idx));
      });
      el.addEventListener('dragover', (e) => {
        e.preventDefault();
        el.classList.add('drag-over');
      });
      el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('drag-over');
        const fromIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
        if (!Number.isNaN(fromIdx)) {
          inv.moveOrSwap(fromIdx, idx);
          this.selectedIdx = idx;
          this.render(container, this.isSafeRoom);
        }
      });
    });

    container.querySelector('[data-act="use"]')?.addEventListener('click', () => {
      if (this.selectedIdx !== null && inv.useSlot(this.selectedIdx, this.player)) {
        this.audio?.sfx?.playUI('confirm');
        this.render(container, this.isSafeRoom);
      }
    });
    container.querySelector('[data-act="combine"]')?.addEventListener('click', () => {
      this.combineSourceIdx = this.combineSourceIdx === this.selectedIdx ? null : this.selectedIdx;
      this.render(container, this.isSafeRoom);
    });
    container.querySelector('[data-act="rotate"]')?.addEventListener('click', () => {
      if (this.selectedIdx !== null) {
        inv.rotateSlot(this.selectedIdx);
        this.render(container, this.isSafeRoom);
      }
    });
    container.querySelector('[data-act="store"]')?.addEventListener('click', () => {
      if (this.selectedIdx !== null) {
        inv.storeToChest(this.selectedIdx);
        this.selectedIdx = null;
        this.render(container, this.isSafeRoom);
      }
    });
    container.querySelector('[data-act="discard"]')?.addEventListener('click', () => {
      if (this.selectedIdx !== null) {
        inv.discardSlot(this.selectedIdx);
        this.selectedIdx = null;
        this.render(container, this.isSafeRoom);
      }
    });

    container.querySelectorAll('[data-craft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (CraftingSystem.craft(inv, btn.dataset.craft)) {
          this.audio?.sfx?.playUI('confirm');
          this.render(container, this.isSafeRoom);
        }
      });
    });

    container.querySelectorAll('[data-take]').forEach((btn) => {
      btn.addEventListener('click', () => {
        inv.takeFromChest(parseInt(btn.dataset.take, 10));
        this.render(container, this.isSafeRoom);
      });
    });
  }
}
