import {initializeStatusEffects, SWSE} from "./common/config.mjs";
import SWSEActor, {getEntityKey} from "./actor/actor.mjs";
import {SWSEActorSheet} from "./actor/actor-sheet.mjs";
import {SWSEItem} from "./item/item.mjs";
import {SWSEItemSheet} from "./item/item-sheet.mjs";
import {registerSystemSettings} from "./settings/core.mjs";
import {registerHandlebarsHelpers} from "./common/helpers.mjs";
import {clearEmptyCompendiums, deleteEmptyCompendiums, generateCompendiums} from "./compendium/generation.mjs";
import {SWSECompendiumBrowser} from "./compendium/compendium-browser.mjs";
import {getActorFromId, toNumber} from "./common/util.mjs";
import {SWSEActiveEffect} from "./active-effect/active-effect.mjs";
import {SWSEActiveEffectConfig} from "./active-effect/active-effect-config.mjs";
import {makeAttack} from "./actor/attack/attackDelegate.mjs";
import {getInheritableAttribute} from "./attribute-helper.mjs";
import {SWSETokenHud} from "./token/token-hud.mjs";
import {initializeDragRuler} from "./module-support/drag-ruler.mjs";
import {initializePolyglot} from "./module-support/polyglot.mjs";

import {initializeCompendiumButtons} from "./compendium/compendium-web.mjs";
import {StatblockImportApp, initializeStatblockImportButton} from "./import/statblock-import-app.mjs";
import {exportLearnedAliases, clearLearnedAliases} from "./import/statblock-resolver.mjs";
import {actorSkillNames, buildRollContent, checkTitle} from "./common/chatMessageHelpers.mjs";
import {SWSETokenDocument} from "./token/token-document.mjs";
import {replaceIcons, replaceIconsOnce} from "./common/replace-icons.mjs";
import {initializeForcePointReroll} from "./common/force-point-reroll.mjs";
import {CharacterDataModel} from "./actor/data/characterdata.mjs";
import {VehicleDataModel} from "./actor/data/vehicledata.mjs";
import {BeastDataModel} from "./actor/data/beastdata.mjs";
import WeaponData from "./item/data/weapondata.mjs";
import ArmorData from "./item/data/armordata.mjs";
import EquipmentData from "./item/data/equipmentdata.mjs";
import FeatData from "./item/data/featdata.mjs";
import TalentData from "./item/data/talentdata.mjs";
import ClassData from "./item/data/classdata.mjs";
import SpeciesData from "./item/data/speciesdata.mjs";
import TraitData from "./item/data/traitdata.mjs";
import BeastAttackData from "./item/data/beastattackdata.mjs";
import VehicleTemplateData from "./item/data/vehicletemplatedata.mjs";
import UpgradeData from "./item/data/upgradedata.mjs";
import VehicleSystemData from "./item/data/vehiclesystemdata.mjs";
import ImplantData from "./item/data/implantdata.mjs";
import DroidSystemData from "./item/data/droidsystemdata.mjs";
import HazardData from "./item/data/hazarddata.mjs";
import VehicleBaseTypeData from "./item/data/vehiclebasetypedata.mjs";
import {planApplications} from "./actor/attack/apply-attack.mjs";
import {
    BaseCategoriesSourceData,
    BaseSourceData,
    BaseCategoriesSourcePrerequisitesData,
    BaseModData,
    BaseOnlyData
} from "./item/data/genericitemdata.mjs";



// Dev-only test suites (module_test/) aren't part of the production package - loaded lazily,
// only when Quench itself is actually installed and active, so their absence can never break
// the system for players who don't have Quench (this used to be a static top-level import,
// which meant a missing/unshipped module_test/ silently failed the ENTIRE module's evaluation -
// no sheets, no data models, nothing - for every user, not just Quench users).
Hooks.once('quenchReady', async (quench) => {
    const {registerTestSuites} = await import("../module_test/quench/test-suites.test.mjs");
    registerTestSuites(quench);
})


