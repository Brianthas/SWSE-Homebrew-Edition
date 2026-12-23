const ICONS = "systems/swse/icon/";

/** Pictures several items shared before each had its own. An item showing one takes the compendium's. */
const SHARED = new Set([
    "icons/svg/item-bag.svg",
    `${ICONS}talent/default.png`,
    `${ICONS}species/default.png`,
    `${ICONS}feat/Weapon Focus.png`,
    `${ICONS}weapon/Lightsaber.png`,
]);

/** Pictures the system ships that no compendium item uses. */
const OTHER_SHIPPED = /^(status\/[^/]+\.png|[a-z]+\/default\.png|item\/weapons\/fist\.webp)$/;

const plain = (img) => {
    try { return decodeURI(img); } catch { return img; }
};

/**
 * The compendiums' pictures, from their index entries.
 *
 * @param entries {{uuid: string, type: string, name: string, img: string, system?: {talentTree?: string}}[]}
 */
export function pictureIndex(entries) {
    const index = {shipped: new Set(), byUuid: new Map(), byName: new Map(), byTree: new Map()};
    for (const e of entries) {
        index.shipped.add(plain(e.img));
        index.byUuid.set(e.uuid, e.img);
        index.byName.set(`${e.type}|${e.name}`, e.img);
        if (e.system?.talentTree) index.byTree.set(e.system.talentTree, e.img);
    }
    return index;
}

/** True for a path under the system's icon folder with no file behind it any more. */
export function isRetired(img, index) {
    const path = plain(img ?? "");
    return path.startsWith(ICONS) && !index.shipped.has(path) && !OTHER_SHIPPED.test(path.slice(ICONS.length));
}

/**
 * The picture an item should change to, or null to leave it alone. A picture the player chose stays, unless its
 * file is gone.
 *
 * @param item {{type: string, name: string, img: string, source?: string, talentTree?: string}}
 */
export function newItemPicture(item, index) {
    const retired = isRetired(item.img, index);
    if (!retired && !SHARED.has(plain(item.img ?? ""))) return null;
    const img = index.byUuid.get(item.source) ?? index.byName.get(`${item.type}|${item.name}`) ?? index.byTree.get(item.talentTree)
        ?? (retired ? "icons/svg/item-bag.svg" : null);
    return img === item.img ? null : img;
}

/**
 * Points everything in the world at the pictures the system ships now: items, actors, tokens, effects and macros.
 * Runs once per world (see replaceIconsOnce); `game.swse.replaceIcons()` runs it again, for something imported later.
 *
 * @returns {Promise<number>} how many documents changed
 */
export async function replaceIcons() {
    const entries = [];
    for (const pack of game.packs.filter(p => p.metadata.packageName === "swse" && p.documentName === "Item")) {
        entries.push(...await pack.getIndex({fields: ["system.talentTree"]}));
    }
    const index = pictureIndex(entries);
    let changed = 0;

    const itemUpdates = (items) => [...items].flatMap(item => {
        const img = newItemPicture({type: item.type, name: item.name, img: item._source.img,
            source: item._stats?.compendiumSource, talentTree: item.system?.talentTree}, index);
        return img ? [{_id: item.id, img}] : [];
    });
    const effectUpdates = (parent) => [...parent.effects].filter(e => isRetired(e._source.img, index))
        .map(e => ({_id: e.id, img: parent.documentName === "Item" ? parent.img : "icons/svg/aura.svg"}));
    const updateEffects = async (parent) => {
        const updates = effectUpdates(parent);
        if (updates.length) await parent.updateEmbeddedDocuments("ActiveEffect", updates);
        changed += updates.length;
    };

    const worldItems = itemUpdates(game.items);
    await Item.updateDocuments(worldItems);
    changed += worldItems.length;
    for (const item of game.items) await updateEffects(item);

    const updateActor = async (actor) => {
        const updates = itemUpdates(actor.items);
        if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
        changed += updates.length;
        for (const parent of [actor, ...actor.items]) await updateEffects(parent);
    };
    for (const actor of game.actors) {
        await updateActor(actor);
        const update = {};
        if (isRetired(actor._source.img, index)) update.img = "icons/svg/mystery-man.svg";
        if (isRetired(actor._source.prototypeToken?.texture?.src, index)) update["prototypeToken.texture.src"] = "icons/svg/mystery-man.svg";
        if (foundry.utils.isEmpty(update)) continue;
        await actor.update(update);
        changed++;
    }

    // After the actors: an unlinked token's own items are then the only ones left to change.
    for (const scene of game.scenes) {
        for (const token of scene.tokens) if (!token.actorLink && token.actor) await updateActor(token.actor);
        const tokens = scene.tokens.filter(t => isRetired(t._source.texture?.src, index)).map(t => ({_id: t.id, "texture.src": "icons/svg/mystery-man.svg"}));
        if (tokens.length) await scene.updateEmbeddedDocuments("Token", tokens);
        changed += tokens.length;
    }

    const macros = game.macros.filter(m => isRetired(m._source.img, index)).map(m => ({_id: m.id, img: `${ICONS}skill/default.png`}));
    await Macro.updateDocuments(macros);
    return changed + macros.length;
}

/** Runs replaceIcons the first time a GM opens the world on a version with the new pictures. */
export async function replaceIconsOnce() {
    if (!game.user.isActiveGM || game.settings.get("swse", "iconsReplaced")) return;
    const changed = await replaceIcons();
    await game.settings.set("swse", "iconsReplaced", true);
    if (!changed) return;
    const message = `SWSE | New pictures for ${changed} item(s), effect(s), token(s) and macro(s).`;
    console.log(message);
    ui.notifications.info(message);
}
