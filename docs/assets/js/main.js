import "./algorithms/sorting.js";
import "./algorithms/searching.js";
import "./algorithms/analysis.js";
import "./algorithms/arrays-and-lists.js";
import "./algorithms/stacks-and-queues.js";
import "./algorithms/recursion.js";
import "./algorithms/hashing.js";
import "./algorithms/trees.js";
import "./algorithms/heaps.js";
import "./algorithms/graphs.js";
import { $, $$, num, esc, token, icon, sequence } from "./core/utils.js";
import { demos, recorder } from "./core/registry.js";
import { renderers } from "./visuals/renderers.js";
import { diagrams } from "./data/diagrams.js";
import { costMarkup } from "./data/cost-markup.js";
import { atlasData, labTopics } from "./data/topics.js";
import { presets, graphInput } from "./algorithms/graphs.js";
import { initAnalysisChapter } from "./analysis/chapter.js";

const topicNames = Object.fromEntries($$('.chapter').map(ch=>[Number(ch.dataset.chapter),$('h1',ch).textContent]));
const simulator=$('#simulator'), selectGroup=$('#lab-group'), selectDemo=$('#lab-algorithm'), parameters=$('#parameters');
const progress=$('#progress'), play=$('#play'), next=$('#next'), prev=$('#prev'), speed=$('#speed');
const input=$('#values'), keyInput=$('#key'), sourceInput=$('#source'), targetInput=$('#target');
const demoMap = new Map(demos.map(d=>[d.id,d]));
let current=null, frames=[], cursor=0, timer=null, routeName='', presetIndex=0;
selectGroup.replaceChildren(new Option("All chapters",''),...labTopics.map((title,i)=>new Option(title,i+1)));

