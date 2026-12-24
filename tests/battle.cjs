'use strict';
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../assets/battle'), ctx={};
ctx.window=ctx;
vm.createContext(ctx);
for (const file of ['vendor/calc-data.js','vendor/calc.js','catalog.js','planner.js','engine.js','journey.js']) vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
const B=vm.runInContext('Battle',ctx),s=B.fresh();
const initial=B.battle(s);
assert.equal(initial.you.rows[0].name,'Brave Bird');assert.equal(initial.you.rows[0].range,'45.1–53.6%');
assert.equal(initial.foe.rows[0].name,'Flamethrower');assert.equal(initial.foe.rows[0].range,'46.2–55.1%');
assert.equal(initial.foe.rows.find(x=>x.id==='earthquake').range,'0%');
for(const move of ['rockslide','thunderpunch','roost','protect']) assert.ok(B.mark(s,move));
assert.equal(B.mark(s,'earthquake'),false);
assert.equal(B.visible(s,'foe',B.battle(s)).length,4);
assert.ok(B.mark(s,'protect'));
B.setSpecies(s,'foe','pikachu'); // Pikachu is absent in Champions in some snapshots.
if (B.pair(s).foe==='pikachu') assert.equal(B.pair(s).seen.length,0);
s.game='sv';assert.equal(B.dex(s).species.pidgeot,undefined);
assert.ok(!B.dex(s).species.charizard.moves.includes('roost'));
const fresh=B.fresh();
if(process.argv.includes('--default')) fs.writeFileSync(path.join(root,'initial.json'),JSON.stringify({state:fresh,summary:B.battle(fresh)}));
else {
    const packaged=JSON.parse(fs.readFileSync(path.join(root,'initial.json'),'utf8'));
    assert.equal(JSON.stringify(packaged), JSON.stringify({state:fresh,summary:B.battle(fresh)}));
}
const trained=B.fresh();
B.saveBuild(trained,'foe',{ability:'Blaze',profile:'physical',moves:['thunderpunch','rockslide','flamethrower','earthquake']});
assert.equal(B.battle(trained).foe.rows[0].id,'thunderpunch');
assert.equal(B.battle(trained).foe.rows[0].range,'57–67.1%');
B.setSpecies(trained,'foe','gengar'); assert.equal(B.pair(trained).seen.length,0);
B.setSpecies(trained,'foe','charizard');assert.equal(B.build(trained,'foe').profile,'physical');
trained.game='sv'; assert.equal(B.build(trained,'foe').profile,'neutral');
assert.ok(!B.dex(trained).species['ogerponhearthflametera']);
const match=B.fresh(); B.setSpecies(match,'you','raticate');
const testHalf=B.dex(match).species.raticate;
if(!testHalf) {
    const user=Object.keys(B.dex(match).species).find(id=>B.dex(match).species[id].moves.includes('superfang'));
    B.setSpecies(match,'you',user);
}
B.saveBuild(match,'you',{ability:B.species(match,'you').abilities[0],profile:'neutral',moves:['superfang']});
assert.equal(B.battle(match).you.rows[0].range,'49.7%');
B.setSpecies(match,'foe','gengar');
assert.equal(B.battle(match).you.rows[0].range,'0%');
const P=vm.runInContext('Planner',ctx);
const row=(s,side,id)=>B.battle(s)[side].rows.find(r=>r.id===id);
const turn=B.fresh(),g=B.pair(turn);
B.saveBuild(turn,'you',{...B.build(turn,'you'),moves:['bravebird','quickattack','airslash','heatwave']});
g.turn.foe.hp=20;
let snap=B.battle(turn);
assert.equal(snap.you.rows[0].id,'quickattack');
assert.equal(snap.you.rows[0].low,24);assert.equal(snap.you.rows[0].high,28);assert.equal(snap.you.rows[0].finish,1);
assert.equal(row(turn,'you','bravebird').note,'Recoil 7 HP');
assert.equal(row(turn,'you','airslash').finish,.95);
assert.equal(P.order(g,snap,snap.you.rows[0],snap.foe.rows[0]),'you');
g.turn.foe.hp=24;assert.equal(row(turn,'you','quickattack').ko,1);
g.turn.foe.hp=26;assert.equal(row(turn,'you','quickattack').ko,6/16);
g.turn.foe.hp=29;assert.equal(row(turn,'you','quickattack').ko,0);
g.turn.foe={hp:50,unit:'%'};assert.equal(B.battle(turn).foe.hp,77);
g.turn.foe={mega:'charizardmegax'};assert.equal(B.battle(turn).foe.name,'Charizard-Mega-X');
assert.equal(B.pokemon(turn,'foe').ability,'Tough Claws');
assert.equal(B.pair(turn).foe,'charizard');
g.turn.foe={};g.turn.you={boosts:{spe:-3}};
snap=B.battle(turn);const you=row(turn,'you','bravebird'),foe=row(turn,'foe','flamethrower');
assert.equal(P.order(g,snap,you,foe),'foe');g.field.trickRoom=true;assert.equal(P.order(g,snap,you,foe),'you');
g.field.you={isLightScreen:true};assert.ok(row(turn,'foe','flamethrower').high<foe.high);
assert.equal(row(turn,'you','bravebird').high,you.high);
g.field.foe={isProtected:true};assert.equal(row(turn,'you','bravebird').high,0);
g.field.foe={}; g.field.you={};g.turn.you={};
assert.ok(B.mark(turn,'rockslide'));g.notes.charizard={seen:[],item:'Life Orb',ability:'Blaze'};
B.setSpecies(turn,'foe','gengar');assert.equal(g.seen.length,0);
B.setSpecies(turn,'foe','charizard');assert.equal(g.seen[0],'rockslide');assert.equal(B.pokemon(turn,'foe').item,'Life Orb');
assert.equal(B.threat(g,B.battle(turn)).id,'rockslide');
P.newBattle(g);assert.equal(g.seen.length,0);assert.equal(B.pokemon(turn,'foe').item,undefined);
assert.equal(P.undo(g),true);assert.equal(g.seen[0],'rockslide');assert.equal(g.field.trickRoom,true);
g.field.doubles=true;g.field.foePartner='blastoise';g.field.foeAbility='Torrent';
g.field.foe={isProtected:true};g.turn.foe={hp:36};B.focusPartner(turn,'foe');
assert.equal(g.foe,'blastoise');assert.equal(g.field.foe.isProtected,false);
B.focusPartner(turn,'foe');assert.equal(g.foe,'charizard');assert.equal(g.turn.foe.hp,36);
assert.equal(g.field.foe.isProtected,true);assert.equal(g.seen[0],'rockslide');
const sv=B.fresh();sv.game='sv';const sp=B.pair(sv);
B.saveBuild(sv,'you',{...B.build(sv,'you'),moves:['thunderbolt']});
assert.ok(row(sv,'you','thunderbolt').high>0);sp.turn.foe.tera='Ground';assert.equal(row(sv,'you','thunderbolt').high,0);
sp.turn.foe={};sp.field.you={isSR:true,spikes:3};
const plain=B.hazardLoss(sv,B.pokemon(sv,'you'));assert.ok(plain>0);
B.saveBuild(sv,'you',{...B.build(sv,'you'),item:'Heavy-Duty Boots'});assert.equal(B.hazardLoss(sv,B.pokemon(sv,'you')),0);
sp.team=['pikachu','charizard','blastoise'];const old=JSON.stringify(sv);
const bench=B.switches(sv);assert.equal(bench.length,2);assert.equal(JSON.stringify(sv),old);
assert.ok(bench[0].left/bench[0].max>=bench[1].left/bench[1].max);
const teamText='Sparky (Pikachu) (F) @ Light Ball\nAbility: Static\nLevel: 100\nTera Type: Water\nEVs: 4 HP / 252 SpA / 252 Spe\nIVs: 0 Atk\nTimid Nature\n- Thunderbolt\n- Quick Attack\n\nCharizard\nAbility: Blaze\n- Flamethrower';
const pair=P.readTeam(teamText,'sv');
assert.equal(pair.length,2);assert.equal(pair[0].build.gender,'F');assert.equal(pair[0].build.evs.spa,252);assert.equal(pair[0].build.item,'Light Ball');assert.equal(pair[0].build.tera,'Water');assert.equal(pair[0].build.ivs.atk,0);
assert.throws(()=>P.readTeam(teamText.replace('Flamethrower','Made Up Move'),'sv'),/check move/);
assert.throws(()=>P.readTeam(teamText.replace('4 HP','252 HP'),'sv'),/too many/);
assert.throws(()=>P.readTeam(teamText.replace('Light Ball','Made Up Item'),'sv'),/unknown held item/);
assert.equal(P.readTeam(teamText+'\n\n'+teamText,'sv')[2].id,'pikachu~2');
const chImport=P.readTeam('Pidgeot\nSPs: 32 Atk / 32 Spe / 2 HP\n- Brave Bird','ch');assert.equal(chImport[0].build.evs.hp,2);
B.sendIn(sv,'charizard');assert.equal(sp.you,'charizard');assert.equal(B.pokemon(sv,'you').curHP(),77);
B.setSpecies(sv,'you','ogerponwellspring');sp.turn.you.tera='Water';assert.equal(B.pokemon(sv,'you').ability,'Embody Aspect (Wellspring)');
const spread=B.fresh(), f=B.pair(spread).field;
B.saveBuild(spread,'you',{...B.build(spread,'you'),moves:['heatwave']});
const single=row(spread,'you','heatwave').high; f.doubles=true;
const dbl=row(spread,'you','heatwave').high;assert.ok(dbl<single);
f.foePartner='maushold';f.foeAbility='Friend Guard';assert.ok(row(spread,'you','heatwave').high<dbl);