Hooks.once('init', async function () {


    game.swse = {
        SWSEActor,
        SWSEItem,
        rollVariable,
        rollItem,
        makeAttack,
        generateCompendiums, deleteEmptyCompendiums, clearEmptyCompendiums, deleteActorsByName,
        toggleActiveEffect,
        exportLearnedAliases, clearLearnedAliases,
        replaceIcons,
        applications: {
            SWSECompendiumBrowser,
            StatblockImportApp
        }
    };


    /**
     * Set an initiative formula for the system
     * @type {String}
     */
    CONFIG.Combat.initiative = CONFIG.Combat.initiative ?? {};
    CONFIG.Combat.initiative.formula = "1d20 + @initiative";
    CONFIG.Combat.initiative.decimals = 2;


    registerSystemSettings();
    registerHandlebarsHelpers();
    initializeStatusEffects(CONFIG)
    initializeDragRuler();
    initializePolyglot();
    initializeCompendiumButtons();
    initializeStatblockImportButton();
    initializeForcePointReroll();

    Hooks.on("updateCombat", (combat, updateData, updateOptions)=>{
        //console.log(combat.combatant.actor.name)
        if(updateOptions.direction > 0){
            //combat.nextCombatant.actor.startOfTurn(updateData);
        }

    })

    // Define custom Entity classes
    CONFIG.SWSE = SWSE;
    CONFIG.Actor.documentClass = SWSEActor;
    CONFIG.Actor.dataModels.character = CharacterDataModel;
    CONFIG.Actor.dataModels.npc = CharacterDataModel;
    CONFIG.Actor.dataModels.vehicle = VehicleDataModel;
    //CONFIG.Actor.dataModels["npc-vehicle"] = VehicleDataModel;
    CONFIG.Actor.dataModels.beast = BeastDataModel;
    CONFIG.Item.documentClass = SWSEItem;
    CONFIG.Item.dataModels.weapon = WeaponData;
    CONFIG.Item.dataModels.armor = ArmorData;
    CONFIG.Item.dataModels.equipment = EquipmentData;
    CONFIG.Item.dataModels.feat = FeatData;
    CONFIG.Item.dataModels.talent = TalentData;
    CONFIG.Item.dataModels.class = ClassData;
    CONFIG.Item.dataModels.species = SpeciesData;
    CONFIG.Item.dataModels.trait = TraitData;
    CONFIG.Item.dataModels.beastAttack = BeastAttackData;
    CONFIG.Item.dataModels.vehicleTemplate = VehicleTemplateData;
    CONFIG.Item.dataModels.upgrade = UpgradeData;
    CONFIG.Item.dataModels.forcePower = BaseCategoriesSourceData;
    CONFIG.Item.dataModels.starShipManeuver = BaseCategoriesSourceData;
    CONFIG.Item.dataModels.starshipManeuver = BaseCategoriesSourceData;
    CONFIG.Item.dataModels.affiliation = BaseCategoriesSourceData;
    CONFIG.Item.dataModels.forceTechnique = BaseCategoriesSourceData;
    CONFIG.Item.dataModels.forceSecret = BaseCategoriesSourceData;
    CONFIG.Item.dataModels.forceRegimen = BaseCategoriesSourceData;
    CONFIG.Item.dataModels.classFeature = BaseSourceData;
    CONFIG.Item.dataModels.beastSense = BaseCategoriesSourcePrerequisitesData;
    CONFIG.Item.dataModels.beastType = BaseCategoriesSourcePrerequisitesData;
    CONFIG.Item.dataModels.beastQuality = BaseCategoriesSourcePrerequisitesData;
    CONFIG.Item.dataModels.template = BaseModData;
    CONFIG.Item.dataModels.language = BaseOnlyData;
    CONFIG.Item.dataModels.vehicleSystem = VehicleSystemData;
    CONFIG.Item.dataModels.implant = ImplantData;
    CONFIG.Item.dataModels["droid system"] = DroidSystemData;
    CONFIG.Item.dataModels.hazard = HazardData;
    CONFIG.Item.dataModels.vehicleBaseType = VehicleBaseTypeData;
    CONFIG.Token.hudClass = SWSETokenHud;
    CONFIG.Token.documentClass = SWSETokenDocument;
    CONFIG.ActiveEffect.documentClass = SWSEActiveEffect;

    //CONFIG.debug.hooks = true

    foundry.applications.apps.DocumentSheetConfig.registerSheet(ActiveEffect, "swse", SWSEActiveEffectConfig, { makeDefault: true })
    foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, "swse", SWSEActorSheet, {
        label: "SWSE Actor Sheet",
        types: ["character", "npc", "vehicle", "vehicle-npc", "beast"], // adjust types as appropriate for your system
        makeDefault: true
    });
    foundry.applications.apps.DocumentSheetConfig.registerSheet(Item, "swse", SWSEItemSheet, {
        label: "SWSE Item Sheet",
        makeDefault: true
    });



    await foundry.applications.handlebars.loadTemplates([
        'systems/swse/templates/import/statblock-import.hbs',
        'systems/swse/templates/actor/parts/actor-affiliations.hbs',
        'systems/swse/templates/actor/parts/actor-summary.hbs',
        'systems/swse/templates/actor/parts/beast-summary.hbs',
        'systems/swse/templates/actor/parts/actor-weapon-armor-summary.hbs',
        'systems/swse/templates/actor/parts/skills/actor-skills.hbs',
        'systems/swse/templates/actor/parts/skills/skill-row.hbs',
        'systems/swse/templates/actor/parts/actor-classes.hbs',
        'systems/swse/templates/actor/parts/actor-equipment.hbs',
        'systems/swse/templates/actor/parts/equipment-row.hbs',
        'systems/swse/templates/actor/parts/actor-ability-scores.hbs',
        'systems/swse/templates/actor/parts/actor-health.hbs',
        'systems/swse/templates/actor/parts/actor-condition.hbs',
        'systems/swse/templates/actor/parts/actor-portrait.hbs',
        'systems/swse/templates/actor/parts/actor-darkside.hbs',
        'systems/swse/templates/actor/parts/actor-defenses.hbs',
        'systems/swse/templates/actor/parts/actor-defense-block.hbs',
        'systems/swse/templates/actor/parts/item-entry.hbs',
        'systems/swse/templates/actor/parts/item-list.hbs',
        'systems/swse/templates/actor/vehicle/vehicle-summary.hbs',
        'systems/swse/templates/actor/vehicle/vehicle-stations.hbs',
        'systems/swse/templates/actor/vehicle/vehicle-station.hbs',
        'systems/swse/templates/actor/parts/attack/attack-dialogue.hbs',
        'systems/swse/templates/actor/parts/attack/single-attack.hbs',
        'systems/swse/templates/actor/parts/attack/weapon-block.hbs',
        'systems/swse/templates/actor/parts/attack/combat-toggle.hbs',
        'systems/swse/templates/item/parts/levels.hbs',
        'systems/swse/templates/item/parts/providedItem.hbs',
        'systems/swse/templates/item/parts/providedItems.hbs',
        'systems/swse/templates/item/parts/summary.hbs',
        'systems/swse/templates/item/parts/item-sections.hbs',
        'systems/swse/templates/item/parts/stats/weapon.hbs',
        'systems/swse/templates/item/parts/stats/armor.hbs',
        'systems/swse/templates/item/parts/stats/equipment.hbs',
        'systems/swse/templates/item/parts/stats/upgrade.hbs',
        'systems/swse/templates/item/parts/stats/implant.hbs',
        'systems/swse/templates/item/parts/stats/droid-system.hbs',
        'systems/swse/templates/item/parts/stats/vehicle-system.hbs',
        'systems/swse/templates/item/parts/prerequisites.hbs',
        'systems/swse/templates/item/parts/prerequisite.hbs',
        'systems/swse/templates/change/change-list.hbs',
        'systems/swse/templates/change/change.hbs',
        'systems/swse/templates/actor/vehicle/vehicle-template.hbs',
        'systems/swse/templates/actor/vehicle/vehicle-crew.hbs',
        'systems/swse/templates/credits/credit-chip.hbs',
        'systems/swse/templates/settings/setting.hbs',
        'systems/swse/templates/settings/sheet-size.hbs',
        'systems/swse/templates/actor/parts/attack/attack-chat-card.hbs',
        'systems/swse/templates/actor/parts/attack/damage-only-chat-card.hbs',
        'systems/swse/templates/roll/card-roll.hbs',
        'systems/swse/templates/actor/parts/attack/attack-dialogue.hbs',
        'systems/swse/templates/actor/parts/attack/attack-dialogue-single-attack.hbs',
        'systems/swse/templates/roll/roll-tooltip.hbs',
        'systems/swse/templates/active-effect/active-effect-list.hbs',
        'systems/swse/templates/common/select.hbs',
        'systems/swse/templates/common/rollable.hbs',
        'systems/swse/templates/actor/parts/armor-block.hbs']);

        //
        // if (!game.server) return;
        //
        // const app = game.server.app;
        //
        // app.get("/my-module/hello", (req, res) => {
        //     res.json({
        //         ok: true,
        //         message: "hello from foundry"
        //     });
        // });
        //
        // app.post("/my-module/data", express.json(), (req, res) => {
        //     console.log(req.body);
        //
        //     res.json({
        //         received: req.body
        //     });
        // });
});