function displayStep() {
    const frame=frames[cursor];
    if(!frame)return;
    const renderer=renderers[frame.kind];
    $('#graphic').innerHTML=renderer(frame);
    $('#caption').textContent=current.hideExplanation?'':frame.caption;
    $('#caption').hidden=!!current.hideExplanation;
    $('#caption').lang=frame.captionLang||'en';
    $('#caption').dir=frame.captionLang==='fa'?'rtl':'ltr';
    $('#legend-rejected').hidden=!frame.reject?.length;
    const detail=$('#detail');detail.hidden=current.hideExplanation||!frame.detail;detail.textContent=current.hideExplanation?'':frame.detail||'';
    const stats=$('#stats');
    stats.hidden=!frame.stats;
    stats.innerHTML=Object.entries(frame.stats||{}).map(([label,value])=>'<span class="stat">'+esc(label)+' '+token(num(value))+'</span>').join('');
    $('#step-number').textContent="Step "+num(cursor+1)+" of "+num(frames.length);
    progress.max=frames.length-1;progress.value=cursor;
    progress.setAttribute('aria-valuetext',"Step "+num(cursor+1)+" of "+num(frames.length));
    const last=cursor===frames.length-1;
    prev.disabled=cursor===0;next.disabled=last;play.disabled=frames.length<2;
    if(last&&timer)pause();
}
function setPlayback(active) {
    $('use',play).setAttribute('href',active?'#i-pause':'#i-play');
    $('.play-label',play).textContent=active?'Pause':'Play';
}
function pause(){
    if(timer){clearInterval(timer);timer=null;}
    setPlayback(false);
}
function move(value){
    cursor=Math.max(0,Math.min(frames.length-1,value));displayStep();
}
function start(){
    if(timer){pause();return;}
    if(frames.length<2)return;
    if(cursor===frames.length-1)move(0);
    setPlayback(true);
    timer=setInterval(()=>move(cursor+1),Number(speed.value));
}
const latinDigits=s=>s.replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=0x6f0?0x6f0:0x660))).replace(/−/g,'-');
function readValues(){
    const text=latinDigits(input.value.trim()).replaceAll('،',',');
    input.value=text;
    if(text.length>500)throw Error("Shorten the input.");
    if(current.type==='text'){
        if(!text||text.length>90)throw Error("Enter an expression of 1 to 90 characters.");
        return {text};
    }
    if(['graph','directed','weighted','weightedDirected'].includes(current.type)){
        const graph=graphInput(text,current.type);
        const source=sourceInput.value.trim().toUpperCase()||graph.vertices[0];
        const target=targetInput.value.trim().toUpperCase()||graph.vertices.at(-1);
        const needsSource=current.id!=='kahn'&&current.id!=='kruskal'&&current.id!=='unionfind';
        if(needsSource&&!graph.vertices.includes(source))throw Error("The source must be a vertex in the graph.");
        if(current.target&&!graph.vertices.includes(target))throw Error("The target must be a vertex in the graph.");
        return {graph,source:needsSource?source:graph.vertices[0],target};
    }
    const parts=text.split(/[\s,،;]+/).filter(Boolean);
    if(!parts.length||parts.length>14||parts.some(s=>!/^[-+]?\d+$/.test(s)||Math.abs(Number(s))>999)){
        throw Error("Enter 1 to 14 integers from -999 to 999.");
    }
    const keyText=latinDigits(keyInput.value.trim()), key=Number(keyText);
    keyInput.value=keyText;
    if(current.type==='search'&&(!/^[-+]?\d+$/.test(keyText)||Math.abs(key)>999))throw Error("Enter an integer key from -999 to 999.");
    return {values:parts.map(Number),key};
}
function loadFrames(){
    pause();
    const error=$('#input-error');
    error.hidden=true;
    try{
        const r=recorder();
        current.run(readValues(),r.step);
        if(!r.frames.length)throw Error("This input produced no valid steps.");
        frames=r.frames;cursor=0;displayStep();
    } catch(e){
        error.hidden=false;error.textContent=e.message;
        return false;
    }
    return true;
}
function setDemo(d) {
    current=d;presetIndex=0;frames=[];cursor=0;
    const graph=['graph','directed','weighted','weightedDirected'].includes(d.type);
    const text=d.type==='text', key=d.type==='search';
    const sample=d.sample || (graph?presets[d.type]:'8, 3, 10, 4, 7, 2, 6');
    input.value=sample;
    const vertices=graph?graphInput(sample,d.type).vertices:[];
    sourceInput.value=vertices[0]||'A';targetInput.value=vertices.at(-1)||'F';
    keyInput.value=d.key??7;
    $('#key-wrap').hidden=!key;
    $('#key-wrap label').textContent=d.keyLabel||"Key / Target";
    $('#source-wrap').hidden=!graph||['kahn','kruskal','unionfind'].includes(d.id);
    $('#target-wrap').hidden=!d.target;
    $('#values-label').textContent=graph?"Edges and vertices":text?"Expression":"Input values";
    if(graph){
        const edge = d.type.toLowerCase().includes('directed') ? '>' : '-';
        const weight = d.type.startsWith('weighted') ? ':4' : '';
        $('#input-help').textContent = 'Example: A'+edge+'B'+weight+'. Enter D for an isolated vertex.';
    } else {
        $('#input-help').textContent = text
            ? d.id==='rpn'?'Postfix example: 2 3 +':'Use the symbols shown in the example.'
            : 'Separate integers with commas or spaces.';
    }
    $('#input-help').hidden=!!d.hideExplanation;
    const note=$('#demo-note');note.hidden=d.hideExplanation||!d.note;note.textContent=d.note||'';
    note.lang=d.noteLang||'en';note.dir=d.noteLang==='fa'?'rtl':'ltr';
    $('#complexity').innerHTML=costMarkup[d.cost]||'';
    $('#new-data').hidden=text;
    loadFrames();
}
function configure(filter,selected,hideGroup){
    const choices=demos.filter(d=>!filter||d.chapter===Number(filter));
    const d=choices.find(d=>d.id===selected)||choices[0];
    selectDemo.replaceChildren(...choices.map(x=>new Option(x.title,x.id)));
    selectDemo.value=d.id;
    selectGroup.value=filter||'';
    $('#lab-group-wrap').hidden=hideGroup;
    setDemo(d);
}
parameters.addEventListener('submit',e=>{e.preventDefault();loadFrames();});
$('#new-data').addEventListener('click',()=>{
    presetIndex++;
    if(current.type==='graph'||current.type==='directed'||current.type.startsWith('weighted')){
        const options=current.type==='weighted'?[presets.weighted,'A-B:2, A-C:6, B-C:1, B-D:3, C-D:3, D-E:7, F']:
            current.type==='weightedDirected'?[presets.weightedDirected,'A>B:2, A>C:6, B>C:1, B>D:3, C>D:3, D>E:7, F']:
            current.type==='directed'?[presets.directed,presets.cycle,'A>B, B>D, C>D, F']:
            [presets.graph,presets.triangle,presets.disconnected];
        input.value=options[presetIndex%options.length];
        const g=graphInput(input.value,current.type);
        sourceInput.value=g.vertices[0];targetInput.value=g.vertices.at(-1);
    } else {
        const length=8;
        const max=current.id==='counting'?30:current.id==='radix'?999:30;
        const a=sequence(length).map(()=>Math.floor(Math.random()*max)+1);
        input.value=a.join(', ');
        if(current.chapter===2&&['binary','linear','lower','upper'].includes(current.id))keyInput.value=a[3];
    }
    loadFrames();
});
next.addEventListener('click',()=>{pause();move(cursor+1);});
prev.addEventListener('click',()=>{pause();move(cursor-1);});
$('#restart').addEventListener('click',()=>{pause();move(0);});
play.addEventListener('click',start);
progress.addEventListener('input',()=>{pause();move(Number(progress.value));});
speed.addEventListener('change',()=>{if(timer){pause();start();}});
selectGroup.addEventListener('change',()=>configure(selectGroup.value,selectDemo.value,false));
selectDemo.addEventListener('change',()=>setDemo(demoMap.get(selectDemo.value)));

