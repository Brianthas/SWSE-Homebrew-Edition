// What a check's result sets off besides its total. Shared by the sheet's rolls and a Force Point
// reroll of their cards.
import {getInheritableAttribute} from "../attribute-helper.mjs";

/**
 * Homebrew: with Exceptional Skill, a natural 2 to 7 counts as an 8. Changes the roll in place.
 *
 * @param roll {Roll} an evaluated roll
 * @returns {string[]} a note for the chat card when it applied, otherwise nothing
 */
export function applyExceptionalSkill(roll) {
    const notes = [];
    for (const die of roll.dice) {
        if (die.faces === 20 && die.total > 1 && die.total < 8) {
            const difference = 8 - die.total
            roll._total = roll._total + difference;
            die.results = [{result: 8, active: true}]
            notes.push("Exceptional Skill")
        }
    }
    return notes;
}

/**
 * Homebrew: an item can declare healing it delivers on a successful check, as `healing`
 * changes shaped "DC:formula" - the same "DC:text" shape the existing `check` key uses, so
 * Vital Transfer reads:
 *
 *     healing = 15:2 * @level
 *     healing = 20:3 * @level
 *     healing = 25:4 * @level
 *
 * The highest DC the check beat wins. The formula is evaluated against each *targeted*
 * actor's own data, not the caster's, because Vital Transfer heals a multiple of the
 * target's character level - @level is the target's total character level.
 *
 * Healing goes through SWSEActor#applyHealing, which posts a message the active GM resolves,
 * so a player can heal another player's character without needing update permission on it.
 *
 * On a reroll, pass what the replaced roll returned as `healed`. The same targets then receive only
 * what the new result adds. Healing already given is never taken back.
 *
 * @param item {SWSEItem} the item being rolled
 * @param rollTotal {number} the check result
 * @param before {{uuid: string, amount: number}[]} each target of the replaced roll and what it received
 * @returns {Promise<{notes: string[], healed: {uuid: string, amount: number}[]}>} notes for the chat
 *          card, and each target with the healing it has received so far
 */
export async function applyItemHealing(item, rollTotal, before = []) {
    const entries = getInheritableAttribute({entity: item, attributeKey: "healing", reduce: "VALUES"})
        .map(entry => {
            const separator = entry.indexOf(":");
            return separator < 0 ? null : {dc: parseInt(entry.slice(0, separator)), formula: entry.slice(separator + 1).trim()};
        })
        .filter(entry => entry && !isNaN(entry.dc) && entry.formula);

    if (!entries.length) return {notes: [], healed: []};

    // Targeted tokens, not selected ones: the caster's own token is normally the selected
    // one, and every healing power in the system targets someone else.
    const targets = before.length
        ? before.map(({uuid, amount}) => ({actor: fromUuidSync(uuid), amount})).filter(({actor}) => !!actor)
        : Array.from(game.user.targets).map(token => ({actor: token.actor, amount: 0})).filter(({actor}) => !!actor);
    const healed = targets.map(({actor, amount}) => ({uuid: actor.uuid, amount}));

    const met = entries.filter(entry => rollTotal >= entry.dc);
    if (!met.length) {
        const notes = [`No healing: the check did not reach DC ${Math.min(...entries.map(e => e.dc))}.`];
        for (const {actor, amount} of targets) {
            if (amount) notes.push(`<b>${actor.name}</b> keeps the <b>${amount}</b> hit points from the first roll.`);
        }
        return {notes, healed};
    }

    const best = met.reduce((a, b) => b.dc > a.dc ? b : a);

    if (!targets.length) return {notes: [`<b>DC ${best.dc}</b> healing is available - target a token and roll again to apply it.`], healed};

    const notes = [];
    for (const [i, {actor: target, amount}] of targets.entries()) {
        try {
            const healRoll = await new Roll(best.formula, {...target.system, level: target.characterLevel}).roll();
            const more = healRoll.total - amount;
            if (more > 0) {
                await target.applyHealing({heal: more});
                healed[i].amount = healRoll.total;
            }
            notes.push(!amount ? `Heals <b>${target.name}</b> for <b>${healRoll.total}</b> hit points (DC ${best.dc}).`
                : more > 0 ? `Heals <b>${target.name}</b> for <b>${more}</b> more hit points, <b>${healRoll.total}</b> in all (DC ${best.dc}).`
                : `<b>${target.name}</b> keeps the <b>${amount}</b> hit points from the first roll.`);
        } catch (e) {
            // A hand-typed healing formula that doesn't parse shouldn't take the whole roll
            // down with it - the check result still matters even if the healing can't apply.
            console.warn(`SWSE | could not apply healing "${best.formula}" from ${item.name} to ${target.name}`, e);
            notes.push(`Could not apply healing from ${item.name}: <code>${best.formula}</code> is not a valid formula.`);
        }
    }
    return {notes, healed};
}
