'use strict';
// Android 9 can ship WebView versions predating Element.replaceChildren.
if (!Element.prototype.replaceChildren) {
    Element.prototype.replaceChildren=function(...children) {
        this.textContent=''; this.append(...children);
    };
}
const $ = id => document.getElementById(id);
const B = Battle;
let state, summary, tab='you', limit=20, layer=null, returnTo=null, lastFocus=null;
const mon = side => B.species(state,side);
const p = () => B.pair(state);
const dex = () => B.dex(state);
function el(tag,cls,text) {
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(text!==undefined) node.textContent=text;
    return node;
}
function btn(cls,text,action) {
    const b=el('button',cls,text); b.type='button'; b.onclick=action; return b;
}
function face(species,scale) {
    const v=el('span','face'),i=species.icon, unit=40*scale, height=30*scale;
    v.setAttribute('aria-hidden','true');
    v.style.width=unit+'px'; v.style.height=height+'px';
    v.style.backgroundImage='url(pokemonicons-sheet.png)';
    v.style.backgroundSize=(480*scale)+'px auto';
    v.style.backgroundPosition=-(i%12)*unit+'px '+(-Math.floor(i/12)*height)+'px';
    return v;
}
function fighter(side) {
    const mine=side==='you', m=mon(side);
    const v=btn('fighter '+(mine?'mine':'foe'),'',()=>pickSpecies(side));
    v.setAttribute('aria-label','Change '+(mine?'your Pokémon':'opponent')+', '+m.name);
    v.append(el('span','eyebrow',mine?'Your Pokémon':'Opponent'),el('span','arrow','▾'),face(m,1.8),
        el('span','fighter-name',m.name),el('div','types',m.types.join(' / ')));
    return v;
}
function rerank(save=true) {
    summary=B.battle(state);
    if(save) PokeType.save(JSON.stringify({state,summary}));
    render();
}
function switchTab(side) {tab=side;limit=20;render();}
function highlights(side) {
    const mine=side==='you',r=B.visible(state,side,summary)[0];
    const seen=!mine && r && p().seen.includes(r.id);
    const b=btn('hero'+(mine?'':' enemy'),'',()=>{switchTab(side);$('ranked').scrollIntoView({block:'nearest'});});
    b.append(el('span','eyebrow',mine?'Strongest hit':seen?'Confirmed threat':'Possible threat'),
        el('strong','hero-name',r && r.damaging?r.name:'No direct hit'),
        el('span','hero-range',r && r.damaging?r.range:'—'));
    if(r && r.damaging && r.note) b.append(el('span','hero-note',r.note));
    return b;
}
function toggleSeen(id) {
    if(!B.mark(state,id)) {alertLimit();return;}
    rerank();
}
function alertLimit() {
    sheet('Four moves confirmed',()=>closeSheet(true));
    $('sheet-body').append(el('p','blurb','Unmark a confirmed move before recording a different one.'));
}
function render(){
    $('game').value=state.game;
    $('match').replaceChildren(fighter('you'),fighter('foe'));
    $('highlights').replaceChildren(highlights('you'),highlights('foe'));
    for(const [id,side] of [['mine','you'],['theirs','foe']]) {
        $(id).classList.toggle('active',side===tab);$(id).setAttribute('aria-pressed',String(side===tab));
    }
    const tools=$('scout-tools'); tools.replaceChildren();
    if(tab==='foe') {
        const bar=el('div','tools'),mode=el('label','toggle'),check=el('input');
        check.type='checkbox';check.checked=p().scout;
        check.onchange=()=>{p().scout=check.checked;limit=20;rerank();};
        mode.append(check,document.createTextNode('Scout all moves'));
        bar.append(mode,btn('',p().seen.length+'/4 seen · Record',record)); tools.append(bar);
    }
    const rows=B.visible(state,tab,summary);
    const list=$('ranked');list.className=tab==='foe'?'enemy':'';list.replaceChildren();
    for(const row of rows.slice(0,limit)) {
        const card=el('div','move'), line=el('div','row-top');
        line.append(el('span','move-name',row.name),el('span','percent',row.range));
        card.append(line,el('div','meta',[row.type,row.cat,row.note].filter(Boolean).join(' · ')));
        if(tab==='foe') {
            const known=p().seen.includes(row.id);
            const button=btn('confirm',known?'✓ Confirmed · undo':'+ Mark seen',()=>toggleSeen(row.id));
            button.setAttribute('aria-label',(known?'Unmark ':'Mark seen ')+row.name);
            card.append(button);
        }
        list.append(card);
    }
    $('more').hidden=rows.length<=limit;
}
function sheet(title,back) {
    if(!layer) lastFocus=document.activeElement;
    layer=title;returnTo=back || null;
    $('overlay').hidden=false;$('sheet-title').textContent=title;$('sheet-body').replaceChildren();
    $('sheet-body').scrollTop=0;document.body.style.overflow='hidden';
    $('desk').setAttribute('inert','');$('desk').setAttribute('aria-hidden','true');$('close').focus({preventScroll:true});
}
function closeSheet(all=false) {
    if(!layer) return false;
    if(returnTo && !all) {const f=returnTo;returnTo=null;f();return true;}
    layer=null;returnTo=null;$('overlay').hidden=true;document.body.style.overflow='';
    $('desk').removeAttribute('inert');$('desk').removeAttribute('aria-hidden');
    if(lastFocus && lastFocus.isConnected) lastFocus.focus({preventScroll:true});
    return true;
}
window.closeBattleSheet=()=>closeSheet();
function fold(text) {return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');}
function searchList(title,items,onPick,opts={}) {
    sheet(title,opts.back);
    const box=$('sheet-body'), query=el('input','search');
    query.type='search';query.placeholder=opts.placeholder || 'Search moves';query.setAttribute('aria-label',query.placeholder);
    const list=el('div'); box.append(query,list); let count=60;
    const paint=()=>{
        list.replaceChildren();
        const q=fold(query.value);
        const matches=items.filter(o=>fold(o.name).includes(q));
        for(const o of matches.slice(0,count)){
            const v=btn('choice','',()=>onPick(o));
            if(o.disabled) v.disabled=true;
            if(o.icon) v.append(face(o,1));
            const t=el('span','',o.name);
            if(o.detail) t.append(el('small','',o.detail));
            v.append(t);list.append(v);
        }
        if(!matches.length)list.append(el('p','blurb','No matches in this game.'));
        if(matches.length>count)list.append(btn('wide','Show more',()=>{count+=60;paint();}));
    };
    query.oninput=()=>{count=60; paint();};paint();
}
function pickSpecies(side) {
    const items=Object.entries(dex().species).map(([id,m])=>({id,name:m.name,icon:m.icon,detail:m.types.join(' / ')}))
        .sort((a,b)=>a.name.localeCompare(b.name));
    searchList(side==='you'?'Your Pokémon':'Opponent Pokémon',items,o=>{
        B.setSpecies(state,side,o.id);limit=20;closeSheet(true);rerank();
    },{placeholder:'Search Pokémon or form'});
}
function field(label,values,selected,onChange) {
    const group=el('label'),caption=el('span','block-label',label),s=el('select','form-select');
    for(const [value,label] of values){const o=el('option','',label);o.value=value;s.append(o);}
    s.value=selected;s.onchange=()=>onChange(s.value);group.append(caption,s);return group;
}
function editBuild(side) {
    const b=B.build(state,side);
    let draft={ability:b.ability,profile:b.profile,moves:b.moves.slice()};
    const m=mon(side);
    const draw=()=>{
        sheet(m.name+' build');
        const box=$('sheet-body');box.append(el('p','blurb',side==='you'?'Choose the moves you have equipped.':'Choose an example set. Record observed moves to confirm them.'));
        draft.moves.forEach((id,i)=>{
            const move=dex().moves[id],row=btn('slot-row','',()=>{
                const items=m.moves.map(k=>{
                    const move=dex().moves[k];
                    return {id:k,name:move.name,detail:move.type+' · '+move.cat,disabled:draft.moves.includes(k)&&k!==id};
                }).sort((a,b)=>a.name.localeCompare(b.name));
                searchList('Replace '+move.name,items,o=>{draft.moves[i]=o.id;draw();},{back:draw});
            });
            row.append(el('em','',String(i+1)),el('strong','',move.name),el('small','',move.type+'  ›'));box.append(row);
        });
        box.append(field('Ability',m.abilities.map(a=>[a,a]),draft.ability,v=>{draft.ability=v;}),
            field('Training',Object.entries(B.profiles).map(([k,v])=>[k,v[0]]),draft.profile,v=>{draft.profile=v;}),
            btn('save','Save build',()=>{B.saveBuild(state,side,draft);closeSheet(true);rerank();}),
            btn('wide','Use starter build',()=>{draft=B.starter(state,side);draw();}));
    };draw();
}
function record() {
    const items=mon('foe').moves.map(id=>({id,name:dex().moves[id].name,
        detail:p().seen.includes(id)?'✓ Confirmed · tap to undo':dex().moves[id].type,disabled:p().seen.length>=4&&!p().seen.includes(id)}));
    items.sort((a,b)=>Number(p().seen.includes(b.id))-Number(p().seen.includes(a.id)) || a.name.localeCompare(b.name));
    searchList('Record opponent move',items,o=>{B.mark(state,o.id);closeSheet(true);rerank();});
}
function rules(){
    sheet('Battle assumptions');
    const b=$('sheet-body');for(const t of [
        'Ranges show the percentage of the defender’s maximum HP lost on a hit. Moves are ranked by the midpoint of that range. Accuracy, charge turns, recoil and recharge appear beside moves.',
        'Level 50 singles, full HP and simultaneous entry. The default uses neutral natures and no training. Both builds can change ability and training. Only form-required items are equipped. Starting weather and terrain come from entry abilities.',
        'Physical and special attacker profiles maximize the relevant attack and Speed. Wall profiles maximize HP and the selected defense. Tera, manual field changes, status and in-battle stat boosts are outside this estimate.',
        'Possible threats come from the example build. Scout all moves expands to the opponent’s game-specific move pool. Once you confirm four moves, only those four appear.',
        'Data and calculation run on this device. Game data comes from Pokémon Showdown and @pkmn. Damage uses @smogon/calc. Pokémon artwork belongs to its respective owners.'
    ]) b.append(el('p','blurb',t));
}
$('types').onclick=()=>PokeType.types();$('pin').onclick=()=>PokeType.pin();
$('mine').onclick=()=>switchTab('you');$('theirs').onclick=()=>switchTab('foe');
$('edit').onclick=()=>editBuild(tab);$('rules').onclick=rules;
$('more').onclick=()=>{limit+=30;render();};
$('close').onclick=()=>closeSheet();$('overlay').onclick=e=>{if(e.target===$('overlay'))closeSheet();};
$('game').onchange=e=>{state.game=e.target.value;limit=20;rerank();};
document.addEventListener('keydown',e=>{if(e.key==='Escape' && closeSheet())e.preventDefault();});
window.refreshBattle=()=>{
    const saved=JSON.parse(PokeType.load());
    if(!state || JSON.stringify(saved.state)!==JSON.stringify(state)) {
        state=saved.state;rerank(false);
        if(JSON.stringify(summary)!==JSON.stringify(saved.summary)) PokeType.save(JSON.stringify({state,summary}));
    }
};
window.refreshBattle();
