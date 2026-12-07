// Takes the Champions mod directory from Pokémon Showdown commit 992df22beea6b6338e2a3f939b4e1f00c7625109.
// Build-time dependencies: @pkmn/dex and @pkmn/data 0.11.0, @smogon/calc 0.12.0.
const fs = require('fs');
const path = require('path');
const {Dex} = require('@pkmn/dex');
const {Generations} = require('@pkmn/data');
const calc = require('@smogon/calc');
const gens = new Generations(Dex);
const sv = gens.get(9), ss = gens.get(8);
const source = process.argv[2];
const remakeDir = process.argv[3];
const remakeData = JSON.parse(fs.readFileSync(path.join(remakeDir,'remakes.json'),'utf8'));
const generations={ch:0,sv:9,ss:8,frlg:3,bdsp:8};
const output = path.join(__dirname, '../assets/battle/catalog.js');

function blocks(name, directory=source) {
    const input = fs.readFileSync(path.join(directory, name + '.ts'), 'utf8');
    return Object.fromEntries([...input.matchAll(/^\t(\w+): \{\n([\s\S]*?)^\t\},/gm)].map(m => [m[1], m[2]]));
}
const champSets = blocks('learnsets');
const champFormats = blocks('formats-data');
const champMoves = blocks('moves');
const bdspMoves=blocks('bdsp-moves',remakeDir),bdspItems=blocks('bdsp-items',remakeDir);
const atlasSource = fs.readFileSync(path.join(source, 'client-data.ts'), 'utf8').split('export const BattlePokemonIconIndexesLeft')[0].split('export const BattlePokemonIconIndexes:')[1];
const icons = Object.fromEntries([...atlasSource.matchAll(/^\s*(\w+): (\d+)(?: \+ (\d+))?,/gm)].map(m => [m[1], +m[2] + Number(m[3] || 0)]));
const result = Object.fromEntries(Object.keys(generations).map(game=>[game,{species:{},moves:{}}]));
const ids = text => [...text.matchAll(/^\t\t\t(\w+): \[/gm)].map(x => x[1]);

function learnHint(sources,gen) {
    const local=(sources || []).filter(code=>code[0]===String(gen)).map(code=>code.slice(1));
    const levels=local.filter(code=>/^L[0-9]+$/.test(code)).map(code=>Number(code.slice(1)));
    const machine=local.includes('M');
    if(levels.length) return 'L'+Math.min(...levels)+(machine?'M':'');
    return machine?'M':local.includes('T')?'T':local.includes('E')?'E':local.includes('F')?'F':local.includes('R')?'R':'-';
}
function register(game, mon, moves, learnset) {
    const dex = result[game];
    const cg = calc.Generations.get(generations[game]);
    const legal = [];
    for (const id of [...new Set(moves)].sort()) {
        const move = (game === 'ch' ? Dex : Dex.forGen(generations[game])).moves.get(id);
        if (!move.exists) continue;
        const patch = game === 'ch' ? champMoves[id] || '' : game === 'bdsp' ? bdspMoves[id] || '' : '';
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
        ...(learnset ? {learn:legal.map(id=>learnHint(learnset[id],cg.num)).join(' ')} : {}),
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
        register('sv', mon, moves, (await sv.learnsets.get(mon.name))?.learnset || {});
    }
    for (const mon of ss.species) {
        if (mon.num < 1 || mon.isNonstandard || mon.forme === 'Gmax' || mon.canGigantamax && mon.id.endsWith('gmax')) continue;
        const pool = await ss.learnsets.learnable(mon.name, 'Galar');
        if (pool) register('ss', mon, Object.keys(pool).filter(id => ss.moves.get(id) && !ss.moves.get(id).isNonstandard), (await ss.learnsets.get(mon.name))?.learnset || {});
    }
    for(const [game,table] of Object.entries(remakeData)) {
        const data=Dex.forGen(generations[game]);
        if(game==='bdsp') for(const form of data.species.all().filter(m=>m.baseSpecies==='Arceus' && m.forme)) table[form.id]=table.arceus;
        const sketchable=new Set(Object.values(table).flatMap(row=>Object.keys(row.moves)).filter(id=>{const m=data.moves.get(id);return !m.flags.nosketch && !['struggle','sketch','chatter'].includes(id);}));
        for(const [id,row] of Object.entries(table)){
            const mon=data.species.get(id);
            if(!mon.exists) throw Error('Unknown form '+id);
            const pool=id==='smeargle'?{...Object.fromEntries([...sketchable].map(id=>[id,[]])),...row.moves}:row.moves;
            register(game,mon,Object.keys(pool),pool);
            const entry=result[game].species[mon.id];
            entry.abilities=row.abilities.map(a=>Dex.abilities.get(a).name);
            if(row.opponentOnly) entry.opponentOnly=true;
        }
    }
    for (const [game, dex] of Object.entries(result)) {
        const baseItems=game==='ch'?[...calc.Generations.get(0).items]:game==='bdsp'?Dex.forGen(8).items.all().filter(item=>{
            const flag=(bdspItems[item.id] || '').match(/isNonstandard: (null|"[^"]+")/);
            return item.gen<=8 && (flag?flag[1]==='null':!item.isNonstandard);
        }):[...gens.get(generations[game]).items].filter(item=>!item.isNonstandard);
        dex.items = baseItems
            .map(item => item.name).sort();
        console.log(game, Object.keys(dex.species).length, 'species/forms,', Object.keys(dex.moves).length, 'moves.');
    }
    fs.writeFileSync(output, 'var BattleDex = ' + JSON.stringify(result) + ';\n');
})().catch(error => { console.error(error); process.exitCode = 1; });