Hooks.once("ready", () => {
    game.socket.on("module.my-module", async (payload) => {
        console.log("Received:", payload);

        if (payload.action === "createActor") {
            await Actor.create({
                name: payload.name,
                type: "character"
            });
        }
    });

    removeAgeTraitsFromWorld().then(() => {});
    replaceIconsOnce().catch(error => {
        console.error("SWSE | The pictures were not all updated. It tries again the next time the world opens.", error);
        ui.notifications.error("SWSE | The pictures were not all updated; the console has the reason. It tries again the next time the world opens.");
    });
});

/**
 * One-time cleanup of the age-category traits, which have been removed from the system.
 *
 * Species used to grant all six (Child/Young adult/Adult/Middle age/Old/Venerable) at once, each
 * gated by an AGE prerequisite that never resolved - it read `system.age`, but the field had long
 * since moved to `system.details.age`. So every band was granted and every modifier applied at
 * once, totalling STR -10, CON -10, DEX -8 and INT/WIS/CHA +1 on any affected character.
 *
 * Removing them from the compendium doesn't help actors that already have embedded copies, and a
 * hosted world can't be fixed by running a script locally, so this sweeps the world once and
 * records a flag so it never runs again.
 */
async function removeAgeTraitsFromWorld() {
    if (!game.user.isGM) return;
    if (game.settings.get("swse", "ageTraitsRemoved")) return;

    const AGE_TRAITS = ["Child", "Young adult", "Adult", "Middle age", "Old", "Venerable"];
    let actorsTouched = 0, itemsRemoved = 0;
    for (const actor of game.actors) {
        // Match on type as well as name so a same-named non-trait item is never caught.
        const ids = actor.items.filter(i => i.type === "trait" && AGE_TRAITS.includes(i.name)).map(i => i.id);
        if (!ids.length) continue;
        await actor.deleteEmbeddedDocuments("Item", ids);
        actorsTouched++;
        itemsRemoved += ids.length;
    }

    await game.settings.set("swse", "ageTraitsRemoved", true);
    if (itemsRemoved) {
        const message = `SWSE | Removed ${itemsRemoved} age trait(s) from ${actorsTouched} actor(s). Ability scores affected by the stacked age modifiers are now correct.`;
        console.log(message);
        ui.notifications.info(message);
    }
}


