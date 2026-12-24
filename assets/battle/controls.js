'use strict';
function hpRange(row){return (row.low===row.high?row.low:row.low+'–'+row.high)+' HP';}
function vals(list){return list.map(x=>[String(x),String(x)]);}
function title(box,text){box.append(el('h3','section-name',text));}
function checkbox(label,checked,change){
    const wrap=el('label','option'),input=el('input');input.type='checkbox';input.checked=!!checked;
    input.onchange=()=>change(input.checked);wrap.append(input,document.createTextNode(label));return wrap;
}
function saveClose(){closeSheet(true);rerank();}
function chooseItem(current,select,back){
    const items=[{name:'No held item',value:''},...Planner.items(state.game).map(name=>({name,value:name}))];
    searchList('Held item',items,o=>select(o.value),{back,placeholder:'Search held items'});
}
function trainingLabel(b){
    const list=table=>Object.entries(table || {}).map(([key,value])=>value+' '+key.toUpperCase()).join(' / ');
    return [b.nature && b.nature+' nature',b.evs && list(b.evs),b.ivs && 'IVs '+list(b.ivs)].filter(Boolean).join(' · ');
}
function selection(side){
    const rows=B.visible(state,side,summary), picked=p().turn[side].move;
    return rows.find(r=>r.id===picked) || (side==='foe'?(B.threat(p(),summary) || rows.find(r=>p().seen.includes(r.id))):null) || rows[0];
}
function renderTurn(){
    const health=$('hp-pair');health.replaceChildren();
    for(const side of Planner.sides){
        const v=summary[side], t=p().turn[side], button=btn('hp-control '+side,'',()=>editTurn(side));
        button.setAttribute('aria-label','Set '+v.name+' HP and status');
        const track=el('span','hp-track'), fill=el('span','hp-fill');fill.style.width=(v.hp*100/v.max)+'%';track.append(fill);
        button.append(el('span','',t.tera?'Tera '+t.tera:t.status?t.status.toUpperCase():'HP  ✎'),el('strong','',(t.unit==='%'?'≈ ':'')+v.hp+' / '+v.max),track);health.append(button);
    }
    const result=Planner.order(p(),summary,selection('you'),selection('foe'));
    $('initiative').textContent=(result==='tie'?'Speed tie':result?summary[result].name+' moves first':'Choose moves')+'  ·  Turn order  ›';
    $('rules').textContent=(state.game==='ch'?'Lv. 50 · ':'')+(p().field.doubles?'doubles':'singles')+' ⓘ';
    $('team').textContent=p().team.length?'Team · '+p().team.length+'/6':'Team';
}
function editTurn(side){
    const v=summary[side], t=Planner.clone(p().turn[side]);let mode=t.unit || 'HP';
    sheet(v.name+' this turn');
    const box=$('sheet-body'), label=el('label'), input=el('input','entry');
    input.type='number';input.inputMode='numeric';input.min=1;
    const caption=el('span','block-label','Remaining HP');
    label.append(caption,input);
    const initialize=()=>{input.max=mode==='%'?100:v.max;input.value=mode==='%'?Math.round(v.hp*100/v.max):v.hp;};
    initialize();
    box.append(field('HP entry',[['HP','Exact HP'],['%','Estimated percent']],mode,value=>{mode=value;initialize();}),label);
    if(side==='foe' && mode==='HP' && !t.hp) input.value=v.max;
    box.append(field('Status',[['','Healthy'],['brn','Burn'],['par','Paralysis'],['psn','Poison'],['tox','Toxic poison'],['slp','Sleep'],['frz','Freeze']],t.status || '',x=>t.status=x));
    if(Planner.rules(state.game)==='sv' && Planner.teraOptions(p()[side]).length){
        const list=Planner.teraOptions(p()[side]),pref=B.build(state,side).tera;
        box.append(field('Active Terastallization',[['','Off'],...list.map(x=>[x,x+(x===pref?' · build':'')])],t.tera || '',x=>t.tera=x));
    }
    const forms=B.megaForms(state,side);
    if(forms.length) box.append(field('Mega Evolution',[['','Base form'],...forms.map(id=>[id,dex().species[id].name])],t.mega || '',id=>t.mega=id));
    const boosts=t.boosts || {}, stages=vals(Array.from({length:13},(_,i)=>i-6));
    const split=el('div','split');
    for(const [key,name] of [['atk','Attack'],['def','Defense'],['spa','Sp. Attack'],['spd','Sp. Defense'],['spe','Speed']]){
        split.append(field(name+' stage',stages,String(boosts[key] || 0),x=>boosts[key]=+x));
    }
    box.append(split,btn('save','Apply turn settings',()=>{
        const n=Number(input.value);
        if(!Number.isInteger(n) || n<1 || n>+input.max){input.setCustomValidity('Enter 1 to '+input.max);input.reportValidity();return;}
        t.hp=n;t.unit=mode;t.boosts=boosts;p().turn[side]=t;saveClose();
    }),btn('wide','Reset to full HP and clear conditions',()=>{p().turn[side]={};saveClose();}));
    input.oninput=()=>input.setCustomValidity('');
}
function orderSheet(){
    sheet('Turn order');const box=$('sheet-body');
    for(const side of Planner.sides){
        const rows=B.visible(state,side,summary),v=summary[side];
        box.append(field(v.name+' · Speed '+v.speed,rows.map(r=>[r.id,r.name+(r.priority?' ('+(r.priority>0?'+':'')+r.priority+')':'')]),selection(side).id,x=>{
            p().turn[side].move=x;rerank();orderSheet();
        }));
    }
    const who=Planner.order(p(),summary,selection('you'),selection('foe'));
    box.append(el('p','blurb',(who==='tie'?'These moves tie on priority and Speed.':summary[who].name+' acts first for this pair of moves.')+(p().field.trickRoom?' Trick Room is active.':'')),
        el('p','subtle','Assumes both can act. Priority is compared before Speed.'));
}
function allSpecies(side){
    return Object.entries(dex().species).filter(([,m])=>side!=='you' || !m.opponentOnly).map(([id,m])=>({id,name:m.name,icon:m.icon,detail:m.types.join(' / ')})).sort((a,b)=>a.name.localeCompare(b.name));
}
function teamSheet(){
    sheet('Your team');const box=$('sheet-body'),team=p().team;
    box.append(el('p','blurb',B.games[state.game]+' · '+team.length+' of 6 slots'));
    for(const id of team){
        const m=Journey.member(state,id), row=el('div','roster'), label=el('div','grow');
        label.append(el('strong','',Journey.name(state,id)),el('small','',id===p().you?'Active':m.types.join(' / ')));
        const use=btn('link','Use',()=>{B.sendIn(state,id);saveClose();});use.disabled=id===p().you;
        const remove=btn('link danger','Remove',()=>{p().team=p().team.filter(x=>x!==id);Journey.trail(state).resting=Journey.trail(state).resting.filter(x=>x!==id);rerank();teamSheet();});
        remove.setAttribute('aria-label','Remove '+m.name);row.append(face(m,1),label,btn('link','Edit',()=>profileEditor('you',id,{back:teamSheet,done:teamSheet})),use,remove);box.append(row);
    }
    if(team.length<6) box.append(btn('wide','Add a Pokémon',()=>addParty(teamSheet)));
    box.append(btn('wide','Paste Showdown team',importSheet));
    if(team.some(id=>id!==p().you && !(p().field.doubles && id===p().field.youPartner))){
        title(box,'Switch-in comparison');
        const seen=p().seen.length;
        box.append(el('p','blurb',seen?'Against the opponent’s observed moves.':'Against the opponent’s example or edited build.'));
        box.append(el('p','subtle','HP left after entry hazards and the highest damage roll from one incoming move. Bench Pokémon enter at full HP.'));
        for(const r of B.switches(state)){
            const row=btn('choice','',()=>{B.sendIn(state,r.id);saveClose();});
            const label=el('span','',r.name+' · '+(r.left>0?r.left+' / '+r.max+' HP left':'Can faint'));
            label.append(el('small','',[r.hazard+' HP on entry',r.move || 'No estimated damaging hit',r.uncertain?'Situational move present':''].filter(Boolean).join(' · ')));
            row.append(label);box.append(row);
        }
    }
}
function importSheet(){
    sheet('Paste Showdown team',pocketMode?null:teamSheet);const box=$('sheet-body'),area=el('textarea','paste'),err=el('p','error');
    area.setAttribute('aria-label','Showdown team text');area.placeholder='Charizard\nAbility: Blaze\n- Flamethrower\n- Dragon Claw';
    err.setAttribute('role','alert');
    box.append(el('p','blurb','Paste up to six sets for '+B.games[state.game]+'. Review the team before replacing your roster.'),area,err,btn('save','Review team',()=>{
        let parsed;try{parsed=Planner.readTeam(area.value,state.game);}catch(e){err.textContent=e.message;return;}
        sheet('Review team',importSheet);const body=$('sheet-body');
        for(const slot of parsed){
            const m=dex().species[Planner.speciesId(slot.id)];
            const name=slot.build.nickname?slot.build.nickname+' ('+m.name+')':m.name;
            body.append(el('h3','section-name',name+' · Lv. '+(slot.build.level || 50)),el('p','blurb',[slot.build.ability,slot.build.item,trainingLabel(slot.build)].filter(Boolean).join(' · ')),el('p','subtle',slot.build.moves.map(id=>dex().moves[id].name).join(' / ')));
        }
        body.append(btn('save','Use this team',()=>{
            p().team=parsed.map(x=>x.id);
            for(const slot of parsed) state.builds[[state.game,'you',slot.id].join('/')]=slot.build;
            B.setSpecies(state,'you',parsed[0].id);p().turn.you={};Journey.trail(state).resting=[];closeSheet(true);rerank();if(!pocketMode)teamSheet();
        }));
    }));
}
function notebook(){
    sheet('Battle notebook');const box=$('sheet-body'),g=p(),active=Planner.note(g),mon=B.species(state,'foe');
    title(box,mon.name);box.append(el('p','blurb',active.seen.length?active.seen.map(id=>dex().moves[id].name).join(' / '):'No moves revealed yet.'),
        btn('wide','Record a move',record),
        field('Observed ability',[['','Unknown'],...vals(mon.abilities)],active.ability || '',ability=>{
            Planner.checkpoint(g);g.notes[g.foe]=Object.assign(Planner.note(g),{ability});rerank();notebook();
        }),
        btn('wide','Observed item · '+(active.item || 'Unknown'),()=>chooseItem(active.item,item=>{
            Planner.checkpoint(g);g.notes[g.foe]=Object.assign(Planner.note(g),{item:item || '(none)'});rerank();notebook();
        },notebook)));
    if(active.item) box.append(btn('link','Clear item observation',()=>{Planner.checkpoint(g);active.item='';g.notes[g.foe]=active;rerank();notebook();}));
    const others=Object.keys(g.notes).filter(id=>id!==g.foe && dex().species[id] && (g.notes[id].seen.length || g.notes[id].item || g.notes[id].ability));
    if(others.length)title(box,'Earlier opponents');
    for(const id of others){
        const m=dex().species[id],note=g.notes[id],row=btn('choice','',()=>{B.setSpecies(state,'foe',id);saveClose();});
        const label=el('span','',m.name);label.append(el('small','',[...note.seen.map(k=>dex().moves[k].name),note.ability,note.item].filter(Boolean).join(' · ')));
        row.append(face(m,1),label);box.append(row);
    }
    const undo=btn('wide','Undo last observation or reset',()=>{Planner.undo(g);rerank();notebook();});undo.disabled=!g.undo.length;
    box.append(undo,btn('wide','New battle',()=>{sheet('Start a new battle?',notebook);
        $('sheet-body').append(el('p','blurb','Clear observations, HP and field conditions for this game. Your roster and saved builds stay available.'),
            btn('save','Start new battle',()=>{Planner.newBattle(g);saveClose();}));
    }));
}
function fieldSheet(){
    sheet('Battlefield');const box=$('sheet-body'),f=p().field;
    const update=()=>{const top=box.scrollTop;rerank();fieldSheet();box.scrollTop=top;};
    const kanto=Planner.gen(state.game)===3;
    box.append(field('Format',[['singles','Singles'],['doubles','Doubles']],f.doubles?'doubles':'singles',v=>{f.doubles=v==='doubles';update();}),
        field('Weather',[['','From entry abilities'],...vals(['Clear','Sun','Rain','Sand',[3,8].includes(Planner.gen(state.game))?'Hail':'Snow'])],f.weather || '',v=>{f.weather=v;update();}));
    if(kanto)box.append(checkbox('Link battle (disable badge boosts)',f.linkBattle,v=>{f.linkBattle=v;update();}));
    if(!kanto)box.append(
        field('Terrain',[['','From entry abilities'],...vals(['Clear','Electric','Grassy','Psychic','Misty'])],f.terrain || '',v=>{f.terrain=v;update();}),
        checkbox('Trick Room',f.trickRoom,v=>{f.trickRoom=v;update();}));
    for(const side of Planner.sides){
        const flags=f[side] || (f[side]={});title(box,side==='you'?'Your side':'Opponent’s side');
        if(f.doubles){
            const id=f[side+'Partner'],ally=id && dex().species[Planner.speciesId(id)];
            box.append(btn('wide','Partner · '+(ally?ally.name:'Choose Pokémon'),()=>searchList('Choose partner',allSpecies(side).filter(m=>m.id!==p()[side]),m=>{
                f[side+'Partner']=m.id;f[side+'Ability']=dex().species[m.id].abilities[0];delete f[side+'BenchTurn'];update();
            },{back:fieldSheet,placeholder:'Search Pokémon or form'})));
            if(ally){
                box.append(field('Partner ability',vals(ally.abilities),f[side+'Ability'] || ally.abilities[0],v=>{f[side+'Ability']=v;update();}),
                    btn('wide',side==='foe'?'Target '+ally.name:'Attack with '+ally.name,()=>{
                        B.focusPartner(state,side);saveClose();
                    }));
            }
        }
        for(const [id,label] of [['isTailwind','Tailwind'],['isReflect','Reflect'],['isLightScreen','Light Screen'],['isProtected','Active Protect']]){
            if(kanto && id==='isTailwind')continue;
            box.append(checkbox(label,flags[id],v=>{flags[id]=v;update();}));
        }
        if(side==='you' && !kanto) box.append(checkbox('Stealth Rock on entry',flags.isSR,v=>{flags.isSR=v;update();}));
        if(side==='you')box.append(
            field('Spikes on entry',vals([0,1,2,3]),String(flags.spikes || 0),v=>{flags.spikes=+v;update();}));
    }
    box.append(btn('save','Done',()=>saveClose()));
}
$('initiative').onclick=orderSheet;$('team').onclick=teamSheet;$('conditions').onclick=fieldSheet;$('notebook').onclick=notebook;
window.refreshBattle();
