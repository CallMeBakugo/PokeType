'use strict';
const statNames={hp:'HP',atk:'Attack',def:'Defense',spa:'Sp. Atk',spd:'Sp. Def',spe:'Speed'};
function numberEntry(label,value,min,max,changed) {
    const group=el('label'),input=el('input','entry');input.type='number';input.inputMode='numeric';input.min=min;input.max=max;input.step='1';input.value=value;
    input.oninput=()=>changed(input.value);group.append(el('span','block-label',label),input);return group;
}
function profileEditor(side,slot,options={}) {
    const m=Journey.member(state,slot), draft=Planner.clone(Journey.training(state,side,slot));
    const ch=state.game==='ch', group=B.profiles[draft.profile] || B.profiles.neutral;
    const cap=Planner.evCap(state.game), totalCap=ch?66:510;
    const values={},ivs={};
    let example=options.add && !state.builds[[state.game,side,slot].join('/')];
    let level=ch?50:draft.level || 50, nature=draft.nature || group[1],trainingTab=false;
    for(const stat of Planner.stats){
        values[stat]=draft.evs?(draft.evs[stat] || 0):group.slice(2).includes(stat)?(ch?32:252):0;
        ivs[stat]=draft.ivs && draft.ivs[stat]!==undefined?draft.ivs[stat]:31;
    }
    function valid(){
        if(!String(level).trim() || !Number.isInteger(+level) || +level<1 || +level>100) return 'Enter a level from 1 to 100.';
        for(const [table,max] of [[values,cap],...(ch?[]:[[ivs,31]])]){
            for(const stat of Planner.stats) if(!String(table[stat]).trim() || !Number.isInteger(+table[stat]) || +table[stat]<0 || +table[stat]>max) return 'Enter '+statNames[stat]+' as a whole number from 0 to '+max+'.';
        }
        if(Object.values(values).reduce((a,b)=>a+Number(b),0)>totalCap) return 'The training total exceeds '+totalCap+'.';
        return '';
    }
    function makeBuild(){
        const build=Object.assign({},draft,{level:+level,nature,profile:'neutral',evs:{}});
        for(const stat of Planner.stats) build.evs[stat]=+values[stat];
        if(!ch){build.ivs={};for(const stat of Planner.stats) build.ivs[stat]=+ivs[stat];}
        return build;
    }
    function draw(){
        sheet(m.name+' profile',options.back);
        const box=$('sheet-body'),switcher=el('div','tabs');
        for(const [v,label] of [[false,'Pokémon'],[true,'Training']]){
            const b=btn(trainingTab===v?'active':'',label,()=>{trainingTab=v;draw();});b.setAttribute('aria-pressed',String(trainingTab===v));switcher.append(b);
        }
        box.append(switcher);
        if(!trainingTab){
            const names=el('div','split'),nickname=el('label'),input=el('input','entry');
            input.value=draft.nickname || '';input.maxLength=24;input.placeholder=m.name;input.oninput=()=>draft.nickname=input.value.trim();
            nickname.append(el('span','block-label','Nickname'),input);
            const lvl=numberEntry('Level',level,1,100,x=>level=x);lvl.lastChild.disabled=ch;
            names.append(nickname,lvl);box.append(names);
            box.append(field('Nature',vals(Planner.natures),nature,x=>nature=x),field('Ability',vals(m.abilities),draft.ability,x=>draft.ability=x));
            const item=btn('wide','Held item · '+(m.item || draft.item || 'None'),()=>chooseItem(draft.item,x=>{draft.item=x;draw();},draw));
            item.disabled=!!m.item;box.append(item);
            title(box,'Equipped moves');
            if(example)box.append(el('p','blurb','These are example moves. Replace them with the moves your Pokémon knows.'),btn('link','Clear example moves',()=>{example=false;draft.moves=[];draw();}));
            const pick=i=>{
                const rows=m.moves.map(id=>{
                    const move=B.moveData(state,id,ivs);
                    return {id,name:move.name,detail:move.type+' · '+move.cat,disabled:draft.moves.includes(id)&&id!==draft.moves[i]};
                }).sort((a,b)=>a.name.localeCompare(b.name));
                searchList('Choose move',rows,x=>{example=false;draft.moves[i]=x.id;draw();},{back:draw,placeholder:'Search legal moves'});
            };
            draft.moves.forEach((id,i)=>{
                const row=el('div','equipped'),mve=B.moveData(state,id,ivs),change=btn('choice',mve.name+' · '+mve.type,()=>pick(i));
                const remove=btn('link danger','Remove',()=>{draft.moves.splice(i,1);draw();});remove.disabled=draft.moves.length===1;
                remove.setAttribute('aria-label','Remove '+mve.name);row.append(change,remove);box.append(row);
            });
            if(draft.moves.length<4 && draft.moves.length<m.moves.length) box.append(btn('wide','Add move',()=>pick(draft.moves.length)));
        } else {
            box.append(el('p','blurb',ch?'Champions uses level 50 and up to 66 stat points.':'Enter the values from your game. New untrained profiles start at 0 EVs and 31 IVs.'));
            const budget=el('div','training-budget'), grid=el('div','stat-grid'+(ch?' champions':''));
            grid.append(el('strong','','Stat'),el('strong','',ch?'SP':'EV'));
            if(!ch) grid.append(el('strong','','IV'));
            grid.append(el('strong','','Final'));const totals={};
            const update=()=>{const n=Object.values(values).reduce((a,b)=>a+Number(b),0);budget.textContent=n+' / '+totalCap+(ch?' SP':' EVs');budget.classList.toggle('error',n>totalCap);
                const preview=Planner.clone(state);B.pair(preview)[side]=slot;B.pair(preview).turn[side]={};
                preview.builds[[state.game,side,slot].join('/')]=makeBuild();
                const finalStats=valid()?{}:B.pokemon(preview,side).rawStats;
                for(const stat of Planner.stats) totals[stat].textContent=finalStats[stat] || '–';
            };
            for(const stat of Planner.stats){
                grid.append(el('span','',statNames[stat]));
                for(const [table,max,key] of [[values,cap,ch?'SP':'EV'],...(ch?[]:[[ivs,31,'IV']])]){
                    const item=numberEntry(statNames[stat]+' '+key,table[stat],0,max,x=>{table[stat]=x;update();});item.firstChild.className='sr';grid.append(item);
                }
                totals[stat]=el('b','party-level');grid.append(totals[stat]);
            }
            update();box.append(budget,grid);
            box.append(field('Apply a training preset',[['','Choose preset'],...Object.entries(B.profiles).map(([id,p])=>[id,p[0]])],'',id=>{
                if(!id)return;const preset=B.profiles[id];for(const stat of Planner.stats) values[stat]=preset.slice(2).includes(stat)?cap:0;
                nature=preset[1];draw();
            }));
        }
        const error=el('p','error');error.setAttribute('role','alert');
        box.append(error,btn('save',options.add?'Add to party':'Save profile',()=>{
            if(!draft.moves.length){error.textContent='Equip at least one move on the Pokémon tab.';return;}
            const problem=valid();if(problem){error.textContent=problem;return;}
            if(options.add){
                if(p().team.length>=6 || p().team.includes(slot)){error.textContent='Party slot is unavailable.';return;}
                p().team.push(slot);
                if(p().team.length===1) B.setSpecies(state,'you',slot);
            }
            state.builds[[state.game,side,slot].join('/')]=makeBuild();
            if(side==='foe') p().foeChosen=true;
            closeSheet(true); rerank();if(options.done)options.done();
        }));
    }
    draw();
}
function addParty(back){
    if(p().team.length>=6)return;
    searchList('Add to party',allSpecies('you'),o=>{
        const slot=Planner.nextSlot(p().team,o.id);
        profileEditor('you',slot,{add:true,back:()=>addParty(back),done:back});
    },{back,placeholder:'Search Pokémon or form'});
}