function deleteActorsByName(name){
    game.actors.filter(actor => actor.name === name).forEach(actor => actor.delete())
}

function getHitOptionHTML(target, attack, tokenId) {
    let hit = target.defense.reflex.total <= attack;

    return `<h4>Target: ${target.name} (Reflex Defense: ${target.defense.reflex.total})</h4>
<div class="flex flex-col" data-type="target" data-target="${tokenId}">
    <div>
        <label>Hit: <input data-attribute="target-hit" type="checkbox" ${hit ? "checked" : ""}></label>
    </div>
    <div class="panel">
        <label>Damage Resistance</label>
        <div class="flex flex-row" >
            <label>Additional:<input data-attribute="additional-damage-resistance" type="number"></label> 
            <label>Bypass:<input data-attribute="bypass-damage-resistance" type="checkbox"></label>
        </div>
    </div>
    
    <div class="panel">
        <label>Shield Rating</label>
        <div class="flex flex-row" >
            <label>Additional:<input data-attribute="additional-shield-rating" type="number"></label>
            <label>Bypass:<input data-attribute="bypass-shields" type="checkbox"></label>
        </div>
    </div>
    
</div>`;
}


async function selectTargetList(originallyTargeted, currentlyTargeted) {
    if (!(originallyTargeted.length > 0 && currentlyTargeted.length > 0)) {
        return originallyTargeted.length > 0 ? originallyTargeted : currentlyTargeted;
    }
    const sortedOriginal = originallyTargeted.map(a=> a.name).sort();
    const sortedCurrent = currentlyTargeted.map(a=> a.name).sort();
    if(sortedOriginal.every((val, index) => val === sortedCurrent[index])){
        return originallyTargeted;
    }
    let response = await openTargetListResolutionDialog(sortedOriginal, sortedCurrent)

    return response === "Original" ? originallyTargeted : currentlyTargeted;
}

async function openTargetListResolutionDialog(sortedOriginal,sortedCurrent) {
    return new Promise((resolve) => {
        new Dialog({
            title: "Target Selection",
            content: `<p>Do you want to attack the originally selected targets or the current targets?</p>
<div class="flex flex-row">
<div><ul><li>`+ sortedOriginal.join("</li><li>")+`</li></ul></div>
<div><ul><li>`+ sortedCurrent.join("</li><li>")+`</li></ul></div>
</div>`,
            buttons: {
                original: {
                    label: "Original",
                    callback: () => resolve("Original")
                },
                current: {
                    label: "Current",
                    callback: () => resolve("Current")
                }
            },
            default: "original",
            close: () => resolve("Original") // Optional: handle dialog close without button press
        }).render(true);
    });
}

