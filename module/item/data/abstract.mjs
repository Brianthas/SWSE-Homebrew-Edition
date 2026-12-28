/**
 * Base TypeDataModel for Item system data.
 *
 * The subtypes are listed under `documentTypes` in system.json, and the classes built on this one
 * are registered via CONFIG.Item.dataModels in swse.mjs. They were ported from template.json, which
 * V14 deprecated and this system removed after v1.13.0. Comments in this folder that cite it
 * describe that file: `git show v1.13.0:template.json`.
 */
export default class ItemSystemDataModel extends foundry.abstract.TypeDataModel {
    /**
     * Item type that this system data model represents (e.g. "weapon", "armor").
     * @type {string}
     */
    static _systemType;
}
