'use strict';
let pocketMode=location.hash==='#companion', partyAdvice=[];
function showMode(pocket){
    pocketMode=pocket;
    $('pocket').hidden=!pocket;$('battle-desk').hidden=pocket;
    for(const [id,chosen] of [['pocket-tab',pocket],['battle-tab',!pocket]]){
        $(id).classList.toggle('selected',chosen);$(id).setAttribute('aria-pressed',String(chosen));
    }
    $('rules').hidden=pocket;
    if(state && pocket) renderPocket();
    window.scrollTo(0,0);
}
window.showBattleMode=pocket=>{if(layer)closeSheet(true);showMode(pocket);};
function pickOpponent(){
    searchList('Who are you facing?',allSpecies(),o=>{
        const initial=Journey.training(state,'foe',o.id);
        let level=state.game==='ch'?50:initial.level || 50;
        sheet(o.name+' encounter',pickOpponent);const box=$('sheet-body');
        const input=numberEntry('Opponent level',level,1,100,x=>level=x);input.lastChild.disabled=state.game==='ch';
        const error=el('p','error');error.setAttribute('role','alert');
        box.append(input,el('p','blurb','Rotom checks your equipped moves against this opponent. You can edit its profile or record revealed moves in Battle.'),error,
            btn('save','Compare my party',()=>{
                if(!Number.isInteger(+level) || +level<1 || +level>100){error.textContent='Enter a level from 1 to 100.';return;}
                B.setSpecies(state,'foe',o.id);B.saveBuild(state,'foe',Object.assign({},initial,{level:+level}));p().foeChosen=true;saveClose();
            }));
    },{placeholder:'Search opposing Pokémon'});
}
function inspectAdvice(){
    sheet('Party matchup');const box=$('sheet-body'),j=Journey.trail(state),foe=summary.foe;
    box.append(el('p','blurb',foe.name+' · Lv. '+foe.level+' · '+(p().seen.length===4?'Four revealed moves':p().seen.length?'Revealed moves plus the opponent build':'Opponent’s example or edited moveset')),
        field('When will you send it out?',[['lead','Free entry'],['switch','Switch during this turn']],j.mode,v=>{j.mode=v;rerank();inspectAdvice();}),
        el('p','subtle',j.mode==='switch'?'A bench member takes entry hazards and the strongest projected hit on the switch.':'Bench members enter at full HP before hazards. The active battler keeps its entered HP.'));
    for(const [index,r] of partyAdvice.entries()){
        const item=el('div','advice-row');item.append(el('strong','',(index+1)+'. '+r.label+' · Lv. '+r.level),el('div','move-pick',r.move?r.move.name+' · '+r.move.range:r.reason));
        if(r.move)item.append(el('p','subtle',r.reason+' · '+hpRange(r.move)+(r.move.note?' · '+r.move.note:'')));
        if(r.worst)item.append(el('p','subtle','Incoming threat · '+r.worst+(r.switching?' · up to '+r.entryHit+' HP on switch':'')));
        if(r.entry)item.append(el('p','subtle','Entry hazards · '+r.entry+' HP'));
        if(r.unknown)item.append(el('p','subtle','A situational opposing move has unknown damage.'));
        if(r.move)item.append(btn('link','Open this battle',()=>{B.sendIn(state,r.slot);closeSheet(true);rerank();showMode(false);}));
        box.append(item);
    }
    if(!partyAdvice.length)box.append(el('p','blurb','Add an available party member to compare moves.'));
}
function manageMember(slot){
    const m=Journey.member(state,slot),j=Journey.trail(state),label=Journey.name(state,slot);
    sheet(label);const box=$('sheet-body'),b=Journey.training(state,'you',slot);
    box.append(el('p','blurb',m.name+' · Lv. '+(b.level || 50)+' · '+m.types.join(' / ')),
        btn('save','Edit Pokémon',()=>profileEditor('you',slot,{back:()=>manageMember(slot)})),
        checkbox('Available for battle',!j.resting.includes(slot),ready=>{
            j.resting=j.resting.filter(k=>k!==slot);if(!ready)j.resting.push(slot);rerank();manageMember(slot);
        }),btn('wide','Make active',()=>{B.sendIn(state,slot);saveClose();}),
        btn('wide danger','Remove from party',()=>{
            p().team=p().team.filter(k=>k!==slot);j.resting=j.resting.filter(k=>k!==slot);saveClose();
        }));
    if(state.game!=='ch' && (b.level || 50)<100) box.append(btn('wide','Level up to '+((b.level || 50)+1),()=>{
        state.builds[[state.game,'you',slot].join('/')]=Object.assign({},b,{level:(b.level || 50)+1});rerank();manageMember(slot);
    }));
}
function chooseGoal(){
    const rows=Journey.gyms(state.game).map(([id,type])=>({id,name:id+' · '+type,detail:Journey.trail(state).badges.includes(id)?'Badge earned':'Gym Leader'}));
    rows.push(...Planner.typesFor(state.game).map(type=>({id:type,name:type,detail:'Type practice'})));
    searchList('Choose your next challenge',rows,o=>{Journey.trail(state).goal=o.id;saveClose();},{placeholder:'Search a Gym Leader or type'});
}
function checkup(){
    sheet('Party checkup');const box=$('sheet-body'),reports=Planner.typesFor(state.game).map(type=>({type,report:Journey.coverage(state,type)}));
    if(!reports[0].report.count){box.append(el('p','blurb','Add an available Pokémon to check your party.'));return;}
    function section(label,rows,empty){
        title(box,label);
        if(!rows.length){box.append(el('p','blurb',empty));return;}
        const chips=el('div','type-chips');
        for(const item of rows) chips.append(btn('smallpill',item.type,()=>prepSheet(item.type)));
        box.append(chips);
    }
    section('No super-effective attack equipped',reports.filter(x=>!x.report.hits.length),'Your equipped moves cover every single-type target in this game.');
    section('Shared weakness with no resistant teammate',reports.filter(x=>x.report.weak.length>=2 && !x.report.resists.length),'Every shared weakness has a resistant teammate, or affects fewer than two available party members.');
    section('Only one attacking answer',reports.filter(x=>x.report.hits.length===1),'No target depends on a single attacking teammate.');
}
function prepSheet(override){
    const practice=Planner.typesFor(state.game).includes(override),g=practice?{type:override,title:override}:Journey.goal(state);if(!g.type){chooseGoal();return;}
    sheet(g.title+' preparation',practice?checkup:null);const box=$('sheet-body'),report=Journey.coverage(state,g.type),j=Journey.trail(state);
    box.append(el('p','blurb','Against pure '+g.type+' typing. Check a specific opponent for dual types, abilities and damage rolls.'));
    const hitText=report.hits.length?report.hits.map(h=>h.label+' · '+h.moves.map(id=>dex().moves[id].name).join(', ')).join('\n'):'No available member has a super-effective damaging move equipped.';
    title(box,'Attacking coverage');box.append(el('p','report-lines',hitText));
    title(box,'Defensive coverage');box.append(el('p','report-lines',report.resists.length?report.resists.map(x=>x.label+' · '+x.defense+'× incoming '+g.type).join('\n'):'No available member resists '+g.type+' attacks.'));
    if(report.count && !report.resists.length && report.resistantTypes.length)box.append(el('p','blurb','For a defensive switch, look for '+report.resistantTypes.join(', ')+' typing. Check its second type too.'));
    if(report.weak.length)box.append(el('p','blurb','Weak to '+g.type+' · '+report.weak.join(', ')));
    if(!report.hits.length && report.count){
        title(box,'One change to consider');
        if(report.suggestions.length){
            const tip=report.suggestions[0],move=B.moveData(state,tip.move,Journey.training(state,'you',tip.slot).ivs);
            box.append(el('p','report-lines',tip.label+' can learn '+move.name+', a '+move.type+' attack. Move source · '+Journey.learnMethod(state,tip.slot,tip.move)+'.'),btn('link','Edit '+tip.label,()=>profileEditor('you',tip.slot,{back:()=>prepSheet(override),done:()=>prepSheet(override)})));
        } else box.append(el('p','blurb','Look for a party member with a '+report.types.join(', ')+' damaging move.'));
    }
    const bonus={Brock:'Attack','Lt. Surge':'Speed',Koga:'Defense',Blaine:'Sp. Atk and Sp. Def'}[g.title];
    if(Planner.gen(state.game)===3 && bonus)box.append(el('p','blurb','Earning this badge raises your party’s '+bonus+' by 10% in story battles.'));
    if(g.gym)box.append(btn('save',j.badges.includes(g.title)?'Undo badge':'Mark badge earned',()=>{
        j.badges=j.badges.includes(g.title)?j.badges.filter(x=>x!==g.title):[...j.badges,g.title];saveClose();
    }));
    if(!practice)box.append(btn('wide','Change challenge',chooseGoal));
}
function renderPocket(){
    const panel=$('pocket'),j=Journey.trail(state),team=p().team;
    panel.replaceChildren();
    const card=el('section','rotom'),header=el('div','rotom-head');
    header.append(face({icon:479},1),el('strong','','Rotom companion'));card.append(header);
    if(!team.length){
        card.append(el('h1','','Who’s on your team?'),el('p','','Choose your game above, then enter your first Pokémon or paste your team.'));
    } else {
        const lead=partyAdvice[0];
        card.append(el('p','rotom-target',(p().foeChosen || p().seen.length?'Opponent':'Example opponent')+' · '+summary.foe.name+' · Lv. '+summary.foe.level));
        card.append(el('h1','',lead && lead.move?lead.label+' with '+lead.move.name:lead?lead.reason:'No available party members'));
        if(lead && lead.move)card.append(el('p','',hpRange(lead.move)+' ('+lead.move.range+') · '+lead.reason+'.'));
        if(lead)card.append(btn('rotom-action','Compare party  ›',inspectAdvice));
    }
    panel.append(card);
    const actions=el('div','pocket-actions');
    actions.append(btn('wide','Choose opponent',pickOpponent),btn('wide','Opponent profile',()=>profileEditor('foe',p().foe)));
    panel.append(actions);
    const party=el('section','pocket-section'),head=el('div','moves-head');head.append(el('h2','','My party'),el('span','subtle',team.length+' / 6'));party.append(head);
    for(const slot of team){
        const m=Journey.member(state,slot),b=Journey.training(state,'you',slot),row=btn('party-row','',()=>manageMember(slot)),desc=el('span','grow');
        desc.append(el('strong','',b.nickname || m.name),el('small','',(b.nickname?m.name+' · ':'')+m.types.join(' / ')+(j.resting.includes(slot)?' · Resting':'')));
        row.append(face(m,1),desc,el('b','party-level','Lv. '+(state.game==='ch'?50:b.level || 50)),el('span','subtle','›'));party.append(row);
    }
    const buttons=el('div','pocket-actions');if(team.length<6)buttons.append(btn('wide','Add Pokémon',()=>addParty()));buttons.append(btn('wide','Import team',importSheet));party.append(buttons);panel.append(party);
    const g=Journey.goal(state),prep=el('section','pocket-section'),label=el('div','moves-head');
    label.append(el('h2','','Gym prep'),el('span','subtle',Journey.gyms(state.game).length?j.badges.length+' / 8 badges':'Type practice'));prep.append(label);
    if(g.type){
        const report=Journey.coverage(state,g.type);
        prep.append(el('h3','',g.title+(g.gym?' · '+g.type:'')),el('p','blurb',!report.count?'Add an available party member to check this challenge.':!report.hits.length?'Missing attacking coverage. Look for a '+report.types.join(', ')+' move.':!report.resists.length?'You have an attacking answer, but every available teammate takes at least neutral '+g.type+' damage.':report.hits.length+' with super-effective moves · '+report.resists.length+' resist or ignore '+g.type+' attacks.'));
        prep.append(btn('wide','View preparation',prepSheet));
    }else prep.append(btn('wide','Choose challenge',chooseGoal));
    if(team.length)prep.append(btn('wide','Party checkup',checkup));
    panel.append(prep);
}
$('pocket-tab').onclick=()=>showMode(true);$('battle-tab').onclick=()=>showMode(false);
for(const [key,label] of Object.entries(B.games)){const o=el('option','',label);o.value=key;$('game').append(o);}
showMode(pocketMode);
