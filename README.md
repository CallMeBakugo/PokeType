# PokeType

PokeType is an offline Android party companion with type and battle widgets. It supports Android 9 and later. The app requests zero Android permissions.

## Install

[Add PokeType to Obtainium](https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/CallMeBakugo/PokeType) or [download the signed APK from GitHub Releases](https://github.com/CallMeBakugo/PokeType/releases/latest). To add it manually in Obtainium, paste `https://github.com/CallMeBakugo/PokeType` as the source URL.

## Rotom companion

Open the app, select **Pokémon Scarlet**, **Violet**, **Sword**, **Shield**, **Brilliant Diamond**, **Shining Pearl**, **FireRed**, **LeafGreen** or **Champions**, and tap **Add Pokémon**. Each title remembers its own party, opponent, next challenge and badges. When upgrading from 1.2, the previous shared Scarlet / Violet party and builds are copied into both titles once.

- Enter a nickname, level, nature, ability, held item and one to four moves for each party member. The **Training** tab edits all six EVs and IVs and shows the resulting stats. Unspecified story levels default to 50, EVs to zero and IVs to 31. Champions uses level 50 and its stat-point system. Multiple party members of the same species can have distinct builds.
- Tap a teammate to edit it, level it up, or mark it unavailable. Use **Choose opponent** to enter a species and level. **Opponent profile** lets you edit its moves and training.
- **Compare party** recommends a teammate and an equipped damaging move. It weighs one-hit KO chances, priority, Speed, projected retaliation and expected damage. Free entry and switching during a live turn give different estimates. Bench members start at full HP and take applicable hazards. The live-turn switch estimate also charges the strongest projected incoming roll before choosing the next attack. The current or revealed opposing build controls the projection.
- **Gym prep** tracks each game's Gym Leaders and badges, or a type to practice (17 in Kanto, 18 in the other supported titles). Check equipped attacks, resistances, shared weaknesses and a move your party could learn. Move suggestions give the level, machine, tutor or egg source when the bundled learnset identifies it. A Ground or Rock attack can give a non-Water party an answer to Fire. The report uses a single defensive type and assumes ordinary typing and listed passive abilities. A leader's individual opponents, alternate types and move access at your current story point require separate consideration.
- **Party checkup** shows targets with no super-effective attack equipped, types covered by only one teammate, and shared weaknesses without a resistant teammate. Larger Battle widgets also show Rotom’s party pick.

## Battle

Open **Battle** to compare two Pokémon. The first matchup is Pidgeot versus Charizard in Pokémon Champions. Each game remembers its matchup.

| Game on Switch or Switch 2 | Battle catalog | Rules and availability |
| --- | ---: | --- |
| Brilliant Diamond / Shining Pearl | 525 species and forms | Sinnoh remakes, with the National Pokédex, trades and event forms. |
| FireRed / LeafGreen | 389 opponents per title | 215 party species and forms per title across the two versions, including trades, evolutions and ticket encounters. Deoxys takes Attack Forme in FireRed and Defense Forme in LeafGreen. |
| Scarlet / Violet | 871 species and forms | Generation IX, including ordinary Tera types. |
| Sword / Shield | 773 species and forms | Generation VIII ordinary battles. |
| Champions | 380 species and forms | Level 50, Champions stat points and supported Mega Evolutions. |

**Playing in Kanto.** Shadow Ball uses Attack, Bite uses Sp. Atk, and Hidden Power uses your Pokémon’s IVs to determine type and power. Marking Brock, Lt. Surge, Koga or Blaine as defeated applies the corresponding story stat bonus to your party’s battle estimates. Select **Battle → Field → Link battle** when battling another player. You can practice against Generation III opponents from outside the Switch games’ obtainable party pool.

**Playing in Sinnoh.** Shadow Ball uses Sp. Atk, Bite uses Attack, and Sturdy can save an uninjured Pokémon from a single otherwise lethal hit. The party catalog includes species that require trade, transfer, special encounters or past events. Move hints describe the game’s learnset. Your progress determines whether a particular machine or tutor is accessible.

### Plan a turn

Tap either Pokémon to choose a species or form. Under **Moves**, select a side and tap **Edit build** to change its moves, ability, training or held item. Starter sets are examples. A build with fewer than four moves can gain moves through the editor.

Tap either **HP bar** to enter remaining HP or estimate a percentage. The same sheet controls status, stat stages, Champions Mega Evolution for supported base species, and ordinary Scarlet / Violet Terastallization. Story titles use the entered level on each side. Champions uses level 50. Percent entries are rounded to the nearest HP and marked approximate.

Each damaging move shows a range in HP and percent of maximum HP. A possible finisher also shows its one-hit KO odds when the roll distribution supports the estimate. Accuracy, priority, charge, recharge and recoil can change the recommendation. For example, a neutral, untrained Champions Pidgeot’s Quick Attack deals 24–28 HP to the default Charizard. At 20 HP it finishes on every roll, acts before Charizard’s ordinary attacks and avoids Brave Bird’s recoil. Equip Quick Attack to see it in the rankings.

Tap **Turn order** to compare any two displayed moves. Priority resolves first, followed by effective Speed and Trick Room. **Field** controls weather, terrain, screens, Tailwind, Protect and entry hazards. Entry weather and terrain default to the battlers’ abilities.

### Teams and scouting

- **Team** holds up to six Pokémon per game. Add members individually, or paste Showdown sets and review them before replacing the team. The importer checks species, moves, abilities, items and training. It accepts story-game EVs, IVs and levels, ordinary Tera types in Scarlet / Violet, or Champions SPs.
- The switch-in list compares team members against the opponent’s observed moves. Until a move is recorded, it uses the selected opponent build. Each row shows entry-hazard damage and HP left after the strongest single incoming roll. Bench members start at full HP.
- **Notebook** records up to four moves per opponent, plus its revealed ability and item. Selecting the same opponent again restores those observations within this battle. **New battle** clears the live conditions and observations for a rematch. **Undo** restores the most recent notebook action. Teams and builds are saved per game.
- **Scout all moves** expands the opponent’s rankings to its game-specific learnset. The threat card prioritizes confirmed damaging moves. Four confirmed moves narrow the list to those four.
- In **Field → Doubles**, choose each partner and its ability. Tap **Target** or **Attack with** to change the focused pair. Spread damage assumes the move has multiple targets. Supported partner effects include Friend Guard, Battery, Power Spot, Steely Spirit and Flower Gift.
- Tap **Add widget** from Battle to pin the **PokeType Battle** widget. It shows finishing moves, confirmed or possible threats and turn order for its displayed pair. Tap a card to cycle, **Mark seen** to record a move, or **Edit** to update the matchup. Larger layouts show extra moves. The app and widget share local battle data.

### Calculation scope

Results describe a single hit or attacking move under the chosen conditions. They assume each battler can act. Accuracy-adjusted odds are estimates. Variable hit counts and special moves can yield conditional ranges. Priority ties use Speed, and equal Speed is labeled as a tie. Random turn-order effects, end-of-turn healing or residual damage, full four-action doubles sequences, and ranked-format team validation are outside this calculation. Stellar Tera and Terapagos transformations are outside the Tera selector. Sword and Shield estimates cover ordinary battles, before Dynamax and Gigantamax.

## Type widget

1. Install the signed APK. Open PokeType and tap **Add widget**, or choose PokeType from your launcher's widget picker.
2. Tap either target type. Pick its replacement, or use **Remove** on the second slot for a single-type opponent.
3. Read **Use** for super-effective moves and **Avoid** for immunities and resistances. When a result shows a page count, tap that row to cycle through every move in that category. The first page shows the strongest advantage or the steepest penalty.
4. Tap **All moves** to see every multiplier together. Expand **Neutral moves** to check the 1× choices.

Each widget remembers its own target. A new widget starts with the target in the standalone app. Editing a widget through **All moves** updates that widget. On Android 12 and later, launchers that provide enough space show the type picker alongside the results. A taller widget fits every target type on one page. Selecting FireRed or LeafGreen in the companion switches every type widget to the Kanto chart. Each widget remembers separate Kanto and modern targets.

## Matchup data

The standard modern 18-type chart includes Fairy and uses modern Steel interactions. Single-type relationships were checked on December 4, 2026 against the [official Pokémon chart](https://sg.portal-pokemon.com/game/type-chart/) and [PokéAPI's current type efficacy data](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/type_efficacy.csv). Dual-type factors multiply. For example, Grass against Water/Ground deals 4× type damage, while Electric deals 0×.

The FireRed and LeafGreen chart uses 17 types and halves Ghost and Dark damage against Steel. The type-only lookup covers ordinary damaging moves under the selected game’s chart. Move power, stats, same-type attack bonus, abilities, items, move-specific exceptions, Stellar attacks and variant game rules such as Legends: Arceus are outside its scope. For ordinary Terastallization, select the new defensive type alone. For Stellar Terastallization, use the original defensive types.

## Building

Use Node.js 18 or newer, a JDK with Java 8 release support and an Android SDK containing platform 36 and build-tools 36.0.0. Set `ANDROID_HOME`, then run `./build.sh`. To use another build-tools installation, set `BUILD_TOOLS` to its directory.

The script runs battle regression checks and checks all 3,078 modern and 2,601 classic type matchups against the included PokéAPI snapshot and historical Steel resistances and creates `dist/PokeType-unsigned.apk`. Sign it with Android's `apksigner` for installation. Updates must use the same signing key.

Run `node tests/battle.cjs --full` to evaluate every listed attacker/move combination against a sample defender in each game. Android builds use prepackaged data and require no network.

## Battle data and artwork

- Gym specialties and version-specific challenges follow the [Galar Gym Leaders](https://swordshield.pokemon.com/en-us/people-galar-region/gym-leaders/), [Sword and Shield version differences](https://swordshield.pokemon.com/en-ca/gameplay/version-exclusives/) and [Paldea Gym Leaders](https://press.pokemon.com/en/OVER-ONE-THOUSAND-POKEMON-ACROSS-THE-FRANCHISE-NOW-DISCOVERED).

- The Champions roster and move pools use [Pokémon Showdown revision 992df22](https://github.com/smogon/pokemon-showdown/tree/992df22beea6b6338e2a3f939b4e1f00c7625109/data/mods/champions). Sword / Shield and Scarlet / Violet use their generation-specific rosters and Galar and Paldea learnset filters in [@pkmn/data and @pkmn/dex 0.11.0](https://github.com/pkmn/ps). These catalogs describe the games' move pools independently of ranked-season team restrictions.
- Version-specific remake learnsets, move sources and historical abilities come from [PokéAPI revision 5787c89](https://github.com/PokeAPI/pokeapi/tree/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv). Kanto encounter families and badge effects follow the [FireRed game data](https://github.com/pret/pokefirered/tree/ce6406d8c2eaf46d543c8a2606de0c3cb1951982). Sinnoh move and held-item availability use the [Showdown BDSP overrides](https://github.com/smogon/pokemon-showdown/tree/992df22beea6b6338e2a3f939b4e1f00c7625109/data/mods/gen8bdsp). See also the [Nintendo FireRed / LeafGreen FAQ](https://en-americas-support.nintendo.com/app/answers/detail/a_id/71365) and the [Sinnoh trainer guide](https://diamondpearl.pokemon.com/en-gb/trainersguide/fundamentals/battling/).
- Damage uses the two upstream browser bundles from [@smogon/calc 0.12.0](https://github.com/smogon/damage-calc). The APK contains license notices in `assets/battle/licenses/`.
- The bundled [Pokémon Showdown menu sprite sheet](https://play.pokemonshowdown.com/sprites/pokemonicons-sheet.png) uses the [client's form index](https://github.com/smogon/pokemon-showdown-client/blob/master/play.pokemonshowdown.com/src/battle-dex-data.ts). Pokémon character designs and game artwork belong to their respective owners.

To regenerate the catalog, provide the pinned Champions `formats-data.ts`, `learnsets.ts`, `moves.ts` and the sprite client's `battle-dex-data.ts` (named `client-data.ts`) in one directory. In a second directory, place the PokéAPI CSVs for `pokemon`, `pokemon_species`, `moves`, `pokemon_moves`, `abilities`, `pokemon_abilities` and `pokemon_abilities_past`. Add pret’s `src/data/wild_encounters.json` and the Showdown BDSP mod’s `moves.ts` and `items.ts`, renamed `bdsp-moves.ts` and `bdsp-items.ts`. With Python 3.9+ and the source packages above installed, run:

```sh
python3 tools/make-remake-data.py <remake-directory>
node tools/make-catalog.cjs <champions-directory> <remake-directory>
node tests/battle.cjs --default
```
 The generated starter battle allows the launcher widget to work before the battle screen opens.

PokeType is an independent fan-made utility. Pokémon is a trademark of its respective owners.
