import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { forcePointPayment } from "../module/common/force-point-reroll.mjs";
import { applyExceptionalSkill } from "../module/common/check-effects.mjs";
import { targetOutcome } from "../module/actor/attack/attack.mjs";

describe("forcePointPayment", () => {
    it("spends a daily point before a pooled one", () => {
        assert.deepEqual(forcePointPayment({forcePoints: {value: 2}, bonusForcePoints: 3}), {"system.forcePoints.value": 1});
        assert.deepEqual(forcePointPayment({forcePoints: {value: 0}, bonusForcePoints: 3}), {"system.bonusForcePoints": 2});
    });

    it("is null with none left, or for an actor with no Force Points", () => {
        assert.equal(forcePointPayment({forcePoints: {value: 0}, bonusForcePoints: 0}), null);
        assert.equal(forcePointPayment({}), null);
        assert.equal(forcePointPayment(undefined), null);
    });
});

describe("applyExceptionalSkill", () => {
    const roll = natural => ({_total: natural + 6, dice: [{faces: 20, total: natural, results: [{result: natural, active: true}]}]});

    it("counts a natural 2 to 7 as 8 and leaves 1 and 8 alone", () => {
        for (const [natural, total, notes] of [[1, 7, 0], [2, 14, 1], [7, 14, 1], [8, 14, 0], [9, 15, 0]]) {
            const r = roll(natural);
            assert.equal(applyExceptionalSkill(r).length, notes, `natural ${natural}`);
            assert.equal(r._total, total, `natural ${natural}`);
        }
    });
});

describe("targetOutcome", () => {
    const plain = {autoMiss: false, autoHit: false, critical: false, areaAttack: false};
    const result = (total, flags = {}) => targetOutcome(total, 15, {...plain, ...flags});

    it("compares the total with Reflex Defense", () => {
        assert.deepEqual(result(14), {result: "Miss", highlight: "miss"});
        assert.deepEqual(result(15), {result: "Hit", highlight: "hit"});
    });

    it("lets the natural die override the comparison", () => {
        assert.equal(result(30, {autoMiss: true}).result, "Automatic Miss");
        assert.equal(result(5, {autoHit: true, critical: true}).result, "Critical Hit!");
        assert.equal(result(5, {autoHit: true}).result, "Hit");
    });

    it("gives an area attack half damage from 10 up to the Defense", () => {
        assert.equal(result(9, {areaAttack: true}).result, "Miss");
        assert.equal(result(10, {areaAttack: true}).result, "Half Damage");
        assert.equal(result(14, {areaAttack: true}).result, "Half Damage");
        assert.equal(result(15, {areaAttack: true}).result, "Hit");
    });
});
