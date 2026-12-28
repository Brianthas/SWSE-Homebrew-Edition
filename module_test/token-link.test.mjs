import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import SWSEActor from "../module/actor/actor.mjs";

const source = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "packs", "_source");

/** The link _preCreate sets, or undefined when it leaves the token as the data had it. */
async function startingLink(data) {
    let set;
    const actor = Object.create(SWSEActor.prototype, {
        type: {value: data.type},
        system: {value: data.system ?? {}},
        prototypeToken: {value: {updateSource: changes => { set = changes.actorLink; }}}
    });
    await actor._preCreate(data, {}, {});
    return set;
}

describe("token link", () => {
    it("starts characters and vehicles linked", async () => {
        assert.equal(await startingLink({type: "character"}), true);
        assert.equal(await startingLink({type: "vehicle"}), true);
        assert.equal(await startingLink({type: "character", prototypeToken: {width: 2}}), true);
    });

    it("starts beasts and NPCs unlinked", async () => {
        assert.equal(await startingLink({type: "beast"}), false);
        assert.equal(await startingLink({type: "beast", prototypeToken: {width: 2}}), false);
        assert.equal(await startingLink({type: "character", system: {settings: {isNPC: true}}}), false);
        assert.equal(await startingLink({type: "vehicle", system: {settings: {isNPC: true}}}), false);
    });

    it("keeps a link that came with the data", async () => {
        assert.equal(await startingLink({type: "beast", prototypeToken: {actorLink: true}}), undefined);
        assert.equal(await startingLink({type: "character", prototypeToken: {actorLink: false}}), undefined);
    });

    it("compendium vehicles are linked and beasts are not", () => {
        for (const [pack, link] of [["vehicles", true], ["beasts", false]]) {
            const wrong = fs.readdirSync(path.join(source, pack))
                .map(f => JSON.parse(fs.readFileSync(path.join(source, pack, f), "utf8")))
                .filter(d => d.prototypeToken && d.prototypeToken.actorLink !== link)
                .map(d => d.name);
            assert.deepEqual(wrong, [], pack);
        }
    });
});
