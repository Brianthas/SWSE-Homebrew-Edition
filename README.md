# SWSE: Homebrew Edition

A personal, heavily modified fork of the Star Wars: Saga Edition (SWSE)
system for Foundry VTT, maintained for my own home campaign. It has diverged
substantially from the upstream project it started from - homebrew rules,
a reworked sheet UI, restructured item schemas, and a lot of one-off fixes
that are specific to how my table plays. It is **not** kept in sync with
upstream and isn't intended as a drop-in replacement for it.

Community content is available under [CC-BY-SA](https://www.fandom.com/licensing)
unless otherwise noted.

## House Rules

This fork implements the table's homebrew rules, originally compiled at
[tovec.wikidot.com/episode-vii](http://tovec.wikidot.com/episode-vii). See
[`HOUSERULES.md`](HOUSERULES.md) for the full reference (character creation,
species/language changes, class/skill/feat changes, the Force, equipment,
armor, weapons, combat, healing, prestige classes, and NPC/companion rules).

## Importing statblocks from the wiki

**Import Statblock** in the Actors sidebar builds an NPC or beast from a
[SWSE wiki](https://swse.fandom.com/) statblock. Give it a page name, a page
URL, or paste the wikitext.

Names are imported; numbers are not. The wiki prints Saga Edition as published,
and this fork derives its own hit points, defences, base attack bonus and damage
dice from the house rules, so a lightsaber comes out at this fork's 3d8 rather
than the 2d8 the wiki shows. Species, classes and their levels, feats, talents,
Force powers, languages, gear, size and ability scores all come across, and
everything else is recalculated.

Before anything is created you get a review screen split five ways: what will be
added, what a house rule dropped (the deleted feats), what was merged (Block and
Deflect become one Dueling Stance, Scoundrel and Scout become Smuggler), what
needs you to choose, and what could not be found. The choices are the retired
prestige classes whose talent tree two classes now carry, so an Assassin or a Spy
asks whether this particular NPC is an Agent or an Operative. Anything that could
not be found offers a dropdown of real substitutes, or **Import it anyway**, or can
be left out. Nothing is written until you press **Create actor**.

**Import it anyway** builds the item out of what the statblock printed. A wiki
statblock usually states the bonuses in the bracket after the name, so Darth
Vader's `Custom Armor (As Armored Flight Suit with Helmet Package (+8 Reflex; +2
Perception, Low-Light Vision))` comes out as a real item carrying the +8 Reflex
and the +2 Perception as live changes, with the Low-Light Vision written into its
description for you to rule on. Only bonuses to a defence, or to a skill this
fork actually has, become mechanics: anything else stays as text, because a
change with an unrecognised key silently does nothing and a bonus that never
applies is worse than one you can see is missing. Everything built this way is an
`equipment` item, so it never turns into a spurious attack.

Gear that *does* resolve gets the same treatment for its bracket. A count at the
front becomes a quantity, and any bonus stated there is added to that character's
copy of the item unless the pack item already grants one against the same target.
Vader's `Cybernetic Prosthesis (4, Both Arms and Legs)` now arrives as four
implants, so the pack item's -1 Use the Force applies four times: the wiki's rule
is "-1 penalty on Use the Force checks for each prosthetic replacement they
possess (to a maximum penalty of -5)", and his derived Use the Force lands on the
+17 the statblock prints. Nothing caps that penalty at -5 yet, so a creature with
six prostheses will read -6.

Text that this fork has no item for (Rakghoul Disease, Overwhelm and the like) is
kept as description text on the sheet rather than dropped.

Class levels take average hit points, half the hit die rounded down plus 1 (a d10 gives 6), exactly as the
**Avg** button on the Classes tab does. A level with nothing recorded counts as 1,
so before this Darth Vader's nineteen levels totalled 105 against the 181 his
statblock prints. Rolling instead would make the same import produce a different
character each time, so average is the default; roll or type any level by hand on
the Classes tab afterwards. Character level 1 keeps its fixed starting hit points.

Afterwards it shows what the wiki printed beside what this fork derived, with a
checkbox to pin a printed value where you want it. Nothing is pinned by default.

Substitutions are remembered, so gear you have already matched once resolves by
itself next time. `game.swse.exportLearnedAliases()` dumps them as JSON for
pasting into `module/import/statblock-aliases.json`;
`game.swse.clearLearnedAliases()` forgets them.

## Beasts compendium

The **Beasts** compendium holds 196 creatures, every published page in the wiki's
Beasts category, built with the importer above. Their hit points, defences and
base attack bonus are this fork's derived values rather than the printed ones,
and their feats, talents and natural weapons are real items off the packs. Each
one records the page it came from in `flags.swse.statblockImport.page`, so a
creature can be checked against its source.

## Adjusting a creature's numbers

A GM sees a **GM Adjustments** box in the Hit Points panel of every character and
beast sheet, with Max HP, Reflex, Fortitude and Will. A number typed there
replaces the derived value; clearing the box restores it. The placeholder shows
the value in effect while the box is blank. Damage Threshold follows Fortitude.

Right-clicking a Defense total sets the same value, and the importer's pin
checkbox writes the same fields. The Max HP box takes priority over **Override
Max HP** on the Classes tab. Base attack bonus, grapple, initiative and speed have
no override. Players do not see the box.

## Token links

A new character or vehicle starts with its token linked to the sheet. A new beast
or an imported statblock starts unlinked, so one sheet can run several tokens with
separate hit points. A duplicate keeps the original's setting. An NPC made by hand
as a character starts linked: turn off **Link Actor Data** in its Prototype Token
to run several.

The system sets the link only when the actor is created.

## Rolling

Ctrl-click (Cmd-click on a Mac) a d20 roll on the sheet for Advantage, and
Alt-click for Disadvantage: skills, abilities, Base Attack, Grapple and attacks.
The Skills panel says so under its list.

Rolls made from a character sheet normally roll in Foundry. A player who rolls
physical dice at the table, or rolls somewhere outside Foundry, can turn on
**Enter my own roll results** in the sheet's Settings tab. Every roll from that
sheet then asks for the number instead of rolling it.

The prompt takes either the face you rolled, in which case the sheet adds the
modifier for you and everything that keys off the natural roll still works
(Exceptional Skill, a force power's DC bands), or a finished total when that is
all you have. There is a **Roll in Foundry** button on the prompt for the times
you would rather let Foundry roll after all, so the setting does not have to be
switched off and back on for one roll.

The setting lives on the character rather than the user, so a physical-dice
player's PC prompts even when the GM opens it, and an NPC the GM rolls for
normally still rolls normally.

Not yet covered: initiative and the attack pipeline still roll in Foundry.

Foundry also has its own per-user version of this, under Dice Configuration, if
a player wants every roll everywhere to prompt: set d20 to Manual, which needs
the Manual Rolls permission enabled for that role.

## Full Attack

**Full Attack** asks which attacks to make, and the penalties apply to every
attack in the round:

- Two weapons, or a weapon and a natural attack: -10, or -5, -2 or 0 with Dual
  Weapon Mastery I, II or III. Each weapon that reduces dual-wielding penalties
  (Shotosaber, Vibroknife, Crystal Tomahawk, the staffs) takes 2 off, and Shoto
  Master takes 2 more when both weapons are lightsabers. Never above 0.
- Double Attack: -5. Triple Attack: another -5.
- Additional Arms takes 2 off the combined penalty.

## Chat cards

An attack card shows each attack with the weapon's image from the sheet, its
damage type, and the attack and damage totals. Beside each total is the die result
and the bonus ("d20 [8] +17", "3d8 [17] +5"), and under it the modifiers that make
up the bonus ("Weapon Focus +1"). Click a total to see the dice. A Full Attack is
one card, with the round's penalties in its header.

Checks are headed as in PF2e: "Skill Check: Perception", "Ability Check:
Strength", "Initiative"; anything else, such as a Force power or Grapple, by its
own name. A skill check lists its parts the same way ("Half Level +5", "Wisdom
+2", "Trained +5").

Targeting is optional. The card lists who was targeted; their defenses and
whether each attack hit show only with the world setting **Enable Target Results
on attack rolls for targeted actors**.

**Damage**, **Half**, **Double** and **Heal** apply to the tokens selected on the
map. With none selected, they apply to the targets the attack hit when it was
rolled: a miss is skipped, a Half Damage result is halved, and Heal reaches every
target. Damage goes through shields, damage reduction and Ion or Stun immunity,
and each application posts a result line, such as "-20 Acklay, 20 Energy". Result
lines show the damage dealt, never current or maximum HP. A card rolled before
this version records no damage type, so its buttons apply only to the targets
recorded when it was rolled, never to selected tokens.

The GM's client applies the result, so a player can damage a token they do not
own. A result posted while no GM is connected waits in chat and applies when a GM
loads the world.

On the sheet, hovering an attack's bonus or damage in the Attacks panel lists the
total and every modifier in it.

### Rerolling with a Force Point

Right-click the card of a d20 roll and choose **Spend a Force Point: Reroll**. The
new roll replaces the old one on the card, which notes the total it replaced. It
works on attacks, skill and ability checks, Force powers, Initiative and
`/roll 1d20`, for whoever made the roll and for the GM.

- A daily Force Point is spent first, then a Bonus Force Point. With none left,
  nothing is rolled.
- A roll made with Advantage or Disadvantage is rerolled the same way. A character
  set to enter their own results is asked for the new one, except on an attack.
- On a Full Attack you pick which attack to reroll.
- An attack keeps its damage dice, unless the new d20 makes it a critical or stops
  it being one. Then the damage is rolled again.
- Hit or miss, a Force power's DC table and the combat tracker follow the new roll.
- A reroll does not undo damage already applied from the card. A healing power adds
  what the new result is worth above the first, and never takes healing back.
- A vehicle's attack is paid for by the crew member who made it.

Attack and Force power cards from before this version cannot be rerolled.

## Armor

Worn armor reduces speed by 5 feet and applies its Armor Check Penalty (-2, none
for Mesh Armor) to Acrobatics, Athletics, Endurance, Initiative and Stealth.
Without Armor Proficiency it gives none of its benefits (its Reflex value, damage
reduction, ability bonuses); the penalties still apply. Lightsabers ignore damage
reduction unless the target blocks lightsabers.

## Class features

Taking a class level adds the trait for each class feature that level grants, once:
Trusty Sidearm at Gunslinger 2, Familiar Foe at Bounty Hunter 2, Damage Reduction
at Elite Trooper 2. A character's first class also asks its first-level choice, so
a new Jedi receives a Lightsaber and a hand-built beast picks its size. The
statblock importer does neither, because it takes traits and size from the
statblock.

**Trusty Sidearm** (Gunslinger) adds one-half the Gunslinger level to damage with
every ranged weapon, grenades included. The book limits it to pistols; this table
applies it to all ranged weapons, which also covers what Old Faithful adds.

Features that apply against one opponent for the rest of an encounter are toggles
in the Attacks panel, beside Sneak Attack. Each pill shows what it adds, appears
only at a level where it adds something, and stays on until clicked off.

| Toggle | Class | Adds |
| --- | --- | --- |
| Hunter's Target (talent) | Bounty Hunter | class level to damage |
| Mark | Operative | half class level to damage |
| Familiar Foe | Bounty Hunter | half class level to attack rolls |
| Targeted Suspect | Agent | half class level to attack rolls |
| Unarmed Stun | Operative | +1 die of unarmed damage at 2nd level, +2 at 6th, +3 at 10th, and unarmed attacks deal Stun |

Agent, Engineer and Operative each choose one of their four class abilities when
the class is first taken, and the chosen ability is added as a trait. Mark,
Targeted Suspect, Unarmed Stun and the two checkboxes below appear only for the
ability that trait grants; a GM grants a second one as a talent by adding its trait.

**Surprise Attack** (Operative, half class level) and **Veteran Privateer** (Agent,
+2 from 2nd level) apply to one attack roll at a time, so they are checkboxes in
the Attack with Bonus dialog instead. Veteran Privateer's uses per encounter are
not counted. Full Attack has no bonus dialog, so neither is offered there.

Not applied: Familiar Foe's Reflex bonus against the observed opponent, Targeted
Suspect's skill bonus, Command Cover, Vehicle Dodge (vehicle Reflex does not read
the pilot), and features that are actions rather than bonuses, such as Create
Cover, Executive Leadership and Independent Spirit.

## Sheet Size

**Sheet Size**, at the top of the Settings tab on a character, beast or vehicle
sheet, enlarges character and item sheets to 125%, 150%, 175% or 200%. Text, boxes and buttons grow together, so
nothing is cut off; a sheet that would be larger than the screen is fitted to it
and scrolls. It is a per-player setting: it changes only the screen of the player
who sets it. Foundry's own Font Size setting enlarges chat and the sidebar
but not these sheets, because their text is sized in pixels.

## Install

Manifest link: <https://raw.githubusercontent.com/Brianthas/SWSE-Homebrew-Edition/main/system.json>

## Credits

### Original system

This project began as a fork of
[Foundry-VTT-StarWars-SagaEdition](https://github.com/kypvalanx/Foundry-VTT-StarWars-SagaEdition)
by **Andy Lijewski** ([@kypvalanx](https://github.com/kypvalanx)), who created
and continues to maintain the original system. All of the foundational work -
the data model, the original compendium content, and the core rules
implementation - traces back to that project. If you're looking for the
actively-maintained, publicly-distributed version of this system (not this
personal fork), that's the one to use:

- Repo: <https://github.com/kypvalanx/Foundry-VTT-StarWars-SagaEdition>
- Discord: <https://discord.gg/tGpxsrH9Em>
- Support Andy: [Patreon](https://www.patreon.com/stagnu) · [Ko-fi](https://ko-fi.com/A0A1BJ400)

### Icon art

The pictures were drawn in code for this system, or are shapes from
[game-icons.net](https://game-icons.net) that this system colours, lights and
sets on a drawn background. The shapes are by **Lorc**, **Delapouite** and
others, licensed under
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) except where marked
CC0. [`icon/CREDITS.md`](icon/CREDITS.md) names every artist and which folders
hold what.

A world made on an older version gets the new pictures the first time the GM
opens it: items, tokens, effects and macros on a shared placeholder, or on a
picture the system no longer ships, take the compendium's. A picture you
uploaded yourself stays. For something imported later, the GM runs
`game.swse.replaceIcons()` in the console (F12). Items in a world's own
compendiums are not changed.

### Font

Chat cards use **Rajdhani** by Indian Type Foundry, licensed under the SIL Open
Font License 1.1. The license is in
[`css/fonts/Rajdhani-OFL.txt`](css/fonts/Rajdhani-OFL.txt).
