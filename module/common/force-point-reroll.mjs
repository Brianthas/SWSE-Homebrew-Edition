// House rule: a Force Point spent after a d20 roll rerolls it, and the new roll stands
// (HOUSERULES.md, Force Points). Right-clicking a d20 roll's chat card offers it. The card changes in
// place and keeps a line naming the total it replaced.
import {Attack} from "../actor/attack/attack.mjs";
import {attackCardView} from "../actor/attack/attack-card.mjs";
import {renderAttackCard} from "../actor/attack/attackDelegate.mjs";
import {buildRollContent} from "./chatMessageHelpers.mjs";
import {applyExceptionalSkill, applyItemHealing} from "./check-effects.mjs";
import {selectOption} from "./helpers.mjs";
import {manualRollNotes, rollFormula} from "./manual-roll.mjs";

function parse(content) {
    const card = document.createElement("div");
    card.innerHTML = content ?? "";
    return card;
}

/**
 * What kind of d20 card a message is: "attack", "check" (a card buildRollContent made), "plain" (a
 * roll Foundry draws itself, such as Initiative or /roll 1d20), or null for anything else.
 *
 * Null as well for cards made by an older version that lack what a reroll needs: attacks, Force
 * powers (their DC table could not be redrawn), and checks from before the .swse-check card.
 */
export function rerollKind(message) {
    const context = message.flags?.swse?.context;
    if (context?.type === "attack-roll") return context.attacks?.some(attack => attack.source) ? "attack" : null;

    const roll = message.rolls?.length === 1 ? message.rolls[0] : null;
    const madeFrom = roll?.options?.madeFrom;
    if (!roll || !/^\s*\d*d20/i.test(madeFrom?.formula ?? roll.formula)) return null;

    const card = parse(message.content);
    if (!card.children.length) return "plain";
    if (!card.querySelector(".swse-check")) return null;
    return card.querySelector(".force-power-result") && !madeFrom?.item ? null : "check";
}

export function canReroll(message) {
    return !!message
        && message.isContentVisible
        && message.canUserModify(game.user, "update")
        && message.speakerActor?.isOwner === true
        && rerollKind(message) !== null;
}

/**
 * Whose Force Point pays. A vehicle has none of its own: its attack is paid for by the crew member
 * who made it, and otherwise by the user's own character.
 */
function payerFor(message, operatorId) {
    const speaker = message.speakerActor;
    if (speaker.type !== "vehicle") return speaker;
    const operator = operatorId ? fromUuidSync(operatorId) : null;
    return operator?.isOwner && operator.type !== "vehicle" ? operator : game.user.character;
}

/** Daily Force Points go first, since they come back; then the pooled ones. Null with none left. */
export function forcePointPayment(system) {
    if (system?.forcePoints?.value > 0) return {"system.forcePoints.value": system.forcePoints.value - 1};
    if (system?.bonusForcePoints > 0) return {"system.bonusForcePoints": system.bonusForcePoints - 1};
    return null;
}

/** Whether the payer has a point to spend; warns when not. */
function hasForcePoint(payer) {
    if (forcePointPayment(payer?.system)) return true;
    ui.notifications.warn(payer ? `${payer.name} has no Force Points left.` : "This vehicle has no crew member of yours to spend a Force Point.");
    return false;
}

/** Throws the new dice in 3D. Dice So Nice throws them itself for a new message, not a changed one. */
async function throwDice(roll, message) {
    if (roll.options.manualEntry) return;
    await game.dice3d?.showForRoll(roll, game.user, true, message.whisper.length ? message.whisper : null, message.blind);
}

/** @returns {Promise<number|null>} which attack on the card to reroll; null when the picker is closed */
async function pickAttack(message) {
    const {attacks} = message.flags.swse.context;
    if (attacks.length === 1) return 0;
    // Names off the card, since a weapon on it may have been removed from the sheet since.
    const names = [...parse(message.content).querySelectorAll(".swse-card-title")].map(title => title.innerHTML);
    const picked = await selectOption(attacks.map((resolved, i) => ({
        value: i,
        display: `${i + 1}. ${names[i]}: ${resolved.attack.total}`
    })),{title: "Force Point Reroll", content: "<p>Reroll which attack?</p>", rejectClose: false}, {});
    return picked === null || picked === undefined ? null : Number(picked);
}

