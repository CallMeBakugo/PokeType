/* Battle state, legal move selection and local damage estimates. */
'use strict';
const Battle = (() => {
    const games = Planner.games;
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
        naturalgift:'Requires a held Berry', fling:'Depends on held item',
        shelltrap:'Requires a physical hit', poltergeist:'Requires a target holding an item',
        steelroller:'Requires terrain', belch:'Requires a consumed Berry', burnup:'Requires Fire typing',
        doubleshock:'Requires Electric typing', beatup:'Depends on the rest of the party',
        present:'Variable power or healing'
    };
    function fresh() {
        return {game:'ch', games:{ch:{you:'pidgeot',foe:'charizard',seen:[],scout:false},
            sv:{you:'pikachu',foe:'charizard',seen:[],scout:false}}, builds:{}};
    }
    function migrate(s) {
        if(!s.games.violet){
            s.games.violet=Planner.clone(s.games.sv);
            for(const [key,value] of Object.entries(s.builds)) {
                if(key.startsWith('sv/')) s.builds['violet/'+key.slice(3)]=Planner.clone(value);
            }
        }
        for(const [titles,you,foe] of [[['sword','shield'],'sobble','vulpix'],[['diamond','pearl'],'piplup','geodude'],[['firered','leafgreen'],'squirtle','onix']]){
            for(const game of titles) if(!s.games[game]) s.games[game]={you,foe,seen:[],scout:false};
        }
        return s;
    }
    function dex(s) { return Planner.catalog(s.game); }
    function pair(s) { return Planner.setup(migrate(s).games[s.game]); }
    function species(s,side) { return dex(s).species[Planner.speciesId(pair(s)[side])]; }
    function key(s,side) { return [s.game,side,pair(s)[side]].join('/'); }
    function starter(s,side) {
        const id = Planner.speciesId(pair(s)[side]), mon = species(s,side), moves = dex(s).moves;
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
        if (!dex(s).species[Planner.speciesId(id)] || pair(s)[side] === id) return;
        const p=pair(s);
        if(p.field.doubles && p.field[side+'Partner']===id){
            focusPartner(s,side);
            return;
        }
        Planner.switchTo(p,side,id);
        if(p.field[side]) p.field[side].isProtected=false;
    }
    function focusPartner(s,side) {
        const p=pair(s),f=p.field,id=f[side+'Partner'];
        if(!f.doubles || !id || !dex(s).species[Planner.speciesId(id)] || id===p[side]) return;
        const previous=p[side],oldTurn=p.turn[side],oldAbility=pokemon(s,side).ability;
        const bench=f[side+'BenchTurn'] || {}, ability=f[side+'Ability'] || dex(s).species[Planner.speciesId(id)].abilities[0];
        const flags=f[side] || (f[side]={}), protect=flags.isProtected;
        Planner.switchTo(p,side,id);
        p.turn[side]=Object.assign({},bench,{doublesAbility:ability});
        flags.isProtected=!!bench.protected;
        f[side+'Partner']=previous; f[side+'Ability']=oldAbility;
        f[side+'BenchTurn']=Object.assign({},oldTurn,{protected:!!protect});
    }
    function mark(s,id) {
        const p = pair(s);
        if (!species(s,'foe').moves.includes(id)) return false;
        if (!p.seen.includes(id) && p.seen.length>=4) return false;
        Planner.checkpoint(p);
        if (p.seen.includes(id)) p.seen = p.seen.filter(move => move !== id);
        else if (p.seen.length < 4) p.seen.push(id);
        else return false;
        return true;
    }
    function generation(s) { return calc.Generations.get(Planner.gen(s.game)); }
    function megaForms(s,side) {
        if(s.game!=='ch') return [];
        const name=species(s,side).name+'-Mega';
        return Object.keys(dex(s).species).filter(id=>dex(s).species[id].name===name || dex(s).species[id].name.startsWith(name+'-'));
    }
    // The calculator clones combatants before a roll. Apply story bonuses only to
    // that copy so the profile still shows the stats on the Pokémon's summary.
    class KantoPartyPokemon extends calc.Pokemon {
        clone(){
            const copy=super.clone();
            const boost=(stat,multiplier=1)=>{
                copy.rawStats[stat]=Math.floor(copy.rawStats[stat]*multiplier*110/100)/multiplier;
            };
            if(this.badges.includes('Brock')) boost('atk',this.hasAbility('Huge Power','Pure Power')?2:1);
            if(this.badges.includes('Koga')) boost('def');
            if(this.badges.includes('Blaine')){boost('spa');boost('spd');}
            return copy;
        }
    }
    function kantoSpeed(mon,weather){
        let speed=mon.rawStats.spe;
        if((mon.hasAbility('Swift Swim') && weather==='Rain') || (mon.hasAbility('Chlorophyll') && weather==='Sun')) speed*=2;
        const stage=mon.boosts.spe;
        speed=Math.floor(speed*(2+Math.max(0,stage))/(2+Math.max(0,-stage)));
        if(mon.badges && mon.badges.includes('Lt. Surge')) speed=Math.floor(speed*110/100);
        if(mon.hasItem('Macho Brace')) speed=Math.floor(speed/2);
        if(mon.hasStatus('par')) speed=Math.floor(speed/4);
        return speed;
    }
    function pokemon(s,side) {
        const baseMon=species(s,side), b = build(s,side), profile = profiles[b.profile] || profiles.neutral;
        const evs = {};
        if (profile.length > 2) {
            evs[profile[2]] = evs[profile[3]] = s.game === 'ch' ? 32 : 252;
        }
        const p=pair(s), t=p.turn[side], observed=side==='foe'?Planner.note(p):{};
        const mega=t.mega && s.game==='ch' && megaForms(s,side).includes(t.mega);
        const m=mega?dex(s).species[t.mega]:baseMon;
        let ability=mega?m.abilities[0]:observed.ability || (p.field.doubles && t.doublesAbility) || b.ability;
        const item=m.item || (observed.item==='(none)'?'':observed.item || b.item);
        const teraType=Planner.rules(s.game)==='sv' && Planner.teraOptions(Planner.speciesId(p[side])).includes(t.tera)?t.tera:undefined;
        let name=m.name;
        if(teraType && p[side].startsWith('ogerpon')) {
            name=m.name==='Ogerpon'?'Ogerpon-Teal-Tera':m.name+'-Tera';
            ability=generation(s).species.get(calc.toID(name)).abilities[0];
        }
        const badges=Planner.gen(s.game)===3 && side==='you' && !p.field.linkBattle && p.journey && p.journey.badges;
        const Pokemon=badges && badges.length?KantoPartyPokemon:calc.Pokemon;
        const mon=new Pokemon(generation(s),name,{level:s.game==='ch'?50:b.level || 50,ability,gender:b.gender,nature:b.nature || profile[1],evs:b.evs || evs,ivs:b.ivs,
            item,teraType,status:t.status,boosts:t.boosts,moves:b.moves.map(id=>dex(s).moves[id].name),
            overrides:{baseStats:m.stats,types:m.types,weightkg:m.weight,abilities:{0:ability}}});
        if(badges) mon.badges=badges;
        if(t.hp>0) mon.originalCurHP=Math.max(1,Math.min(mon.maxHP(),t.unit==='%'?Math.round(mon.maxHP()*t.hp/100):t.hp));
        return mon;
    }
    function fieldFor(s,a,b) {
        const weather = {Drought:'Sun',Drizzle:'Rain','Sand Stream':'Sand','Snow Warning':[3,8].includes(Planner.gen(s.game))?'Hail':'Snow','Orichalcum Pulse':'Sun'};
        const terrain = {'Electric Surge':'Electric','Hadron Engine':'Electric','Grassy Surge':'Grassy','Misty Surge':'Misty','Psychic Surge':'Psychic'};
        const f=pair(s).field;
        const field = new calc.Field({gameType:f.doubles?'Doubles':'Singles',attackerSide:f.you,defenderSide:f.foe});
        // Entry damage is already included in the current HP or switch projection.
        for(const side of [field.attackerSide,field.defenderSide]) {side.isSR=false;side.spikes=0;}
        // Simultaneous entry. For a Speed tie use the player's setter first for both directions.
        for (const mon of [a,b].sort((x,y)=>y.stats.spe-x.stats.spe)) {
            if (weather[mon.ability]) field.weather = weather[mon.ability];
            if (terrain[mon.ability]) field.terrain = terrain[mon.ability];
        }
        if(f.weather) field.weather=f.weather==='Clear'?undefined:f.weather;
        if(f.terrain) field.terrain=f.terrain==='Clear'?undefined:f.terrain;
        if(f.doubles){
            // Only the selected partner's passive effects that the damage engine supports.
            for(const [side,team] of [['you',field.attackerSide],['foe',field.defenderSide]]){
                const allyId=f[side+'Partner'];
                const ally=allyId && dex(s).species[Planner.speciesId(allyId)];
                if(!ally) continue;
                const ability=f[side+'Ability'] || ally.abilities[0];
                const boost={'Friend Guard':'isFriendGuard',Battery:'isBattery','Power Spot':'isPowerSpot','Steely Spirit':'isSteelySpirit','Flower Gift':'isFlowerGift'}[ability];
                if(boost) team[boost]=true;
            }
        }
        return field;
    }
    function moveData(s,id,ivs){
        const data=dex(s).moves[id];
        if(id!=='hiddenpower' || !['frlg','bdsp'].includes(Planner.rules(s.game))) return data;
        const gen=generation(s),spread=Object.assign({hp:31,atk:31,def:31,spa:31,spd:31,spe:31},ivs);
        const hidden=calc.Stats.getHiddenPower(gen,spread);
        const physical=gen.num===3 && ['Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel'].includes(hidden.type);
        return Object.assign({},data,{type:hidden.type,bp:hidden.power,cat:physical?'Physical':'Special'});
    }
    function evaluate(s,id,a,b,field) {
        const data=moveData(s,id,a.ivs),gen=generation(s);
        const row={id,name:data.name,type:data.type,cat:data.cat,range:'',note:'',accuracy:data.acc===true?100:data.acc,score:-1,damaging:false};
        row.accuracy=Planner.effectiveAccuracy(id,data,a,b,field,gen.num);
        row.priority=data.priority || 0;
        if(a.hasAbility('Gale Wings') && a.curHP()===a.maxHP() && data.type==='Flying') row.priority++;
        if(a.hasAbility('Triage') && ['drainingkiss','drainpunch','gigadrain','hornleech','leechlife','paraboliccharge','oblivionwing','absorb','megadrain','bitterblade','matchagotcha'].includes(id)) row.priority+=3;
        if(a.hasAbility('Prankster') && data.cat==='Status') row.priority++;
        if(id==='grassyglide' && field.terrain==='Grassy' && grounded(a)) row.priority++;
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
        opts.overrides = Object.assign({},base,{basePower:data.bp,category:data.cat,type:data.type,priority:row.priority});
        if (id === 'crushgrip' && gen.num === 0) opts.overrides.basePower=120;
        if (id === 'dragonenergy' && gen.num === 0) opts.overrides.basePower=150;
        const halfHP = ['superfang','ruination','naturesmadness'].includes(id);
        // A one-power probe lets the game engine resolve type and ability immunities first.
        if (halfHP) opts.overrides.basePower=1;
        let rolls,blocked=false;
        const hurt = hits => {
            const move=new calc.Move(gen,data.name,Object.assign({},opts,hits ? {hits} : {}));
            const result=calc.calculate(gen,a,b,move,field);
            const range=result.range();
            rolls=result.damage; blocked=!!result.rawDesc.isProtected;
            row.type=result.rawDesc.moveType || result.move.type;
            row.cat=result.move.category;
            if (halfHP && range[1]>0) {
                const first=Math.max(1,Math.floor(b.curHP()/2));
                const second=a.ability==='Parental Bond' ? Math.max(1,Math.floor((b.curHP()-first)/2)) : 0;
                rolls=first+second; return [rolls,rolls];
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
        const recoil=!a.hasAbility('Rock Head','Magic Guard') && data.recoil;
        if (recoil) {
            const lost=n=>Math.max(1,Math.round(Math.min(b.curHP(),n)*(recoil[0]===33 && recoil[1]===100?1/3:recoil[0]/recoil[1])));
            if(high>0) notes.push('Recoil '+lost(low)+(lost(high)===lost(low)?'':'–'+lost(high))+' HP');
        }
        if (data.faint) notes.push('User faints');
        if (id === 'uturn' || id === 'voltswitch' || id === 'flipturn') notes.push('Switches user out');
        const charge=data.charge && !a.hasItem('Power Herb') && !(field.weather==='Sun' && ['solarbeam','solarblade'].includes(id)) && !(field.weather==='Rain' && id==='electroshot');
        if (charge) notes.push('Charge turn');
        if (data.recharge) notes.push('Recharge turn');
        if (conditional[id] && !(id==='belch' && s.game==='ch')) notes.push(conditional[id]);
        if (row.accuracy<100) notes.push(row.accuracy+'% estimated accuracy');
        if (row.priority>0) notes.push('Priority +'+row.priority);
        if (!high) notes.unshift('No damage in this matchup');
        const percent = n => Math.round(n * 1000 / b.maxHP()) / 10;
        const lo=percent(low),hi=percent(high);
        row.low=low; row.high=high;
        const target=b.curHP(), unknownHits=Array.isArray(data.hits) && a.ability!=='Skill Link';
        let ko=target<=low?1:target>high?0:null;
        if(ko===null && !unknownHits && Array.isArray(rolls) && rolls.length===16 && typeof rolls[0]==='number'){
            ko=rolls.filter(n=>n>=target).length/rolls.length;
        }
        const full=b.curHP()===b.maxHP();
        const ignores=a.hasAbility('Mold Breaker','Teravolt','Turboblaze') || ['moongeistbeam','sunsteelstrike','photongeyser'].includes(id);
        if(full && high>=target && !data.hits && a.ability!=='Parental Bond' && (b.hasItem('Focus Sash') || (gen.num!==3 && b.hasAbility('Sturdy') && !ignores))){
            ko=0; row.survives=true; notes.push(b.hasItem('Focus Sash')?'Focus Sash survives':'Sturdy survives');
        }
        const successive=['populationbomb','tripleaxel','triplekick'].includes(id) && !a.hasAbility('Skill Link');
        const gated=charge || !!conditional[id] && !(id==='belch' && s.game==='ch');
        row.delayed=!!charge; row.conditional=!!gated;
        row.cost=!!(recoil || data.faint || data.recharge);
        row.ko=ko; row.finish=gated || successive?0:(ko || 0)*row.accuracy/100;
        if(blocked) notes.unshift('Protect');
        if(high>=target && high>0){
            if(ko===null) row.koText='Possible KO · hit sequence varies';
            else if(ko>0 && successive) row.koText='KO possible across consecutive hits';
            else if(ko>0) {
                const pct=n=>Math.round(n*1000)/10+'%';
                row.koText=pct(ko)+' KO on hit'+(row.accuracy<100?' · ~'+pct(ko*row.accuracy/100)+' with accuracy':'')+(gated?' · conditional':'');
            }
        }
        row.range=(lo === hi ? String(lo) : lo+'–'+hi)+'%';
        row.note=notes.join(' · ');
        row.damaging=high>0; row.score=(low+high)/2/b.maxHP();
        return row;
    }
    function grounded(mon) {
        return mon.hasItem('Iron Ball') || (!mon.hasType('Flying') && !mon.hasAbility('Levitate','Eelevate') && !mon.hasItem('Air Balloon'));
    }
    function hazardLoss(s,mon) {
        const side=pair(s).field.you || {};
        if(mon.hasItem('Heavy-Duty Boots') || mon.hasAbility('Magic Guard')) return 0;
        const types=mon.teraType && mon.teraType!=='Stellar'?[mon.teraType]:mon.types;
        const rock=generation(s).types.get('rock').effectiveness;
        let loss=side.isSR?Math.max(1,Math.floor(mon.maxHP()*types.reduce((a,t)=>a*rock[t],1)/8)):0;
        if(side.spikes && grounded(mon)) loss+=Math.max(1,Math.floor(mon.maxHP()/[0,8,6,4][side.spikes]));
        return loss;
    }
    function battle(s) {
        const people={you:pokemon(s,'you'),foe:pokemon(s,'foe')};
        const field=fieldFor(s,people.you,people.foe), p=pair(s);
        const sides={gameTitle:games[s.game].replace('Pokémon ','')};
        for(const side of ['you','foe']) {
            const foe=side==='foe', mon=species(s,side), a=people[side], b=people[foe?'you':'foe'];
            const direction=foe?field.clone().swap():field;
            let moves=build(s,side).moves;
            if(foe) moves=p.scout ? mon.moves : [...new Set([...moves,...p.seen])];
            const rows=moves.map(id=>evaluate(s,id,a,b,direction)).sort(Planner.rank);
            const activeWeather=a.hasAbility('Air Lock','Cloud Nine') || b.hasAbility('Air Lock','Cloud Nine')?'':direction.weather;
            const speed=Planner.gen(s.game)===3?kantoSpeed(a,activeWeather):calc.calculate(generation(s),a,b,new calc.Move(generation(s),'Protect'),direction).attacker.stats.spe;
            const active=dex(s).species[calc.toID(a.name)] || mon;
            sides[side]={name:active.name,icon:active.icon,types:a.teraType?[a.teraType]:active.types,level:a.level,rows,hp:a.curHP(),max:a.maxHP(),speed};
        }
        return sides;
    }
    function threat(p,summary) {
        return summary.foe.rows.find(r=>p.seen.includes(r.id) && r.damaging) || (p.seen.length?null:summary.foe.rows[0]);
    }
    function sendIn(s,id) {
        const p=pair(s);
        if(!p.team.includes(id) || p.you===id) return;
        const partner=p.field.doubles && p.field.youPartner===id;
        setSpecies(s,'you',id);
        if(partner) return;
        const mon=pokemon(s,'you'),loss=hazardLoss(s,mon);
        if(loss) p.turn.you.hp=Math.max(1,mon.maxHP()-loss);
    }
    function switches(s) {
        const p=pair(s), candidates=[];
        for(const id of p.team.filter(id=>id!==p.you && !(p.field.doubles && id===p.field.youPartner))){
            const next=Planner.clone(s);
            setSpecies(next,'you',id);
            const mon=pokemon(next,'you'), hazard=hazardLoss(next,mon);
            pair(next).turn.you.hp=Math.max(1,mon.maxHP()-hazard);
            const defender=pokemon(next,'you'),enemy=pokemon(next,'foe');
            const side=fieldFor(next,defender,enemy).swap();
            const ids=p.seen.length?p.seen:build(next,'foe').moves;
            const threats=ids.map(id=>evaluate(next,id,enemy,defender,side));
            const taken=row=>row.survives?Math.min(row.high,mon.maxHP()-hazard-1):(row.high || 0);
            const worst=threats.slice().sort((a,b)=>taken(b)-taken(a))[0];
            const uncertain=threats.some(r=>r.range==='Situational');
            const left=mon.maxHP()-hazard-(worst?taken(worst):0);
            candidates.push({id,name:species(next,'you').name,hazard,left,max:mon.maxHP(),move:worst && worst.high?worst.name:null,uncertain});
        }
        return candidates.sort((a,b)=>b.left/b.max-a.left/a.max);
    }
    function visible(s,side,summary) {
        const rows=summary[side].rows,p=pair(s);
        return side==='foe' && p.seen.length===4 ? rows.filter(r=>p.seen.includes(r.id)) : rows;
    }
    return {games,migrate,generation,moveData,profiles,fresh,dex,pair,species,key,starter,build,saveBuild,setSpecies,mark,battle,visible,threat,switches,pokemon,hazardLoss,megaForms,focusPartner,sendIn};
})();