const J=vm.runInContext('Journey',ctx);
const oldSave={game:'sv',games:{ch:{you:'pidgeot',foe:'charizard',seen:[],scout:false},sv:{you:'pikachu',foe:'charizard',team:['pikachu'],seen:['flamethrower'],scout:false}},builds:{'sv/you/pikachu':{ability:'Static',moves:['thunderbolt'],profile:'special'}}};
B.migrate(oldSave);oldSave.game='violet';assert.equal(B.pair(oldSave).team[0],'pikachu');
assert.equal(B.build(oldSave,'you').profile,'special');B.build(oldSave,'you').profile='neutral';
oldSave.game='sv';assert.equal(B.build(oldSave,'you').profile,'special');assert.equal(B.pair(oldSave).seen[0],'flamethrower');
const trip=B.fresh();trip.game='sword';const gp=B.pair(trip),trail=J.trail(trip);
gp.team=['sobble','grookey'];gp.you='grookey';gp.foe='vulpix';gp.foeChosen=true;
trip.builds['sword/foe/vulpix']={level:23,ability:'Flash Fire',moves:['ember'],profile:'neutral'};
trip.builds['sword/you/grookey']={level:22,ability:'Overgrow',moves:['branchpoke'],profile:'neutral'};
trip.builds['sword/you/sobble']={level:24,ability:'Torrent',moves:['waterpulse'],profile:'neutral',nature:'Modest',evs:{spa:100},ivs:{spe:0}};
const before=JSON.stringify(trip),coach=J.advise(trip);
assert.equal(coach[0].slot,'sobble');assert.equal(coach[0].move.id,'waterpulse');assert.equal(coach[0].level,24);
assert.equal(JSON.stringify(trip),before);
// The widget gets the recommended species and move, even for a nicknamed bench member.
{
    const state=P.clone(trip);
    state.builds['sword/you/sobble']=P.readTeam('Bubbles (Sobble)\nLevel: 24\n- Water Pulse','sword')[0].build;
    const legacy={partyPick:'Bubbles · Water Pulse'};
    let saved;
    const desk={Battle:B,Journey:J,partyAdvice:[],window:{},Element:class {},
        document:{getElementById:()=>({}),addEventListener(){}},
        PokeType:{load:()=>JSON.stringify({state,summary:legacy}),save:data=>{saved=JSON.parse(data);}}};
    vm.runInNewContext(fs.readFileSync(path.join(root,'desk.js'),'utf8'),desk);
    desk.render=()=>{};
    desk.window.refreshBattle();
    assert.equal(desk.partyAdvice[0].label,'Bubbles');
    assert.equal(saved.summary.speciesPick,'Sobble · Water Pulse');
    assert.equal(saved.summary.partyPick,undefined);
    assert.ok(!JSON.stringify(saved.summary).includes('Bubbles'));

    // Review must show which nickname belongs to which build before saving.
    const nodes=[];
    desk.Planner=P;
    desk.pocketMode=true;
    desk.sheet=()=>{nodes.length=0;};
    desk.document.getElementById=()=>({append:(...items)=>nodes.push(...items)});
    desk.document.createElement=tag=>({tag,setAttribute(){}});
    vm.runInNewContext(fs.readFileSync(path.join(root,'controls.js'),'utf8'),desk);
    desk.importSheet();
    nodes.find(n=>n.tag==='textarea').value='Bubbles (Sobble)\nLevel: 24\n- Water Pulse\n\nSobble\nLevel: 7\n- Water Pulse';
    nodes.find(n=>n.textContent==='Review team').onclick();
    assert.deepEqual(nodes.filter(n=>n.tag==='h3').map(n=>n.textContent),['Bubbles (Sobble) · Lv. 24','Sobble · Lv. 7']);
}
trail.mode='switch';const switchCoach=J.advise(trip).find(x=>x.slot==='sobble');assert.ok(switchCoach.entryHit>0);
let report=J.coverage(trip,'Fire');assert.equal(report.hits[0].slot,'sobble');assert.equal(report.resists[0].slot,'sobble');assert.deepEqual(Array.from(report.weak),['Grookey']);
trail.resting=['sobble'];assert.equal(J.advise(trip)[0].slot,'grookey');assert.equal(J.coverage(trip,'Fire').hits.length,0);
trail.resting=[];gp.team=['sandshrew'];trip.builds['sword/you/sandshrew']={level:27,moves:['dig'],ability:'Sand Veil',profile:'neutral'};
report=J.coverage(trip,'Fire');assert.equal(report.hits.length,1);assert.equal(report.resists.length,0);
trip.builds['sword/you/sandshrew'].moves=['scratch'];report=J.coverage(trip,'Fire');assert.equal(report.hits.length,0);assert.ok(report.suggestions.length);assert.match(J.learnMethod(trip,'sandshrew','rockslide'),/TM or TR/);
assert.ok(J.gyms('sword').some(x=>x[0]==='Bea'));assert.ok(J.gyms('shield').some(x=>x[0]==='Allister'));assert.equal(J.gyms('ch').length,0);
trail.goal='Kabu';trail.badges.push('Kabu');assert.equal(J.goal(trip).type,'Fire');
trip.game='shield';assert.equal(J.trail(trip).badges.length,0);assert.equal(B.pair(trip).team.length,0);
trip.game='sword';gp.team=['sobble','sobble~2'];trip.builds['sword/you/sobble~2']={...trip.builds['sword/you/sobble'],level:7,nickname:'Bubbles'};
B.sendIn(trip,'sobble~2');assert.equal(B.pokemon(trip,'you').level,7);assert.equal(B.species(trip,'you').name,'Sobble');assert.equal(J.name(trip,'sobble~2'),'Bubbles');
const junior=B.battle(trip).you.rows[0].high;B.sendIn(trip,'sobble');assert.ok(B.battle(trip).you.rows[0].high>junior);
const stats=B.pokemon(trip,'you').rawStats;B.saveBuild(trip,'you',{...B.build(trip,'you'),nature:'Adamant',evs:{spa:0},ivs:{spe:31}});
const updated=B.pokemon(trip,'you').rawStats;assert.ok(updated.spa<stats.spa && updated.spe>stats.spe);
assert.equal(P.readTeam(teamText,'violet')[0].build.level,100);
assert.equal(P.readTeam('Pidgeot\nLevel: 12\n- Brave Bird','ch')[0].build.level,50);
assert.ok(!B.dex(trip).species.pidgeot);assert.equal(B.dex(trip).moves.grassyglide.bp,70);