for(const chapter of $$('.chapter')){
    if ($('.atlas-select',chapter)) {
        const variants=atlasData[chapter.dataset.chapter];
        const select=$('.atlas-select',chapter),target=$('.atlas-graphic',chapter),caption=$('.atlas-caption',chapter);
        select.replaceChildren(...variants.map(([id,title])=>new Option(title,id)));
        select.hidden=variants.length<2;
        const name=$('.atlas-name',chapter);
        name.hidden=!select.hidden;
        name.textContent=variants[0][1];
        function update(){
            const [id,,text]=variants.find(([id])=>id===select.value)||variants[0];
            const data=diagrams[id];target.innerHTML=renderers[data.kind](data);caption.textContent=text;
        }
        select.addEventListener('change',update);
        update();
    }
    for(const links of $$('.lesson-actions',chapter)){
        links.replaceChildren(...links.dataset.algorithms.split(' ').map(id=>{
            const item=demoMap.get(id);
            if(!item)throw Error('Unknown algorithm: '+id);
            const a=document.createElement('a');
            a.lang='en';a.dir='ltr';a.href='#lab/'+id;
            a.innerHTML=icon('play')+esc(item.title);
            return a;
        }));
    }
}
const menu=$('#menu'), side=$('#sidebar');
function setMenu(open){side.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));}
menu.addEventListener('click',()=>setMenu(!side.classList.contains('open')));
side.addEventListener('click',event=>{if(event.target.closest('a'))setMenu(false);});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){setMenu(false);if(timer)pause();}});
document.addEventListener('click',event=>{if(side.classList.contains('open')&&!side.contains(event.target)&&!menu.contains(event.target))setMenu(false);});
function showRoute(){
    const [page,preferred]=location.hash.slice(1).split('/');
    if(page==='main'&&routeName){ $('#main').focus(); return; }
    const active=page==='lab'?'lab':/^chapter_\d+$/.test(page)&&document.getElementById(page)?page:'home';
    const ch=active.startsWith('chapter_')?Number(active.split('_')[1]):null;
    const changed=active!==routeName;
    if(changed||preferred){
        routeName=active;pause();
        for(const view of $$('.view'))view.hidden=view.id!==active;
        for(const a of $$('[data-route]')){
            if(a.dataset.route===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
        }
        $('#breadcrumb').textContent=ch?topicNames[ch]:active==='lab'?"آزمایشگاه الگوریتم‌ها":"نمای کلی";
        if (ch === 1) {
            simulator.hidden = true;
        } else {
            const slot = ch ? $('.lab-slot',document.getElementById(active)) : active==='home'?$('#home-slot'):$('#lab-slot');
            slot.append(simulator);simulator.hidden=false;
            configure(ch||'',preferred||(active==='home'?'insertion':active==='lab'?'bfs':''),active!=='lab');
        }
        if(active==='home'){
            selectDemo.replaceChildren(...['insertion','merge','binary','bfs','dijkstra','prim','kruskal'].map(id=>new Option(demoMap.get(id).title,id)));
            selectDemo.value='insertion';
        }
        window.scrollTo({top:0,behavior:'instant'});
    }
    if(page==='chapters')requestAnimationFrame(()=>$('#chapters').scrollIntoView());
}
window.addEventListener('hashchange',showRoute);
initAnalysisChapter();
showRoute();
