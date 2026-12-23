import {describe, it} from "node:test";
import assert from "node:assert/strict";
import {existsSync, readdirSync, readFileSync} from "node:fs";
import {isRetired, newItemPicture, pictureIndex} from "../module/common/replace-icons.mjs";

const PACKS = new URL("../packs/_source/", import.meta.url);
const root = new URL("../", import.meta.url);
const entries = readdirSync(PACKS, {recursive: true}).filter(f => f.endsWith(".json"))
    .map(f => JSON.parse(readFileSync(new URL(f.split(/[\\/]/).map(encodeURIComponent).join("/"), PACKS), "utf8")))
    .filter(d => d._key.startsWith("!items!"))
    .map(d => ({uuid: `Compendium.test.Item.${d._id}`, type: d.type, name: d.name, img: d.img, system: {talentTree: d.system.talentTree}}));
const index = pictureIndex(entries);
const icon = (path) => `systems/swse/icon/${path}`;
const picture = (type, name, img, more = {}) => newItemPicture({type, name, img, ...more}, index);

describe("the pictures the packs name", () => {
    it("are files the system ships", () => {
        const missing = [...index.shipped].filter(i => i.startsWith("systems/swse/") && !existsSync(new URL(encodeURI(i.slice("systems/swse/".length)), root)));
        assert.deepEqual(missing, []);
        assert.ok(index.shipped.size > 1000, `${index.shipped.size} pictures`);
    });
});

describe("the one-time picture update", () => {
    it("gives an item on a shared or placeholder picture the compendium's", () => {
        assert.equal(picture("talent", "Dark Lore", icon("talent/default.png")), icon("talent/sorcerer-of-tund.webp"));
        assert.equal(picture("species", "Togruta", icon("species/default.png")), icon("species/togruta.webp"));
        assert.equal(picture("feat", "Greater Weapon Focus", icon("feat/Weapon%20Focus.png")), icon("feat/Greater_Weapon_Focus.webp"));
        assert.equal(picture("class", "Jedi Knight", icon("weapon/Lightsaber.png")), icon("class/Jedi_Knight.webp"));
    });
    it("knows a renamed copy by its compendium source, and a custom talent by its tree", () => {
        const togruta = entries.find(e => e.name === "Togruta");
        assert.equal(picture("species", "My Togruta", icon("species/default.png"), {source: togruta.uuid}), icon("species/togruta.webp"));
        assert.equal(picture("talent", "My Lore", icon("talent/default.png"), {talentTree: "Sorcerer of Tund Talent Tree"}), icon("talent/sorcerer-of-tund.webp"));
    });
    it("replaces a picture whose file is gone, with a placeholder when the compendium has no such item", () => {
        assert.equal(picture("species", "Togruta", icon("species/ancestries/human.webp")), icon("species/togruta.webp"));
        assert.equal(picture("equipment", "My Hat", icon("item/held-items/hat.webp")), "icons/svg/item-bag.svg");
        assert.ok(isRetired(icon("status/conditions/blinded.webp"), index));
    });
    it("leaves everything else alone", () => {
        assert.equal(picture("weapon", "Lightsaber", icon("weapon/Lightsaber.png")), null);
        assert.equal(picture("feat", "Weapon Focus", icon("feat/Weapon Focus.png")), null);
        assert.equal(picture("species", "Togruta", "worlds/mine/togruta.png"), null);
        assert.equal(picture("equipment", "My Hat", "icons/svg/item-bag.svg"), null);
        assert.equal(picture("species", "Ortolan", icon("species/default.png")), null);
        for (const kept of ["status/cover.png", "skill/default.png", "talent/default.png", "item/weapons/fist.webp"]) assert.ok(!isRetired(icon(kept), index), kept);
        assert.ok(!isRetired(undefined, index));
    });
});
