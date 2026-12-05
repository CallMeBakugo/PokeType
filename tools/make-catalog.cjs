// Takes the Champions mod directory from Pokémon Showdown commit 992df22beea6b6338e2a3f939b4e1f00c7625109.
// Build-time dependencies: @pkmn/dex and @pkmn/data 0.11.0, @smogon/calc 0.12.0.
const fs = require('fs');
const path = require('path');
const {Dex} = require('@pkmn/dex');
const {Generations} = require('@pkmn/data');
const calc = require('@smogon/calc');
const sv = new Generations(Dex).get(9);
const source = process.argv[2];
const output = path.join(__dirname, '../assets/battle/catalog.js');

function blocks(name) {
    const input = fs.readFileSync(path.join(source, name + '.ts'), 'utf8');
    return Object.fromEntries([...input.matchAll(/^\t(\w+): \{\n([\s\S]*?)^\t\},/gm)].map(m => [m[1], m[2]]));
}
const champSets = blocks('learnsets');
const champFormats = blocks('formats-data');
const champMoves = blocks('moves');
const atlasSource = fs.readFileSync(path.join(source, 'client-data.ts'), 'utf8').split('export const BattlePokemonIconIndexesLeft')[0].split('export const BattlePokemonIconIndexes:')[1];
const icons = Object.fromEntries([...atlasSource.matchAll(/^\s*(\w+): (\d+)(?: \+ (\d+))?,/gm)].map(m => [m[1], +m[2] + Number(m[3] || 0)]));
const result = {ch: {species: {}, moves: {}}, sv: {species: {}, moves: {}}};
const ids = text => [...text.matchAll(/^\t\t\t(\w+): \[/gm)].map(x => x[1]);

function register(game, mon, moves) {
    const dex = result[game];
    const cg = calc.Generations.get(game === 'ch' ? 0 : 9);
    const legal = [];
    for (const id of [...new Set(moves)].sort()) {
        const move = Dex.moves.get(id);
        if (!move.exists) continue;
        const patch = game === 'ch' ? champMoves[id] || '' : '';
        if (/^\t\tisNonstandard: "Past"/m.test(patch)) continue;
        if (!dex.moves[id]) {
            const accuracy = patch.match(/^\t\taccuracy: (true|\d+)/m);
            const power = patch.match(/^\t\tbasePower: (\d+)/m);
            const target = cg.moves.get(id) || calc.Generations.get(9).moves.get(id);
            dex.moves[id] = {
                name: move.name, type: move.type, cat: move.category,
                bp: power ? +power[1] : move.basePower,
                acc: accuracy ? JSON.parse(accuracy[1]) : move.accuracy,
                ...(move.flags.charge ? {charge: true} : {}),
                ...(move.flags.recharge ? {recharge: true} : {}),
                ...(move.recoil ? {recoil: move.recoil} : {}),
                ...(move.selfdestruct ? {faint: true} : {}),
                ...(move.ohko ? {ohko: true} : {}),
                ...(move.multihit ? {hits: move.multihit} : {}),
                ...(move.priority ? {priority: move.priority} : {}),
                ...(!target && move.category !== 'Status' ? {unsupported: true} : {})
            };
        }
        legal.push(id);
    }
    if (!legal.length) return;
    dex.species[mon.id] = {
        name: mon.name, icon: icons[mon.id] || mon.num, types: mon.types, stats: mon.baseStats, weight: mon.weightkg,
        abilities: [...new Set(Object.values(mon.abilities).filter(Boolean))], moves: legal,
        ...((mon.requiredItem || mon.requiredItems?.[0]) ? {item: mon.requiredItem || mon.requiredItems[0]} : {})
    };
}
(async () => {
    for (const [id, format] of Object.entries(champFormats)) {
        if (/isNonstandard: "(?!null)|tier: "(Illegal|Unreleased)"/.test(format)) continue;
        const mon = Dex.species.get(id);
        if (!mon.exists) continue;
        const base = calc.toID(mon.baseSpecies);
        const data = champSets[id] || champSets[base];
        if (data) register('ch', mon, ids(data));
    }
    for (const mon of sv.species) {
        if (mon.num < 1 || mon.isNonstandard || mon.forme.endsWith('-Tera') || mon.id === 'terapagosstellar') continue;
        // Battle formes inherit their ordinary species' current-generation moves.
        const pool = await sv.learnsets.learnable(mon.name, 'Paldea');
        const moves = Object.keys(pool || {});
        if (mon.id === 'smeargle') {
            for (const m of sv.moves) if (!m.flags.nosketch && !m.isZ && !m.isMax && !m.isNonstandard && !['struggle','chatter','revivalblessing','darkvoid'].includes(m.id)) moves.push(m.id);
        }
        register('sv', mon, moves);
    }
    for (const [game, dex] of Object.entries(result)) {
        dex.items = (game === 'ch' ? [...calc.Generations.get(0).items] : [...sv.items].filter(item => !item.isNonstandard && item.gen <= 9))
            .map(item => item.name).sort();
        console.log(game, Object.keys(dex.species).length, 'species/forms,', Object.keys(dex.moves).length, 'moves.');
    }
    fs.writeFileSync(output, 'var BattleDex = ' + JSON.stringify(result) + ';\n');
})().catch(error => { console.error(error); process.exitCode = 1; });
