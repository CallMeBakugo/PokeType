/* Battle state, legal move selection and local damage estimates. */
'use strict';
const Battle = (() => {
    const games = {ch: 'Pokémon Champions', sv: 'Scarlet / Violet'};
    const profiles = {
        neutral: ['Untrained', 'Serious'],
        physical: ['Physical attacker', 'Adamant', 'atk', 'spe'],
        special: ['Special attacker', 'Modest', 'spa', 'spe'],
        defense: ['Physical wall', 'Bold', 'hp', 'def'],
        spdef: ['Special wall', 'Calm', 'hp', 'spd']
    };
    const examples = {
        pidgeot: ['bravebird','airslash','heatwave','uturn'],
        charizard: ['flamethrower','thunderpunch','dragonclaw','earthquake'],
        pikachu: ['thunderbolt','quickattack','irontail','voltswitch'],
        gengar: ['shadowball','sludgebomb','focusblast','hypnosis'],
        lucario: ['closecombat','flashcannon','extremespeed','swordsdance'],
        blastoise: ['surf','icebeam','darkpulse','protect'],
        venusaur: ['gigadrain','sludgebomb','sleeppowder','earthpower'],
        dragonite: ['dragonclaw','extremespeed','earthquake','dragondance'],
        garchomp: ['earthquake','dragonclaw','rockslide','swordsdance'],
        gyarados: ['waterfall','crunch','icefang','dragondance']
    };
    const conditional = {
        counter:'Requires a physical hit', mirrorcoat:'Requires a special hit', metalburst:'Requires incoming damage',
        comeuppance:'Requires incoming damage', bide:'Stores incoming damage', lastresort:'Requires the other moves first',
        spitup:'Requires Stockpile', dreameater:'Requires a sleeping target', snore:'Requires sleep',
        synchronoise:'Requires a shared type', firstimpression:'First turn only', fakeout:'First turn only',
        suckerpunch:'Target must attack', thunderclap:'Target must attack', upperhand:'Requires opposing priority',
        focuspunch:'Can be interrupted', burningbulwark:'Support move', endeavor:'Depends on current HP',
        flail:'Full-HP estimate', reversal:'Full-HP estimate', storedpower:'No stat boosts assumed',
        powertrip:'No stat boosts assumed', naturalgift:'Requires a held Berry', fling:'Depends on held item',
        shelltrap:'Requires a physical hit', poltergeist:'Requires a target holding an item',
        steelroller:'Requires terrain', belch:'Requires a consumed Berry', burnup:'Requires Fire typing',
        doubleshock:'Requires Electric typing', beatup:'Depends on the rest of the party',
        present:'Variable power or healing'
    };
    function fresh() {
        return {game:'ch', games:{ch:{you:'pidgeot',foe:'charizard',seen:[],scout:false},
            sv:{you:'pikachu',foe:'charizard',seen:[],scout:false}}, builds:{}};
    }
    function dex(s) { return BattleDex[s.game]; }
    function pair(s) { return s.games[s.game]; }
    function species(s,side) { return dex(s).species[pair(s)[side]]; }
    function key(s,side) { return [s.game,side,pair(s)[side]].join('/'); }
    function starter(s,side) {
        const id = pair(s)[side], mon = species(s,side), moves = dex(s).moves;
        const pick = (examples[id] || []).filter(id => mon.moves.includes(id));
        const score = id => {
            const m = moves[id];
            if (m.cat === 'Status' || !m.bp || m.ohko || m.unsupported || conditional[id]) return 0;
            const power = Math.min(m.bp,160) * (m.hits ? (Array.isArray(m.hits) ? 3 : m.hits) : 1);
            const stat = mon.stats[m.cat === 'Physical' ? 'atk' : 'spa'];
            return power * stat * (m.acc === true ? 1 : m.acc / 100) *
                (mon.types.includes(m.type) ? 1.5 : 1) * (m.charge || m.recharge || m.faint ? .38 : 1);
        };
        const ordered = mon.moves.slice().sort((a,b) => score(b)-score(a) || a.localeCompare(b));
        for (const move of ordered) {
            if (pick.length === 4) break;
            if (!pick.includes(move) && !pick.some(id => moves[id].type === moves[move].type) && score(move)>0) pick.push(move);
        }
        for (const move of ordered) {
            if (pick.length === 4) break;
            if (!pick.includes(move)) pick.push(move);
        }
        return {moves:pick, ability:mon.abilities[0], profile:'neutral'};
    }
    function build(s,side) { return s.builds[key(s,side)] || starter(s,side); }
    function saveBuild(s,side,b) { s.builds[key(s,side)] = b; }
    function setSpecies(s,side,id) {
        if (!dex(s).species[id] || pair(s)[side] === id) return;
        pair(s)[side] = id;
        if (side === 'foe') pair(s).seen = [];
    }
    function mark(s,id) {
        const p = pair(s);
        if (!species(s,'foe').moves.includes(id)) return false;
        if (p.seen.includes(id)) p.seen = p.seen.filter(move => move !== id);
        else if (p.seen.length < 4) p.seen.push(id);
        else return false;
        return true;
    }
    function generation(s) { return calc.Generations.get(s.game === 'ch' ? 0 : 9); }
    function pokemon(s,side) {
        const m = species(s,side), b = build(s,side), profile = profiles[b.profile] || profiles.neutral;
        const evs = {};
        if (profile.length > 2) {
            evs[profile[2]] = evs[profile[3]] = s.game === 'ch' ? 32 : 252;
        }
        return new calc.Pokemon(generation(s), m.name, {level:50, ability:b.ability, nature:profile[1], evs,
            item:m.item, moves:b.moves.map(id=>dex(s).moves[id].name),
            overrides:{baseStats:m.stats,types:m.types,weightkg:m.weight,abilities:{0:b.ability}}});
    }
    function fieldFor(a,b) {
        const weather = {Drought:'Sun',Drizzle:'Rain','Sand Stream':'Sand','Snow Warning':'Snow','Orichalcum Pulse':'Sun'};
        const terrain = {'Electric Surge':'Electric','Hadron Engine':'Electric','Grassy Surge':'Grassy','Misty Surge':'Misty','Psychic Surge':'Psychic'};
        const field = new calc.Field({gameType:'Singles'});
        // Simultaneous entry. For a Speed tie use the player's setter first for both directions.
        for (const mon of [a,b].sort((x,y)=>y.stats.spe-x.stats.spe)) {
            if (weather[mon.ability]) field.weather = weather[mon.ability];
            if (terrain[mon.ability]) field.terrain = terrain[mon.ability];
        }
        return field;
    }
    function evaluate(s,id,a,b,field) {
        const data=dex(s).moves[id], gen=generation(s);
        const row={id,name:data.name,type:data.type,cat:data.cat,range:'',note:'',accuracy:data.acc===true?100:data.acc,score:-1,damaging:false};
        if (data.cat === 'Status') { row.range='Support'; row.note='No direct hit'; return row; }
        if (data.ohko || data.unsupported || ['counter','mirrorcoat','metalburst','comeuppance','bide','endeavor','lastresort','spitup','shelltrap','beatup','present','fling','naturalgift','dreameater','snore'].includes(id)
            || (id === 'poltergeist' && !b.item) || (id === 'steelroller' && !field.terrain)
            || (id === 'belch' && s.game !== 'ch') || (id === 'burnup' && !a.types.includes('Fire')) || (id === 'doubleshock' && !a.types.includes('Electric'))) {
            row.range='Situational'; row.note=data.ohko ? 'One-hit knockout attempt' : conditional[id] || 'Special battle condition'; return row;
        }
        const notes = [];
        const opts = {ability:a.ability, item:a.item};
        // Recent Champions additions can precede the calculator's per-game move table.
        const base = gen.moves.get(id) || calc.Generations.get(9).moves.get(id);
        opts.overrides = Object.assign({},base,{basePower:data.bp,category:data.cat,type:data.type});
        if (id === 'crushgrip' && gen.num === 0) opts.overrides.basePower=120;
        if (id === 'dragonenergy' && gen.num === 0) opts.overrides.basePower=150;
        const halfHP = ['superfang','ruination','naturesmadness'].includes(id);
        // A one-power probe lets the game engine resolve type and ability immunities first.
        if (halfHP) opts.overrides.basePower=1;
        const hurt = hits => {
            const move=new calc.Move(gen,data.name,Object.assign({},opts,hits ? {hits} : {}));
            const result=calc.calculate(gen,a,b,move,field);
            const range=result.range();
            if (halfHP && range[1]>0) {
                const first=Math.max(1,Math.floor(b.curHP()/2));
                const second=a.ability==='Parental Bond' ? Math.max(1,Math.floor((b.curHP()-first)/2)) : 0;
                return [first+second,first+second];
            }
            return range;
        };
        let low,high;
        if (Array.isArray(data.hits) && a.ability !== 'Skill Link') {
            low=hurt(data.hits[0])[0]; high=hurt(data.hits[1])[1];
            notes.push(data.hits[0]+'–'+data.hits[1]+' hits');
        } else {
            [low,high]=hurt();
            if (data.hits) notes.push((Array.isArray(data.hits)?data.hits[1]:data.hits)+' hits');
        }
        if (!Number.isFinite(low) || !Number.isFinite(high)) throw Error('Invalid damage for '+id);
        if (data.recoil) notes.push('Recoil');
        if (data.faint) notes.push('User faints');
        if (id === 'uturn' || id === 'voltswitch' || id === 'flipturn') notes.push('Switches user out');
        if (data.charge && !(field.weather==='Sun' && ['solarbeam','solarblade'].includes(id))) notes.push('Charge turn');
        if (data.recharge) notes.push('Recharge turn');
        if (conditional[id] && !(id==='belch' && s.game==='ch')) notes.push(conditional[id]);
        if (data.acc !== true && data.acc < 100 && a.ability !== 'No Guard' && b.ability !== 'No Guard') notes.push(data.acc+'% base accuracy');
        if (data.priority>0) notes.push('Priority +'+data.priority);
        if (!high) notes.unshift('No damage in this matchup');
        const percent = n => Math.round(n * 1000 / b.maxHP()) / 10;
        const lo=percent(low),hi=percent(high);
        row.range=(lo === hi ? String(lo) : lo+'–'+hi)+'%';
        row.note=notes.join(' · ');
        row.damaging=high>0; row.score=(low+high)/2/b.maxHP();
        return row;
    }
    function battle(s) {
        const people={you:pokemon(s,'you'),foe:pokemon(s,'foe')};
        const field=fieldFor(people.you, people.foe);
        const sides={};
        for(const side of ['you','foe']) {
            const p=pair(s), foe=side==='foe', mon=species(s,side);
            let moves=build(s,side).moves;
            if(foe) moves=p.scout ? mon.moves : [...new Set([...moves,...p.seen])];
            const rows=moves.map(id=>evaluate(s,id,people[side],people[foe?'you':'foe'],field));
            rows.sort((a,b)=>b.score-a.score || b.accuracy-a.accuracy || a.name.localeCompare(b.name));
            sides[side]={name:mon.name,icon:mon.icon,rows};
        }
        return sides;
    }
    function visible(s,side,summary) {
        const rows=summary[side].rows,p=pair(s);
        return side==='foe' && p.seen.length===4 ? rows.filter(r=>p.seen.includes(r.id)) : rows;
    }
    return {games,profiles,fresh,dex,pair,species,key,starter,build,saveBuild,setSpecies,mark,battle,visible};
})();