const applyAttack = async (event) => {
    let element = $(event.currentTarget);
    let type = element.data("type")

    const attackSummaries = element.data("attackSummary") || [];
    let actorUUIDs = attackSummaries.map(a=>a.uuid);
    let targetActors = game.actors.filter(actor => actorUUIDs.includes(actor.uuid)).reduce((actorMap, actor) => {actorMap[actor.uuid] = actor; return actorMap}, {})

    canvas.tokens.placeables
        .filter(token => actorUUIDs.includes(token.actor?.uuid))
        .map(token => token.actor)
        .reduce((actorMap, actor) => {actorMap[actor.uuid] = actor; return actorMap}, targetActors)

    const base = element.data("apply") ?? null;
    const applications = planApplications(type, {
        selected: (canvas.tokens?.controlled ?? []).map(token => token.actor).filter(actor => !!actor),
        summaries: attackSummaries,
        base,
        resolveActor: uuid => targetActors[uuid]
    });
    if (applications.length === 0) {
        ui.notifications.warn(base
            ? "Select a token on the map, then click the button again."
            : "This card was rolled before the chat card update and applies only to the targets recorded when it was rolled. Roll again to apply it to a selected token.");
        return;
    }

    for (const application of applications) {
        if (type === "heal") {
            await application.actor.applyHealing({heal: application.amount})
        } else {
            await application.actor.applyDamage({
                damage: application.amount,
                affectDamageThreshold: true,
                damageType: application.damageType,
                lightsaber: application.lightsaber,
                skipShields: false,
                skipDamageReduction: false
            })
        }
    }
}

Hooks.on('renderChatMessageHTML', (message, html) => {
    if (message.flags?.swse?.context?.type === "attack-roll") {
        $(html).find('[data-action="apply-attack"]').click(applyAttack.bind(this));
    }
})

// Damage and healing reach an actor through a chat message, because a player cannot update an actor
// they do not own. Actor#applyDamage and #applyHealing post it; the active GM's client applies it
// here and marks it resolved. The message stays in chat as the result line. Messages run one at a
// time: two hits on one actor would otherwise both subtract from the same HP value.
let damageResults = Promise.resolve();

function resolveDamageResult(message) {
    damageResults = damageResults.then(async () => {
        const context = message.flags?.swse?.context;
        if (context?.type !== "damage-result" || context.resolved || !game.user.isActiveGM) return;
        if (!game.messages.has(message.id)) return;
        const target = await fromUuid(context.damageTarget) ?? game.actors.get(context.damageTarget);
        if (!target) {
            ui.notifications.warn(`Could not find ${message.speaker.alias} to apply this result. It stays unapplied until the actor exists.`);
            return;
        }
        await target.resolveDamage(context.damage);
        await message.update({"flags.swse.context.resolved": true});
    }).catch(error => console.error("SWSE | could not apply a damage result", error));
    return damageResults;
}

Hooks.on("createChatMessage", resolveDamageResult);

// Results posted while no GM was connected wait in chat until one is.
Hooks.once("ready", () => {
    for (const message of game.messages) resolveDamageResult(message);
});

Hooks.on("ready", async function () {


    let startTime = new Date();
    game.generated = {};
    game.generated.species = {}
    game.generated.species.replicaDroidChoices = []
    game.generated.weapon = {}
    game.generated.weapon.exoticWeapons = [];
    game.generated.weapon.exoticMeleeWeapons = [];
    game.generated.weapon.exoticRangedWeapons = [];

    // An async executor inside `new Promise` swallows its own rejection: the promise never settles
    // and nothing reports the failure. An async IIFE rejects normally, so the catch below runs.
    game.generated.species.replicaDroidChoices = (async () => {
        const replicaDroidChoices = [];
        for (const pack of game.packs.filter(p => p.metadata.name.toLowerCase().includes("species"))) {
            let indices = await pack.getIndex()
            for (const index of indices.filter(i => i.type === "species")) {
                const entity = await pack.getDocument(index._id)
                if (entity.changes?.filter(c => c.key === "isDroid" && (c.value === "true" || c.value === true)).length > 0) continue;

                let attributes = [];
                for (const change of entity.changes || []) {
                    attributes.push({key: change.key, value: change.value});
                }
                replicaDroidChoices.push({name: entity.name, attributes: attributes});
            }
        }
        return replicaDroidChoices;
    })().then(result => game.generated.species.replicaDroidChoices = result)
        .catch(error => {
            console.error("SWSE | could not build the replica droid choices", error);
            game.generated.species.replicaDroidChoices = [];
        });

    // Same fix as above, plus the inner .then() chains had no rejection handler of their own, so a
    // single unreadable pack left the exotic weapon lists silently short. Packs are still read in
    // parallel; only the error path changes.
    (async () => {
        await Promise.all(game.packs.filter(() => true).map(async pack => {
            const index = await pack.getIndex();
            await Promise.all(index.filter(i => i.type === "weapon" || i.type === "template")
                    .map(async i => {
                        const entity = await pack.getDocument(i._id);
                        ///list all exotic weapons
                        if (entity.type === 'weapon') {
                            let subTypeKey = entity._source.system.subtype.toLowerCase();
                            if (subTypeKey.includes('exotic')) {
                                game.generated.weapon.exoticWeapons.push(entity.name);
                                if(subTypeKey.includes('melee')){
                                    game.generated.weapon.exoticMeleeWeapons.push(entity.name);
                                } else {
                                    game.generated.weapon.exoticRangedWeapons.push(entity.name);
                                }
                            } else {
                                let exoticWeaponTypes = getInheritableAttribute({
                                    entity,
                                    attributeKey: "exoticWeapon",
                                    reduce: "VALUES"
                                })
                                game.generated.weapon.exoticWeapons.push(...exoticWeaponTypes);
                            }
                        } else if (entity.type === 'template') {
                            let exoticWeaponTypes = getInheritableAttribute({
                                entity,
                                attributeKey: "exoticWeapon",
                                reduce: "VALUES"
                            })
                            game.generated.weapon.exoticWeapons.push(...exoticWeaponTypes);
                        }
                    }));
        }));
    })().catch(error => console.error("SWSE | could not build the exotic weapon lists", error));

    game.generated.autoItemMapping = new Map();
    const automaticItemsWhenItemIsAdded = game.settings.get("swse", "automaticItemsWhenItemIsAdded");
    if (automaticItemsWhenItemIsAdded) {
        automaticItemsWhenItemIsAdded.split(",").forEach(entry => {
            const toks = entry.split(">").map(e => e.trim())

            let triggerItemSplit = toks[0].split(":")
            const triggerItem = {name: triggerItemSplit[1], type: triggerItemSplit[0].toLowerCase()};
            let bonusItemSplit = toks[1].split(":")
            const bonusItem = {name: bonusItemSplit[1], type: bonusItemSplit[0].toLowerCase()};
            game.generated.autoItemMapping.computeIfAbsent(getEntityKey(triggerItem), () => [bonusItem])
        })
    }


    console.log("TOTAL TIME FOR GENERATED FIELDS " + (new Date().getMilliseconds() - startTime.getMilliseconds()) + "ms");
});




