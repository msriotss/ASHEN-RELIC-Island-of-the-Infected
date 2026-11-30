import { ITEM_DB } from './ItemDatabase.js';

export const RECIPES = [
  {
    id: 'craft_strong_herb',
    name: 'Strong Herb Mix',
    inputs: [
      { id: 'green_herb', qty: 1 },
      { id: 'red_herb', qty: 1 },
    ],
    output: { id: 'strong_herb', qty: 1 },
  },
  {
    id: 'craft_bandage',
    name: 'Herbal Bandage',
    inputs: [
      { id: 'green_herb', qty: 1 },
      { id: 'cloth', qty: 1 },
    ],
    output: { id: 'bandage', qty: 1 },
  },
  {
    id: 'craft_fire_arrows',
    name: 'Fire Arrows (x3)',
    inputs: [
      { id: 'cloth', qty: 1 },
      { id: 'alcohol', qty: 1 },
    ],
    output: { id: 'fire_arrows', qty: 3 },
  },
  {
    id: 'craft_arrows',
    name: 'Broadhead Arrows (x4)',
    inputs: [
      { id: 'scrap_metal', qty: 1 },
      { id: 'cloth', qty: 1 },
    ],
    output: { id: 'arrows', qty: 4 },
  },
  {
    id: 'craft_pistol_ammo',
    name: '9mm Rounds (x8)',
    inputs: [
      { id: 'gunpowder', qty: 1 },
      { id: 'casings', qty: 1 },
    ],
    output: { id: 'pistol_ammo', qty: 8 },
  },
  {
    id: 'craft_shotgun_shells',
    name: '12G Shells (x4)',
    inputs: [
      { id: 'gunpowder', qty: 2 },
      { id: 'casings', qty: 1 },
    ],
    output: { id: 'shotgun_shells', qty: 4 },
  },
  {
    id: 'craft_rifle_ammo',
    name: '.308 Rounds (x4)',
    inputs: [
      { id: 'gunpowder', qty: 2 },
      { id: 'scrap_metal', qty: 1 },
    ],
    output: { id: 'rifle_ammo', qty: 4 },
  },
];

export class CraftingSystem {
  static canCraft(recipe, inventory) {
    return recipe.inputs.every((req) => inventory.countItem(req.id) >= req.qty);
  }

  static craft(recipeId, inventory) {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe || !CraftingSystem.canCraft(recipe, inventory)) return false;

    for (const req of recipe.inputs) {
      inventory.consumeItem(req.id, req.qty);
    }
    inventory.addItem(recipe.output.id, recipe.output.qty);
    return true;
  }

  static tryCombineItems(itemA, itemB, inventory) {
    for (const recipe of RECIPES) {
      if (recipe.inputs.length === 2) {
        const [r0, r1] = recipe.inputs;
        const matchDirect = r0.id === itemA && r1.id === itemB;
        const matchRev = r0.id === itemB && r1.id === itemA;
        if ((matchDirect || matchRev) && CraftingSystem.canCraft(recipe, inventory)) {
          return CraftingSystem.craft(recipe.id, inventory);
        }
      }
    }
    return false;
  }

  static formatRecipeDesc(recipe) {
    return recipe.inputs.map((i) => `${i.qty}x ${ITEM_DB[i.id]?.name || i.id}`).join(' + ');
  }
}
