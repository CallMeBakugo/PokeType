# PokeType

PokeType is an offline Android battle reference with a type matchup widget and a head-to-head Battle widget. It supports Android 9 and later. The app requests zero Android permissions.

## Install

[Add PokeType to Obtainium](https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/CallMeBakugo/PokeType) or [download the signed APK from GitHub Releases](https://github.com/CallMeBakugo/PokeType/releases/latest). To add it manually in Obtainium, paste `https://github.com/CallMeBakugo/PokeType` as the source URL.

## Battle

Open **Battle** to compare two Pokémon. The first matchup is Pidgeot versus Charizard in Pokémon Champions. The game selector also includes Scarlet / Violet. The bundled catalogs contain 380 Champions species and forms and 871 Scarlet / Violet species and forms. Each game remembers its matchup.

- Tap a Pokémon to search by species or form. Each side starts with a four-move example where its learnset permits. Starter builds use selected example sets or choose attacking coverage from the species’ learnset.
- Under **Moves**, select **Yours** or **Opponent**, then **Edit build**. Pick moves, ability and training and tap **Save build**. PokeType remembers these settings locally for that side, species and game.
- Damage ranges are percentages of the defender’s maximum HP on a successful hit, ranked by range midpoint with accuracy used for a tie. Look for recoil, recharge, accuracy and conditional-move notes. Support moves and moves that need more information are labeled separately.
- **Scout all moves** ranks the opponent's broader move pool. Use **Mark seen** for a visible move or **Record** to find any move the opponent can learn. Recording four narrows the threat list to those four. Tap a confirmed move to undo the observation. Switching opponent clears observations.
- Tap **Add widget** from Battle to pin **PokeType Battle**. Tap either move card to cycle the rankings. **Mark seen** records the displayed opponent move. Larger layouts show extra moves you can select directly. Battle widgets mirror the active matchup and track their own displayed row.

Calculations use level 50 singles, full HP, chosen abilities and optional training profiles. Entry abilities set starting weather or terrain. The neutral profile has no stat investment. Required form items are included. Manual items, Terastallization, active battle status and mid-battle stat changes are outside this version. Percentages can exceed 100 when a roll would knock out the defender.

## Type widget

1. Install the signed APK. Open PokeType and tap **Add widget**, or choose PokeType from your launcher's widget picker.
2. Tap either target type. Pick its replacement, or use **Remove** on the second slot for a single-type opponent.
3. Read **Use** for super-effective moves and **Avoid** for immunities and resistances. When a result shows a page count, tap that row to cycle through every move in that category. The first page shows the strongest advantage or the steepest penalty.
4. Tap **All moves** to see every multiplier together. Expand **Neutral moves** to check the 1× choices.

Each widget remembers its own target. A new widget starts with the target in the standalone app. Editing a widget through **All moves** updates that widget. On Android 12 and later, launchers that provide enough space show the type picker alongside the results. A taller widget fits all 18 target types on one page.

## Matchup data

The standard modern 18-type chart includes Fairy and uses modern Steel interactions. Single-type relationships were checked on December 4, 2026 against the [official Pokémon chart](https://sg.portal-pokemon.com/game/type-chart/) and [PokéAPI's current type efficacy data](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/type_efficacy.csv). Dual-type factors multiply. For example, Grass against Water/Ground deals 4× type damage, while Electric deals 0×.

The type-only lookup covers ordinary damaging moves under standard modern main-series rules. Move power, stats, same-type attack bonus, abilities, items, move-specific exceptions, Stellar attacks and variant game rules such as Legends: Arceus are outside its scope. For ordinary Terastallization, select the new defensive type alone. For Stellar Terastallization, use the original defensive types.

## Building

Use Node.js 18 or newer, a JDK with Java 8 release support and an Android SDK containing platform 36 and build-tools 36.0.0. Set `ANDROID_HOME`, then run `./build.sh`. To use another build-tools installation, set `BUILD_TOOLS` to its directory.

The script runs battle regression checks and checks all 3,078 type matchups against the included PokéAPI snapshot and creates `dist/PokeType-unsigned.apk`. Sign it with Android's `apksigner` for installation. Updates must use the same signing key.

Run `node tests/battle.cjs --full` to evaluate every listed attacker/move combination against a sample defender in each game. Android builds use prepackaged data and require no network.

## Battle data and artwork

- The Champions roster and move pools use [Pokémon Showdown revision 992df22](https://github.com/smogon/pokemon-showdown/tree/992df22beea6b6338e2a3f939b4e1f00c7625109/data/mods/champions). Scarlet / Violet uses the roster and Paldea learnset filter in [@pkmn/data and @pkmn/dex 0.11.0](https://github.com/pkmn/ps). These catalogs describe the games' move pools independently of ranked-season team restrictions.
- Damage uses the two upstream browser bundles from [@smogon/calc 0.12.0](https://github.com/smogon/damage-calc). The APK contains license notices in `assets/battle/licenses/`.
- The bundled [Pokémon Showdown menu sprite sheet](https://play.pokemonshowdown.com/sprites/pokemonicons-sheet.png) uses the [client's form index](https://github.com/smogon/pokemon-showdown-client/blob/master/play.pokemonshowdown.com/src/battle-dex-data.ts). Pokémon character designs and game artwork belong to their respective owners.

To regenerate the catalog, provide the pinned Champions `formats-data.ts`, `learnsets.ts`, `moves.ts` and the sprite client's `battle-dex-data.ts` (named `client-data.ts`) in one directory. Run `node tools/make-catalog.cjs <directory>` with the source packages listed above installed, then `node tests/battle.cjs --default`. The generated starter battle allows the launcher widget to work before the battle screen opens.

PokeType is an independent fan-made utility. Pokémon is a trademark of its respective owners.