// Upgrade a five-title save in place and keep every new adventure independent.
const upgrade=B.fresh();
B.pair(upgrade);
for(const game of ['diamond','pearl','firered','leafgreen']) delete upgrade.games[game];
upgrade.games.sword.team=['sobble'];upgrade.games.sword.journey={badges:['Kabu']};
B.migrate(upgrade);assert.deepEqual(upgrade.games.sword.team,['sobble']);
assert.deepEqual(upgrade.games.sword.journey.badges,['Kabu']);
for(const game of ['diamond','pearl','firered','leafgreen']){
    upgrade.game=game;
    assert.equal(B.pair(upgrade).team.length,0);assert.equal(J.trail(upgrade).badges.length,0);
    const kanto=P.rules(game)==='frlg';
    assert.equal(J.gyms(game).length,8);assert.equal(J.gyms(game)[0][0],kanto?'Brock':'Roark');
    assert.equal(P.typesFor(game).includes('Fairy'),!kanto);
    B.pair(upgrade).team.push(B.pair(upgrade).you);J.trail(upgrade).badges.push(J.gyms(game)[0][0]);
    const dex=B.dex(upgrade);
    assert.equal(dex.species.clefairy.types[0],kanto?'Normal':'Fairy');
    assert.equal(dex.species.gengar.abilities[0],kanto?'Levitate':'Cursed Body');
    assert.equal(dex.moves.shadowball.cat,kanto?'Physical':'Special');
    assert.equal(dex.moves.bite.cat,kanto?'Special':'Physical');
    assert.equal(J.learnMethod(upgrade,'pikachu','quickattack'),kanto?'level 11':'level 1');
    assert.equal(dex.moves.thunderbolt.bp,kanto?95:90);
    assert.equal(J.coverage(upgrade,'Ghost').resistantTypes.includes('Steel'),kanto);
    assert.equal(B.battle(upgrade).gameTitle,B.games[game].replace('Pokémon ',''));
    const starter=kanto?'Squirtle':'Piplup',move=kanto?'Bubble':'Water Gun';
    B.saveBuild(upgrade,'you',P.readTeam(starter+'\nLevel: 12\n- '+move,game)[0].build);
    B.saveBuild(upgrade,'foe',{...B.build(upgrade,'foe'),level:12});
    assert.equal(J.advise(upgrade)[0].move.name,move);
}
assert.ok(!P.catalog('diamond').items.includes('Assault Vest'));
assert.ok(!P.catalog('firered').species.deoxysdefense && !P.catalog('leafgreen').species.deoxysattack);
assert.equal(P.readTeam('Deoxys\n- Psychic','leafgreen')[0].id,'deoxysdefense');
assert.equal(P.readTeam('Deoxys\n- Psychic','firered')[0].id,'deoxysattack');
assert.ok(P.catalog('leafgreen').species.treecko.opponentOnly);
assert.throws(()=>P.readTeam('Treecko\n- Pound','firered'),/unavailable/);
assert.equal(P.readTeam('Nidoran♀\n- Scratch','firered')[0].id,'nidoranf');
assert.equal(P.readTeam('Krabby\n- ViceGrip','firered')[0].build.moves[0],'visegrip');
assert.equal(P.readTeam('Pikachu\nEVs: 255 Atk / 255 Spe\n- Quick Attack','leafgreen')[0].build.evs.atk,255);
assert.throws(()=>P.readTeam('Pikachu\nEVs: 255 Atk\n- Quick Attack','diamond'),/spread/);
const kanto=B.fresh();kanto.game='firered';const kp=B.pair(kanto);
B.setSpecies(kanto,'you','unown');
B.saveBuild(kanto,'you',P.readTeam('Unown\n- Hidden Power [Ground]','firered')[0].build);
assert.equal(row(kanto,'you','hiddenpower').type,'Ground');assert.equal(row(kanto,'you','hiddenpower').cat,'Physical');
assert.throws(()=>P.readTeam('Unown\nIVs: 31 Spe\n- Hidden Power [Ground]','firered'),/do not match/);
B.setSpecies(kanto,'you','squirtle');B.setSpecies(kanto,'foe','onix');
B.saveBuild(kanto,'you',{...B.build(kanto,'you'),moves:['surf','tackle']});
B.saveBuild(kanto,'foe',{...B.build(kanto,'foe'),ability:'Sturdy',moves:['tackle']});
const noBadge=B.battle(kanto),ordinary=B.pokemon(kanto,'you').rawStats.atk;
assert.ok(noBadge.you.rows.find(m=>m.id==='surf').finish>0);
J.trail(kanto).badges=['Brock','Koga','Blaine','Lt. Surge'];
const badge=B.battle(kanto),buffed=B.pokemon(kanto,'you').clone().rawStats;
assert.equal(B.pokemon(kanto,'you').rawStats.atk,ordinary);
assert.equal(buffed.atk,Math.floor(ordinary*1.1));
assert.equal(badge.you.speed,Math.floor(noBadge.you.speed*1.1));assert.equal(badge.foe.speed,noBadge.foe.speed);
assert.ok(badge.you.rows.find(m=>m.id==='surf').high>noBadge.you.rows.find(m=>m.id==='surf').high);
assert.ok(badge.foe.rows[0].high<=noBadge.foe.rows[0].high);
kp.field.linkBattle=true;assert.deepEqual(B.battle(kanto),noBadge);
kanto.game='diamond';B.setSpecies(kanto,'you','squirtle');B.setSpecies(kanto,'foe','onix');
B.saveBuild(kanto,'you',{...B.build(kanto,'you'),moves:['surf']});
B.saveBuild(kanto,'foe',{...B.build(kanto,'foe'),ability:'Sturdy'});
assert.equal(row(kanto,'you','surf').survives,true);

let total=0, slots=0;
for(const game of Object.keys(B.games)) {
    s.game=game;
    for(const [id,mon] of Object.entries(B.dex(s).species)){
        B.setSpecies(s,'foe',id);
        const build=B.starter(s,'foe');
        assert.equal(build.moves.length,Math.min(4,mon.moves.length));assert.equal(new Set(build.moves).size,build.moves.length);
        assert.ok(build.moves.every(m=>mon.moves.includes(m)));
        if (process.argv.includes('--full')) {
            B.pair(s).scout=true;
            const result=B.battle(s);assert.equal(result.foe.rows.length,mon.moves.length);
        }
        total++; slots+=mon.moves.length;
    }
}
console.log('Offline battle checks passed across '+total+' game-specific species and forms ('+slots+' learnset entries).');
