'use strict';
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../assets/battle'), ctx={};
ctx.window=ctx;
vm.createContext(ctx);
for (const file of ['vendor/calc-data.js','vendor/calc.js','catalog.js','engine.js']) vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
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