async function rerollAttack(message) {
    const index = await pickAttack(message);
    if (index === null) return;
    const {attacks} = message.flags.swse.context;

    const {source} = attacks[index];
    const attack = Attack.fromJSON(source.attack);
    if (!attack.item) {
        ui.notifications.warn("That weapon is no longer on the sheet, so its attack cannot be rerolled.");
        return;
    }
    const payer = payerFor(message, source.attack.operatorId);
    if (!hasForcePoint(payer)) return;
    const oldDie = attacks[index].attack.terms.find(term => term.faces === 20);
    const roll = await new Roll(`${oldDie.number}d20${(oldDie.modifiers ?? []).join("")}`).evaluate();
    await payer.update(forcePointPayment(payer.system));
    await throwDice(roll, message);
    if (!game.messages.has(message.id)) return;

    const old = attacks[index];
    const {damageRerolled, ...resolved} = await attack.resolveReroll(old, roll.terms[0], source.changes);
    resolved.rerolls = [...(old.rerolls ?? []),
        `Force Point reroll, was ${old.attack.total}.${damageRerolled ? " Damage rolled again." : ""}`];

    const card = parse(message.content);
    const section = parse(await renderAttackCard([attackCardView(resolved, attack)], {advantageMode: source.advantageMode}))
        .querySelector(".swse-card-attack");
    card.querySelectorAll(".swse-card-attack")[index].replaceWith(section);

    // makeAttack stores each attack's rolls as a pair, attack then damage.
    const rolls = [...message.rolls];
    rolls.splice(index * 2, 2, resolved.attack, resolved.damage);
    await message.update({
        content: card.innerHTML,
        rolls,
        "flags.swse.context.attacks": attacks.map((a, i) => i === index ? resolved : a)
    });
}

/**
 * Pays for and makes a check's new roll the way the first was made: same formula and Advantage, or
 * entered by the player. Null when there is no point to spend, the prompt was closed, or the card
 * was deleted while the dice rolled.
 */
async function rollAgain(message) {
    const payer = payerFor(message);
    if (!hasForcePoint(payer)) return null;
    const old = message.rolls[0];
    const madeFrom = old.options.madeFrom ?? {formula: old.formula};
    const roll = await rollFormula(madeFrom.formula, {}, {
        actor: message.speakerActor,
        label: "Force Point Reroll",
        advantageMode: madeFrom.advantageMode
    });
    // Checked again: a second card's reroll can spend the last point while a prompt is open.
    if (!roll || !hasForcePoint(payer)) return null;
    roll.options.madeFrom = {...madeFrom};
    await payer.update(forcePointPayment(payer.system));
    await throwDice(roll, message);
    return game.messages.has(message.id) ? roll : null;
}

async function rerollCheck(message) {
    const old = message.rolls[0];
    const {item: itemUuid, exceptionalSkill, healed} = old.options.madeFrom ?? {};
    const item = itemUuid ? fromUuidSync(itemUuid) : null;
    if (itemUuid && !item) {
        ui.notifications.warn("The item this roll came from is no longer on the sheet, so it cannot be rerolled.");
        return;
    }
    const roll = await rollAgain(message);
    if (!roll) return;

    const rollNotes = manualRollNotes(roll);
    if (exceptionalSkill) rollNotes.push(...applyExceptionalSkill(roll));
    if (item) {
        const healing = await applyItemHealing(item, roll.total, healed);
        rollNotes.push(...healing.notes);
        roll.options.madeFrom.healed = healing.healed;
    }
    const kept = [...parse(message.content).querySelectorAll(".swse-card-notes > div:not(.swse-roll-note)")].map(note => note.innerHTML);
    await message.update({
        content: buildRollContent(roll.formula, roll, [...kept, `Force Point reroll, was ${old.total}.`], item?.getRollFlavor(roll.total), rollNotes),
        rolls: [roll]
    });
}

async function rerollPlain(message) {
    const old = message.rolls[0];
    const roll = await rollAgain(message);
    if (!roll) return;

    await message.update({
        content: String(roll.total),
        flavor: `${message.flavor} (Force Point reroll, was ${old.total})`.trim(),
        rolls: [roll]
    });

    // The combat tracker follows, unless its score has been changed since this was rolled.
    if (!message.getFlag("core", "initiativeRoll")) return;
    const {token, actor} = message.speaker;
    const combatant = game.combat?.combatants.find(c => (token ? c.tokenId === token : c.actorId === actor) && c.initiative === old.total);
    await combatant?.update({initiative: roll.total});
}

const REROLLS = {attack: rerollAttack, check: rerollCheck, plain: rerollPlain};

/** Cards with a reroll under way: a prompt is open or the dice are in the air. */
const rolling = new Set();

export async function forcePointReroll(message) {
    if (!canReroll(message) || rolling.has(message.id)) return;
    rolling.add(message.id);
    try {
        await REROLLS[rerollKind(message)](message);
    } finally {
        rolling.delete(message.id);
    }
}

export function initializeForcePointReroll() {
    Hooks.on("getChatMessageContextOptions", (application, options) => {
        options.unshift({
            label: "Spend a Force Point: Reroll",
            icon: "fa-solid fa-dice-d20",
            visible: li => canReroll(game.messages.get(li.dataset.messageId)),
            onClick: (event, li) => forcePointReroll(game.messages.get(li.dataset.messageId))
        });
    });
}