if (!Map.prototype.computeIfAbsent) {
    Map.prototype.computeIfAbsent = function (key, mappingFunction) {
        if (!this.has(key)) {
            this.set(key, mappingFunction.call(key))
        }
        return this.get(key);
    };
}

Array.prototype.distinct = function () {
    return this.filter((value, index, self) => {
        if ("object" === typeof value) {
            let keys = Object.keys(value);
            let foundIndex = self.findIndex((val, i, s) => {
                if (Object.keys(val).length !== keys.length) {
                    return false
                }

                for (let key of keys) {
                    if (value[key] !== val[key]) {
                        return false;
                    }
                }
                return true;
            });
            return foundIndex === index
        } else {
            return self.indexOf(value) === index
        }
    })
}

function getHumanReadable(prerequisite) {
    if (prerequisite.type.toLowerCase() === "range") {
        return "Requires " + prerequisite.requirement + " range.";
    }

    return prerequisite.type + " " + prerequisite.requirement;
}

function getTitle(term) {
    if(!term.options.prerequisites || term.options.prerequisites.length === 0){
        return "";
    }

    let titles = []
    for (const prerequisite of term.options.prerequisites) {
        titles.push(getHumanReadable(prerequisite));
    }

    return ` title="${titles.join(", ")}" `;
}

if(Roll.prototype.formattedFormula === undefined){
    Object.defineProperty(Roll.prototype, 'formattedFormula', {
        get: function () {
            const renderedExpressions = [];
            for (const term of this.terms) {
                const classes = [];
                const title = getTitle(term);
                const flavor = term.options.flavor ? ` [${term.options.flavor}]` : "";
                if(term.options.prerequisites && term.options.prerequisites.length > 0){
                    classes.push("conditional-term");
                }


                    const asterix = term.options.prerequisites && term.options.prerequisites.length > 0 ? "*" : "";
                    renderedExpressions.push(`<span class="${classes.join(" ")}"${title}>${term.expression}${flavor}${asterix}</span>`);

            }

            return renderedExpressions.join("");
        }
    })
}

//TODO reference for formatting of formulas, delete when done
//    get renderFormulaHTML(){
//         let response = "";
//         for(let term of this.roll.terms){
//             let expression1 = term.expression;
//             let expression = `<span>${expression1}</span>`;
//             if(term.options.flavor){
//                 expression = `<span title="${term.options.flavor}">${expression1}</span>`
//             }
//             response += expression;
//         }
//         return response
//     }
//     get renderWeaponBlockFormulaHTML(){
//         let response = "";
//         for(let term of this.roll.terms){
//             let expression1 = term.expression;
//             let expression = `<span>${expression1}</span>`;
//             if(term.options.flavor){
//                 expression = `<span title="${term.options.flavor}">${expression1}</span>`
//             }
//             if(term instanceof foundry.dice.terms.Die){
//                 for(const additionalTerm of this.additionalTerms){
//                     expression += `<span>/</span><span>${additionalTerm.expression}</span>`
//                 }
//             }
//             response += expression;
//         }
//         return response
//     }

