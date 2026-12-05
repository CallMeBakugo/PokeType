'use strict';
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../assets/battle'), ctx={};
ctx.window=ctx;
vm.createContext(ctx);
for (const file of ['vendor/calc-data.js','vendor/calc.js','catalog.js','planner.js','engine.js']) vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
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
assert.throws(()=>P.readTeam(teamText+'\n\n'+teamText,'sv'),/one set per form/);
const chImport=P.readTeam('Pidgeot\nSPs: 32 Atk / 32 Spe / 2 HP\n- Brave Bird','ch');assert.equal(chImport[0].build.evs.hp,2);
B.sendIn(sv,'charizard');assert.equal(sp.you,'charizard');assert.equal(B.pokemon(sv,'you').curHP(),77);
B.setSpecies(sv,'you','ogerponwellspring');sp.turn.you.tera='Water';assert.equal(B.pokemon(sv,'you').ability,'Embody Aspect (Wellspring)');
const spread=B.fresh(), f=B.pair(spread).field;
B.saveBuild(spread,'you',{...B.build(spread,'you'),moves:['heatwave']});
const single=row(spread,'you','heatwave').high; f.doubles=true;
const dbl=row(spread,'you','heatwave').high;assert.ok(dbl<single);
f.foePartner='maushold';f.foeAbility='Friend Guard';assert.ok(row(spread,'you','heatwave').high<dbl);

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
