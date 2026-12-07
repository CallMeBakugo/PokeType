'use strict';
const Planner = (() => {
    const sides=['you','foe'];
    const types='Normal Fire Water Electric Grass Ice Fighting Poison Ground Flying Psychic Bug Rock Ghost Dragon Dark Steel Fairy'.split(' ');
    const stats=['hp','atk','def','spa','spd','spe'];
    const natures='Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky'.split(' ');
    const clone=value=>JSON.parse(JSON.stringify(value));
    const fold=name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
    function setup(p) {
        if (!p.turn) p.turn={you:{},foe:{}};
        if (!p.field) p.field={};
        if (!p.team) p.team=[];
        if (!p.notes) p.notes={};
        if (!p.undo) p.undo=[];
        return p;
    }
    function note(p) {
        const saved=p.notes[p.foe] || {};
        // The launcher can edit the active move list while the app is closed.
        return Object.assign({},saved,{seen:p.seen.slice()});
    }
    function checkpoint(p,wholeBattle=false) {
        p.undo.push(clone({notes:p.notes,foe:p.foe,seen:p.seen,turn:p.turn.foe,field:wholeBattle?p.field:undefined,player:wholeBattle?p.turn.you:undefined}));
        if(p.undo.length>12) p.undo.shift();
    }
    function undo(p) {
        const last=p.undo.pop();
        if(!last) return false;
        p.notes=last.notes; p.foe=last.foe; p.seen=last.seen; p.turn.foe=last.turn;
        if(last.field){p.field=last.field;p.turn.you=last.player;}
        return true;
    }
    function switchTo(p,side,id) {
        if(side==='foe'){
            p.notes[p.foe]=note(p);
            p.seen=(p.notes[id] && p.notes[id].seen || []).slice();
        }
        p[side]=id; p.turn[side]={};
    }
    function newBattle(p) {
        checkpoint(p,true); p.notes={}; p.seen=[]; p.turn={you:{},foe:{}}; p.field={};
    }
    const games={ch:'Pokémon Champions',sv:'Pokémon Scarlet',violet:'Pokémon Violet',sword:'Pokémon Sword',shield:'Pokémon Shield',diamond:'Pokémon Brilliant Diamond',pearl:'Pokémon Shining Pearl',firered:'Pokémon FireRed',leafgreen:'Pokémon LeafGreen'};
    const ruleSets={ch:'ch',sv:'sv',violet:'sv',sword:'ss',shield:'ss',diamond:'bdsp',pearl:'bdsp',firered:'frlg',leafgreen:'frlg'};
    const generationNumbers={ch:0,sv:9,ss:8,bdsp:8,frlg:3};
    function rules(game) { return ruleSets[game]; }
    function gen(game) {return generationNumbers[rules(game)];}
    function typesFor(game){return gen(game)===3?types.filter(t=>t!=='Fairy'):types;}
    function evCap(game){return game==='ch'?32:gen(game)===3?255:252;}
    const kantoCatalogs={};
    function catalog(game) {
        const data=BattleDex[rules(game)];
        if(rules(game)!=='frlg') return data;
        if(!kantoCatalogs[game]){
            const species=Object.assign({},data.species);
            delete species[game==='firered'?'deoxysdefense':'deoxysattack'];
            kantoCatalogs[game]=Object.assign({},data,{species});
        }
        return kantoCatalogs[game];
    }
    function speciesId(slot) {return slot.split('~')[0];}
    function nextSlot(team,id) {
        if(!team.includes(id)) return id;
        let n=2; while(team.includes(id+'~'+n)) n++;
        return id+'~'+n;
    }
    function items(game) { return BattleDex[rules(game)].items; }
    function teraOptions(id) {
        if(id.startsWith('ogerpon')) return [id.includes('wellspring')?'Water':id.includes('hearthflame')?'Fire':id.includes('cornerstone')?'Rock':'Grass'];
        if(id.startsWith('terapagos')) return [];
        return types;
    }
    function readTeam(text,game) {
        const dex=catalog(game), blocks=text.trim().split(/\n\s*\n/), team=[];
        if(!text.trim() || blocks.length>6) throw Error('Paste one to six sets, with a blank line between Pokémon.');
        for(const block of blocks) {
            const lines=block.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
            const header=lines.shift().split(/\s+@\s+/), label=header[0].replace(/\s+\([MF]\)$/,'');
            const name=(label.match(/\(([^()]*)\)$/)||[])[1] || label;
            const key=fold(name.replace(/♀/g,'F').replace(/♂/g,'M'));
            const id=key==='deoxys' && rules(game)==='frlg'?(game==='firered'?'deoxysattack':'deoxysdefense'):key, m=dex.species[id];
            if(!m || m.opponentOnly) throw Error(name+' is unavailable in this game.');
            const fail=msg=>{throw Error(m.name+' · '+msg);};
            const slotId=nextSlot(team.map(slot=>slot.id),id);
            const b={ability:m.abilities[0],profile:'neutral',moves:[]};
            if(label!==name) b.nickname=label.slice(0,label.lastIndexOf('(')).trim().slice(0,24);
            const gender=header[0].match(/\(([MF])\)$/);
            if(gender) b.gender=gender[1];
            if(header[1]){
                const item=items(game).find(x=>fold(x)===fold(header[1]));
                if(!item && header[1]!==m.item) fail('unknown held item '+header[1]);
                if(m.item && fold(header[1])!==fold(m.item)) fail('this form requires '+m.item);
                b.item=item || m.item;
            }
            let hiddenType;
            for(const line of lines) {
                const [tag,...tail]=line.split(':'); const value=tail.join(':').trim();
                if(line.startsWith('- ')){
                    const typed=line.slice(2).match(/^Hidden Power\s*\[([^\]]+)\]$/i);
                    const key=typed?'hiddenpower':fold(line.slice(2));
                    const move=({vicegrip:'visegrip',faintattack:'feintattack',hijumpkick:'highjumpkick'})[key] || key;
                    if(!m.moves.includes(move) || b.moves.includes(move) || b.moves.length===4) fail('check move '+line.slice(2));
                    if(typed){
                        hiddenType=types.find(t=>fold(t)===fold(typed[1]));
                        if(!hiddenType || !calc.Stats.getHiddenPowerIVs(calc.Generations.get(gen(game)),hiddenType)) fail('unknown Hidden Power type');
                    }
                    b.moves.push(move);
                } else if(tag==='Ability') {
                    const ability=m.abilities.find(v=>fold(v)===fold(value));
                    if(!ability) fail('unknown ability '+value);
                    b.ability=ability;
                } else if(line.endsWith(' Nature')) {
                    b.nature=line.slice(0,-7);
                    if(!natures.includes(b.nature)) fail('unknown nature');
                } else if(['EVs','SPs','IVs'].includes(tag)){
                    if((tag==='SPs' && game!=='ch') || (game==='ch' && tag!=='SPs')) fail('use '+(game==='ch'?'SPs':'EVs or IVs')+' for this game');
                    const table={}, cap=tag==='IVs'?31:evCap(game);
                    for(const entry of value.split('/')){
                        const match=entry.trim().match(/^(\d+)\s+(HP|Atk|Def|SpA|SpD|Spe)$/i);
                        if(!match || +match[1]>cap) fail('check '+tag+' spread');
                        const key=match[2].toLowerCase();
                        if(key in table) fail('repeated stat '+key);
                        table[key]=+match[1];
                    }
                    if(tag!=='IVs' && Object.values(table).reduce((a,b)=>a+b,0)>(game==='ch'?66:510)) fail('too many training points');
                    b[tag==='IVs'?'ivs':'evs']=table;
                } else if(tag==='Tera Type'){
                    if(rules(game)!=='sv' || !teraOptions(id).includes(value)) fail('unsupported Tera type '+value);
                    b.tera=value;
                } else if(tag==='Level') {
                    if(!/^\d+$/.test(value) || +value<1 || +value>100) fail('invalid level');
                    b.level=game==='ch'?50:+value;
                } else if(tag==='Shiny') { /* Cosmetic. */ }
                else fail('unsupported line “'+line+'”');
            }
            if(!b.moves.length) fail('add at least one move');
            if(hiddenType){
                const generation=calc.Generations.get(gen(game));
                if(!b.ivs) b.ivs={...calc.Stats.getHiddenPowerIVs(generation,hiddenType)};
                const ivs=Object.assign(Object.fromEntries(stats.map(stat=>[stat,31])),b.ivs);
                if(calc.Stats.getHiddenPower(generation,ivs).type!==hiddenType) fail('IVs do not match Hidden Power '+hiddenType);
            }
            team.push({id:slotId,build:b});
        }
        return team;
    }
    function effectiveAccuracy(id,data,a,b,field,gen=9) {
        if(data.acc===true || a.hasAbility('No Guard') || b.hasAbility('No Guard')) return 100;
        const weather=a.hasAbility('Air Lock','Cloud Nine') || b.hasAbility('Air Lock','Cloud Nine')?'':field.weather;
        const exposed=!b.hasItem('Utility Umbrella') && !a.hasItem('Utility Umbrella');
        if((id==='hurricane'||id==='thunder') && exposed && weather==='Rain') return 100;
        if(id==='blizzard' && gen!==3 && ['Snow','Hail'].includes(weather)) return 100;
        if(id==='toxic' && gen!==3 && a.hasType('Poison')) return 100;
        let acc=(id==='hurricane'||id==='thunder') && exposed && weather==='Sun'?50:data.acc;
        if(a.hasAbility('Compound Eyes')) acc*=1.3;
        if(a.hasAbility('Hustle') && data.cat==='Physical') acc*=.8;
        if(a.hasItem('Wide Lens')) acc*=1.1;
        if(b.hasItem('Bright Powder','Lax Incense')) acc*=.9;
        if((b.hasAbility('Sand Veil') && weather==='Sand') || (b.hasAbility('Snow Cloak') && weather==='Snow')) acc*=.8;
        return Math.min(100,Math.floor(acc+1e-8));
    }
    function order(p,summary,you,foe) {
        if(!you || !foe) return '';
        if(you.priority!==foe.priority) return you.priority>foe.priority?'you':'foe';
        const delta=summary.you.speed-summary.foe.speed;
        if(!delta) return 'tie';
        return (p.field.trickRoom?delta<0:delta>0)?'you':'foe';
    }
    function rank(a,b) {
        return (b.finish||0)-(a.finish||0) || ((a.finish && b.finish)?(b.priority-a.priority || Number(a.cost)-Number(b.cost)):0)
            || b.score-a.score || b.accuracy-a.accuracy || a.name.localeCompare(b.name);
    }
    return {games,rules,gen,catalog,typesFor,evCap,speciesId,nextSlot,sides,types,stats,natures,setup,note,checkpoint,undo,switchTo,newBattle,items,teraOptions,readTeam,effectiveAccuracy,order,rank,clone};
})();