/**
 * Convert a string to Title Case where the first letter of each word is capitalized
 * @memberof String.prototype
 * @returns {string}
 */
// String.prototype.titleCase = function () {
//     if (!this.length) return this;
//     return this.toLowerCase().split(' ').reduce((parts, word) => {
//         if (!word) return parts;
//         const title = word.replace(word[0], word[0].toUpperCase());
//         parts.push(title);
//         return parts;
//     }, []).join(' ').split('(').reduce((parts, word) => {
//         if (!word) return parts;
//         const title = word.replace(word[0], word[0].toUpperCase());
//         parts.push(title);
//         return parts;
//     }, []).join('(');
// };


Hooks.on("hotbarDrop", async (bar, data, slot) => {

    let type = data.type.toLowerCase();
    if (type === "skill" || type === "ability") {
        await createVariableMacro(data, slot);
        return false;

    }
    if (type === "item") {
        await createItemMacro(data, slot);
        return false;

    }
    if (type === "attack") {
        await createAttackMacro(data, slot);
        return false;

    } if(type === "activeeffect"){
        await createEffectToggleMacro(data, slot);
        return false;
    }
    return true;
});


async function createVariableMacro(data, slot) {
    let actorId = data.actorId;
    const actor = getActorFromId(actorId);
    if (!actor) return;

    const command = `game.swse.rollVariable("${actorId}", "${data.variable}");`;
    const name = `${actor.name}: ${data.label}`
    let macro = game.macros._source.find((m) => m.name === name && m.command === command);
    if (!macro) {
        macro = await Macro.create(
            {
                name: name,
                type: "script",
                img: "systems/swse/icon/skill/default.png",
                command: command,
                flags: {"swse.skillMacro": true},
            },
            {displaySheet: false}
        );
    }

    await game.user.assignHotbarMacro(macro, slot);
}

async function createItemMacro(data, slot) {
    let actorId = data.actorId;

    const actor = getActorFromId(actorId);
    if (!actor) return;

    let img = "systems/swse/icon/skill/default.png";

    if (data.img) {
        img = data.img;
    }
    let id = [];
    if (data.label === 'Unarmed Attack') {
        id.push({id: 'Unarmed Attack'});
    } else {
        id.push({id: data.itemId, provider: data.provider});
    }

    const command = `game.swse.rollItem("${actorId}", [${id.map(id => `{id:"${id.id}",provider:"${id.provider}"}`).join(`","`)}]);`;
    const name = `${actor.name}: ${data?.data?.name || data.label}`
    let macro = game.macros.find((m) => m.name === name && m.command === command);
    if (!macro) {
        macro = await Macro.create(
            {
                name: name,
                type: "script",
                img: img,
                command: command,
                flags: {"swse.itemMacro": true},
            },
            {displaySheet: false}
        );
    }

    await game.user.assignHotbarMacro(macro, slot);
}

function getNumericArray(start, end) {
    let array = [];
    for (let i = start; i <= end; i++) {
        array.push(i);
    }
    return array;
}

function getAvailableMacroSlot() {
    const user = game.users.get(game.userId)
    const hotbar = Object.entries(user.hotbar).filter(i => !!game.macros.get(i[1])).map(i => toNumber(i[0]))
    return getNumericArray(1, 50).find(i => !hotbar.includes(i))
}

/**
 * Creates an attack macro for the given data and assigns it to a specified hotbar slot.
 *
 * @param {Object} data - The data required to create the attack macro.
 * @param {string} data.actorId - The ID of the actor associated with the macro. deprecated -> use actorUUID
 * @param {string} data.actorUUID - The UUID of the actor associated with the macro.
 * @param {Array} data.attackKeys - A list of keys representing the available attacks.
 * @param {Array} data.attacks - A list of attacks associated with the actor.
 * @param {Object} data.changes - Any changes or modifications relevant to the macro creation.
 * @param {string} [data.macroName] - Optional custom name for the macro. Defaults to a combination of the actor's name and the label.
 * @param {string} data.actorName - The name of the actor to be displayed in the macro name.
 * @param {string} data.label - A label or descriptor for the macro name.
 * @param {string} [data.img] - Optional image to use for the macro. Defaults to the system's default image.
 * @param {number} [slot=getAvailableMacroSlot()] - The hotbar slot where the macro will be assigned. Defaults to the first available slot.
 * @return {Promise<void>} Resolves when the macro is created and assigned successfully, or if the macro already exists.
 */
