'use strict';
const Journey=(()=>{
    const B=Battle;
    const paldea=[['Katy','Bug'],['Brassius','Grass'],['Iono','Electric'],['Kofu','Water'],['Larry','Normal'],['Ryme','Ghost'],['Tulip','Psychic'],['Grusha','Ice']];
    function gyms(game) {
        if(Planner.rules(game)==='frlg')return [['Brock','Rock'],['Misty','Water'],['Lt. Surge','Electric'],['Erika','Grass'],['Koga','Poison'],['Sabrina','Psychic'],['Blaine','Fire'],['Giovanni','Ground']];
        if(Planner.rules(game)==='bdsp')return [['Roark','Rock'],['Gardenia','Grass'],['Maylene','Fighting'],['Crasher Wake','Water'],['Fantina','Ghost'],['Byron','Steel'],['Candice','Ice'],['Volkner','Electric']];
        if(Planner.rules(game)==='sv') return paldea;
        if(Planner.rules(game)!=='ss') return [];
        return [['Milo','Grass'],['Nessa','Water'],['Kabu','Fire'],game==='sword'?['Bea','Fighting']:['Allister','Ghost'],['Opal','Fairy'],game==='sword'?['Gordie','Rock']:['Melony','Ice'],['Piers','Dark'],['Raihan','Dragon']];
    }
    function trail(s) {
        const p=B.pair(s);
        if(!p.journey) p.journey={goal:'',badges:[],resting:[],mode:'lead'};
        return p.journey;
    }
    function member(s,slot) {return B.dex(s).species[Planner.speciesId(slot)];}
    function training(s,side,slot) {
        const entry=s.builds[[s.game,side,slot].join('/')];
        if(entry) return entry;
        const copy=Planner.clone(s);B.pair(copy)[side]=slot;
        return B.starter(copy,side);
    }
    function name(s,slot) {const b=training(s,'you',slot);return b.nickname || member(s,slot).name;}
    function goal(s) {
        const saved=trail(s).goal;
        const gym=gyms(s.game).find(([leader])=>leader===saved);
        return gym?{title:gym[0],type:gym[1],gym:true}:{title:saved || 'Choose a goal',type:Planner.typesFor(s.game).includes(saved)?saved:null,gym:false};
    }
    function matchup(s,attack,defenders) {
        const chart=B.generation(s).types.get(attack.toLowerCase()).effectiveness;
        return defenders.reduce((product,type)=>product*chart[type],1);
    }
    function incomingType(s,type,mon,b) {
        const immunities={Fire:['Flash Fire','Well-Baked Body'],Water:['Dry Skin','Storm Drain','Water Absorb'],Electric:['Lightning Rod','Motor Drive','Volt Absorb'],Ground:['Levitate','Eelevate','Earth Eater'],Grass:['Sap Sipper']};
        if((immunities[type]||[]).includes(b.ability) && !(Planner.gen(s.game)===3 && b.ability==='Lightning Rod')) return 0;
        let mult=matchup(s,type,mon.types);
        if(b.ability==='Wonder Guard' && mult<=1) return 0;
        if((b.ability==='Thick Fat' && ['Fire','Ice'].includes(type)) || (b.ability==='Heatproof' && type==='Fire') || (b.ability==='Water Bubble' && type==='Fire')) mult/=2;
        if((b.ability==='Dry Skin'||b.ability==='Fluffy') && type==='Fire') mult*=2;
        return mult;
    }
    function moveFactor(s,id,b,target) {
        const m=B.moveData(s,id,b.ivs);
        if(!m || m.cat==='Status' || !m.bp || m.unsupported || m.ohko || ['superfang','naturesmadness','ruination','struggle'].includes(id)) return 0;
        if(id==='freezedry' && target==='Water') return 2;
        if(id==='thousandarrows' && target==='Flying') return 1;
        let type=m.type;
        if(b.ability==='Normalize') type='Normal';
        else if(type==='Normal') type=({Pixilate:'Fairy',Aerilate:'Flying',Refrigerate:'Ice',Galvanize:'Electric'})[b.ability] || type;
        if(target==='Ghost' && ['Normal','Fighting'].includes(type) && ['Scrappy',"Mind’s Eye","Mind's Eye"].includes(b.ability)) return 1;
        return matchup(s,type,[target])*(id==='flyingpress'?matchup(s,'Flying',[target]):1);
    }
    function learnMethod(s,slot,id) {
        if(s.game==='ch')return 'Champions training';
        const mon=member(s,slot),code=(mon.learn || '').split(' ')[mon.moves.indexOf(id)] || '-';
        const level=code.match(/^L([0-9]+)/),methods=[];
        if(level)methods.push(level[1]==='0'?'evolution move':'level '+level[1]);
        if(code.endsWith('M'))methods.push(Planner.rules(s.game)==='ss'?'TM or TR':Planner.gen(s.game)===3?'TM or HM':'TM');
        if(code==='T')methods.push('move tutor');
        if(code==='F')methods.push('form change');
        if(code==='R')methods.push('move reminder');
        if(code==='E')methods.push('egg move');
        return methods.join(' or ') || 'check the species family or special move source';
    }
    function coverage(s,type) {
        const p=B.pair(s),ready=p.team.filter(id=>!trail(s).resting.includes(id)), hits=[],resists=[],weak=[],suggestions=[];
        const types=Planner.typesFor(s.game).filter(t=>matchup(s,t,[type])>1);
        for(const slot of ready) {
            const m=member(s,slot),b=training(s,'you',slot),label=b.nickname || m.name;
            const defense=incomingType(s,type,m,b);
            if(defense<1) resists.push({slot,label,defense});
            if(defense>1) weak.push(label);
            const equipped=b.moves.filter(id=>moveFactor(s,id,b,type)>1);
            if(equipped.length) hits.push({slot,label,moves:equipped});
            if(equipped.length) continue;
            const dex=B.dex(s).moves;
            const options=m.moves.filter(id=>moveFactor(s,id,b,type)>1 && !dex[id].faint && !dex[id].charge && !dex[id].recharge && dex[id].bp>=35 && !['firstimpression','fakeout','steelroller','synchronoise','burnup','dreameater','snore','lastresort','focuspunch','suckerpunch','thunderclap','upperhand','belch','poltergeist','naturalgift','fling'].includes(id));
            const strength=id=>dex[id].bp*(dex[id].acc===true?1:dex[id].acc/100)*(m.types.includes(dex[id].type)?1.5:1);
            options.sort((a,b)=>strength(b)-strength(a));
            if(options.length) suggestions.push({slot,label,move:options[0]});
        }
        return {hits,resists,weak,suggestions,types,resistantTypes:Planner.typesFor(s.game).filter(t=>matchup(s,type,[t])<1),count:ready.length};
    }
    function attackValue(move,targetHP){
        if(!move.damaging) return 0;
        const hp=move.survives?Math.max(0,targetHP-1):targetHP;
        return Math.min(hp,(move.low+move.high)/2)*move.accuracy/100/targetHP*(move.delayed ? 0.5 : 1)*(move.conditional ? 0.65 : 1);
    }
    function compare(a,b) {
        return b.tier-a.tier || b.finish-a.finish || b.pressure-a.pressure || b.reserve-a.reserve || Number(b.active)-Number(a.active);
    }
    function advise(s) {
        const p=B.pair(s),j=trail(s),result=[];
        for(const slot of p.team.filter(slot=>!j.resting.includes(slot))) {
            const next=Planner.clone(s),g=B.pair(next),active=p.you===slot;
            // Scout mode affects the browser list only. Predictions use recorded or equipped moves.
            g.scout=false;
            const ally=g.field.doubles && g.field.youPartner===slot;
            if(!active) B.sendIn(next,slot);
            const entry=!active&&!ally?B.hazardLoss(next,B.pokemon(next,'you')):0;
            let sim=B.battle(next);
            const threats=()=>B.visible(next,'foe',sim).filter(m=>m.damaging);
            const damage=(r,hp)=>r.survives?Math.min(r.high,hp-1):r.high;
            let enemy=threats();
            const unknown=B.visible(next,'foe',sim).some(r=>r.range==='Situational');
            const worst=enemy.slice().sort((a,b)=>damage(b,sim.you.hp)-damage(a,sim.you.hp))[0];
            const switching=j.mode==='switch' && !active && !ally;
            const entryHit=switching && worst?damage(worst,sim.you.hp):0;
            const left=sim.you.hp-entryHit;
            const info={slot,label:name(s,slot),active,level:sim.you.level,entry,entryHit,switching,worst:worst && worst.name,left,unknown};
            if(left<=0) {result.push({...info,tier:-2,finish:0,pressure:0,reserve:0,reason:'Can faint on the switch'});continue;}
            if(entryHit) {g.turn.you.hp=left;g.turn.you.unit='HP';sim=B.battle(next);enemy=threats();}
            const choices=sim.you.rows.filter(m=>m.damaging).map(move=>{
                const before=enemy.filter(r=>Planner.order(g,sim,move,r)!=='you');
                const lethal=before.find(r=>damage(r,left)>=left && !r.delayed);
                const fast=before.length===0 && enemy.length>0;
                const top=enemy.reduce((n,r)=>Math.max(n,damage(r,left)),0);
                const reliable=move.finish>=1 && !move.conditional && !move.delayed;
                const tier=lethal?0:reliable?(fast?5:4):(left>top || (fast && move.finish>0))?3:2;
                const reason=lethal?lethal.name+' can KO before this move':reliable?(fast?'Moves first with a guaranteed KO on hit':'Guaranteed KO on hit'):
                    fast?'Moves before the projected attacks':left>top&&enemy.length?'Survives the strongest projected hit':'Can deal damage this turn';
                return {...info,move,tier,finish:move.finish || 0,pressure:attackValue(move,sim.foe.hp),reserve:(left-(fast && reliable?0:top))/sim.you.max,reason};
            }).sort(compare);
            result.push(choices[0] || {...info,tier:-1,finish:0,pressure:0,reserve:0,reason:'No projected damaging move'});
        }
        return result.sort(compare);
    }
    return {gyms,trail,member,training,name,goal,coverage,advise,learnMethod};
})();