export async function createAttackMacro(data, slot = getAvailableMacroSlot()) {
    let context = {
        actorId: data.actorId,
        actorUUID: data.actorUUID,
        attackKeys: data.attackKeys,
        attacks: data.attacks,
        changes: data.changes,
    };
    const command = `game.swse.makeAttack(${JSON.stringify(context)});`;
    const name = data.macroName ? data.macroName : `${data.actorName}: ${(data.label)}`
    if (game.macros.find((m) => m.name === name && m.command === command)) {
        return;
    }
    let macro = await Macro.create(
        {
            name: name,
            type: "script",
            img: data.img || "systems/swse/icon/skill/default.png", //should refer constant
            command: command,
            flags: {"swse.itemMacro": true},
        },
        {displaySheet: false}
    );
    await game.user.assignHotbarMacro(macro, slot);
}

export async function createEffectToggleMacro(data, slot) {
    let actorId = data.actorId;

    const actor = getActorFromId(actorId);
    if (!actor) return;

    if (!slot) {
        slot = getAvailableMacroSlot();
    }

    let img = "systems/swse/icon/skill/default.png";

    const effect = actor.applicableEffects().find(e =>e.id === data.effectId)

    if (effect.img) {
        img = effect.img;
    }
    if (data.img) {
        img = data.img;
    }


    const command = `game.swse.toggleActiveEffect("${data.actorId}", "${data.effectId}");`;
    const name =  effect.parent instanceof SWSEItem ? `${actor.name}: ${effect.parent.name}: ${effect.name}` : `${actor.name}: ${effect.name}`
    let macro = game.macros.find((m) => m.name === name && m.command === command);
    if (!macro) {
        macro = await Macro.create(
            {
                name: name,
                type: "script",
                img: img,
                command: command,
                flags: {"swse.effectToggle": true},
            },
            {displaySheet: false}
        );
    }

    await game.user.assignHotbarMacro(macro, slot);
}

function toggleActiveEffect(actorId, effectId){
    game.actors.get(actorId)?.toggleStatusEffect(effectId)
}


function rollItem(actorId, itemIds) {
    const actor = getActorFromId(actorId);
    if (!actor) {
        const msg = `${actorId} not found`;
        console.warn(msg);
        return ui.notifications.error(msg);
    }
    return actor.rollOwnedItem(itemIds);
}

function rollAttack(actorId, itemIds) {
    const actor = getActorFromId(actorId);
    if (!actor) {
        const msg = `${actorId} not found`;
        console.warn(msg);
        return ui.notifications.error(msg);
    }
    return actor.attack.makeAttack({type: (itemIds.length === 1 ? "singleAttack" : "fullAttack"), items: itemIds});
}

async function rollVariable(actorId, variable) {
    const actor = getActorFromId(actorId);
    if (!actor) {
        const msg = `${actorId} not found`;
        console.warn(msg);
        return ui.notifications.error(msg);
    }

    // A skill or ability rolls its labelled formula, as it does from the sheet; anything else
    // rolls what resolvedVariables holds.
    const skill = Object.values(actor.system.skills ?? {})
        .flatMap(s => [s, ...(s?.situationalSkills ?? [])])
        .find(s => s?.variable === variable);
    const ability = Object.entries(actor.system.abilities ?? {})
        .find(([key]) => `@${key.toUpperCase()}ROLL` === variable)?.[1];
    let rollStr = skill?.rollFormula ?? ability?.rollFormula ?? actor.resolvedVariables.get(variable);
    let label = actor.resolvedLabels.get(variable);
    let notes = actor.resolvedNotes.get(variable) || [];
    let flavor = checkTitle(label, actorSkillNames(actor));

    if (variable.startsWith('@Initiative') && game.combat) {
        await actor.rollInitiative({
            createCombatants: false,
            rerollInitiative: true
        })
    } else {
        let roll = new Roll(rollStr);
        await roll.roll()

        let content = buildRollContent(rollStr, roll, notes);


        let speaker = ChatMessage.getSpeaker({actor});
        let messageData = {
            user: game.user.id,
            speaker,
            flavor,
            style: CONST.CHAT_MESSAGE_STYLES.OTHER,
            content,
            sound: CONFIG.sounds.dice,
            // Must be `rolls`, not `roll`: ChatMessage's schema only has the array field, so a
            // lone `roll` key is silently dropped and the message never counts as a roll -
            // which is what stopped Dice So Nice animating rolls made from a macro.
            rolls: [roll]
        }

        let cls = getDocumentClass("ChatMessage");
        let msg = new cls(messageData);
        let rollMode = false;

        cls.create(msg, {rollMode});
    }
}

Hooks.on('renderChatMessageHTML', (chatItem, html) => {
    $(html).find(".toggle-hide").on("click", (ev) => {
        let nodes = $(ev.currentTarget)[0].parentElement.childNodes;
        for (let node of nodes) {
            if (node?.classList?.contains("hideable")) {
                console.log(node);
                if (node.classList.contains("hide")) {
                    node.classList.remove("hide");
                } else {
                    node.classList.add("hide");
                }
            }
        }
    });
//add things you want to like to chat messages here
});