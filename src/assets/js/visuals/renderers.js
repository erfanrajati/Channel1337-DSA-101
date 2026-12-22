import { esc, dataText, sequence, num, set } from "../core/utils.js";
import { linkedInsertionDiagram } from './linked-insertion.js';

let diagramId = 0;
function diagram(width, height, content, title) {
    const arrow = "viz-arrow-" + ++diagramId;
    return `<svg viewBox="0 0 ${width} ${height}" lang="en" direction="ltr" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg"><defs>
    <marker id="${arrow}" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse"><path d="M0 0L7 3.5L0 7Z" fill="#62738b"/></marker>
    </defs>${content.replaceAll("url(#arrow)", "url(#"+arrow+")")}</svg>`;
}
const txt = (x,y,text,cls='') => `<text class="${cls}" x="${x}" y="${y}" dominant-baseline="middle" text-anchor="middle">${esc(text)}</text>`;
const pill = (x,y,w,h,cls='') => `<rect class="tile ${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/>`;
const line = (x1,y1,x2,y2,cls='',end=false,start=false) => `<line class="edge ${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${end?'marker-end="url(#arrow)"':''} ${start?'marker-start="url(#arrow)"':''}/>`;
function stateClass(i, frame) {
    return frame.active?.includes(i) ? 'active' : frame.done?.includes(i) ? 'done' : frame.muted?.includes(i) ? 'muted' : '';
}

function arrayDiagram(frame) {
    const a = frame.values || [];
    const width = 720;
    const space = Math.min(93, 615 / Math.max(1,a.length));
    const x0 = (width - space * a.length) / 2;
    const finite = a.filter(v => typeof v === 'number');
    const min = Math.min(0,...finite), max = Math.max(1,...finite);
    let shapes = '';
    if (!a.length) shapes = txt(360,80,'∅','value');
    if (frame.bars) {
        const base = 142 + 90 * min / (max-min);
        shapes += line(45,base,675,base,'axis');
        a.forEach((v,i) => {
            const cx = x0+space*(i+.5);
            const end = base - 90 * v / (max-min);
            const h = Math.max(3,Math.abs(end-base));
            shapes += `<rect class="bar ${stateClass(i,frame)}" rx="3" x="${cx-space*.34}" y="${Math.min(base,end)}" width="${space*.68}" height="${h}"/>`;
            shapes += txt(cx, v < 0 ? Math.max(base+12,end+10) : end-11,num(v),'value');
            shapes += txt(cx,171,num(i),'index');
        });
    } else {
        a.forEach((v,i) => {
            const cx = x0+space*(i+.5);
            shapes += pill(cx-space*.45,52,space*.9,54,stateClass(i,frame));
            shapes += txt(cx,79,dataText(v),'value');
            shapes += txt(cx,126,num(i),'index');
        });
    }
    return diagram(width,frame.bars?190:155,shapes,frame.bars?"Array values as bars":"Array cells and indices");
}
function listDiagram(frame) {
    const a = frame.values || [], n = a.length;
    const gap = Math.min(96, 610 / Math.max(n,1)), x0=(720-gap*n)/2;
    const X = i => x0+gap*(i+.5);
    let shapes = '';
    const links = frame.links || a.map((_,i) => i+1<n?i+1:null);
    a.forEach((v,i) => {
        if (links[i] === i+1) shapes += line(X(i)+gap*.26+3,75,X(i+1)-gap*.26-4,75,'',true,frame.double);
        else if (links[i] !== null && links[i] !== undefined) {
            const x1=X(i), x2=X(links[i]), above=links[i]<i;
            const y=above?53:97, arc=above?13:134;
            shapes += `<path class="edge" d="M ${x1} ${y} Q ${(x1+x2)/2} ${arc} ${x2} ${y}" marker-end="url(#arrow)" />`;
        }
        shapes += pill(X(i)-gap*.26,54,gap*.52,42,stateClass(i,frame))+txt(X(i),75,v,'value');
        shapes += txt(X(i),119,frame.labels?.[i] || i,'index');
    });
    if (!n) shapes=txt(360,75,'∅','value');
    return diagram(720,145,shapes,"Linked list nodes and pointer directions");
}
function matrixDiagram({values: rows = [], active = []}) {
    const n = Math.max(1,rows.length), m = Math.max(1,rows[0]?.length || 0);
    const cell = Math.min(62,505/m), x0=(720-cell*m)/2, y0=31;
    const shapes = sequence(m).map(j=>txt(x0+cell*(j+.5),16,j,'index')).join('') +
        rows.map((row,i) => txt(x0-17,y0+cell*(i+.5),i,'index')+
            row.map((v,j) => pill(x0+j*cell+3,y0+i*cell+2,cell-6,cell-4,active.includes(i*m+j)?'active':'')+
            txt(x0+cell*(j+.5),y0+cell*(i+.5),dataText(v),'value')).join('')).join('');
    return diagram(720,n*cell+43,shapes,"Two-dimensional array");
}

function ringDiagram(frame) {
    const a=frame.values, cx=350, cy=125, radius=87;
    const shapes = a.map((v,i) => {
        const angle=i*2*Math.PI/a.length-Math.PI/2, x=cx+radius*Math.cos(angle), y=cy+radius*Math.sin(angle);
        return pill(x-22,y-18,44,36,stateClass(i,frame))+txt(x,y,dataText(v),'value')+
            txt(cx+(radius+30)*Math.cos(angle),cy+(radius+26)*Math.sin(angle),i,'index');
    }).join('');
    return diagram(720,252,`<circle class="edge" cx="${cx}" cy="${cy}" r="${radius}"/>`+shapes+
        txt(cx,118,'head = '+(frame.head??0),'index')+txt(cx,139,'size = '+(frame.size??0),'index'),"Circular buffer with indices and queue head");
}
function stackDiagram(frame) {
    const a=frame.values || [], n=a.length, h=Math.max(155,n*39+55);
    let shapes = line(298,20,298,h-15)+line(422,20,422,h-15)+line(298,h-15,422,h-15);
    a.forEach((v,i)=>{
        const y=h-51-i*39;
        shapes+=pill(307,y,106,32,stateClass(i,frame))+txt(360,y+16,String(v).slice(0,20),'value');
    });
    if(n) shapes+=line(490,h-35-(n-1)*39,425,h-35-(n-1)*39,'',true)+txt(515,h-35-(n-1)*39,'top','index');
    else shapes+=txt(360,h/2,'∅','value');
    return diagram(720,h,shapes,"Stack and top element");
}
function treeDiagram(frame) {
    const nodes=frame.nodes || [];
    const byId = new Map(nodes.map(n=>[n.id,n]));
    let h=Math.max(145,...nodes.map(n=>n.y+36));
    let shapes=nodes.map(n=>{
        const p=byId.get(n.parent);
        return p ? line(p.x,p.y,n.x,n.y) : '';
    }).join('');
    shapes+=nodes.map(n=>`<circle class="tile ${stateClass(n.id,frame)}" cx="${n.x}" cy="${n.y}" r="19"/>`+
        txt(n.x,n.y,dataText(n.v),'value')).join('');
    if(!nodes.length) shapes=txt(360,70,'∅','value');
    return diagram(720,h,shapes,"Tree nodes and parent-child links");
}
function graphDiagram(frame) {
    const {graph:g} = frame;
    const normal = [[95,123],[250,47],[250,203],[448,47],[448,203],[608,123]];
    const w=720,h=g.height||246, n=g.vertices.length;
    const coords = new Map(g.vertices.map((v,i)=>[v,g.positions?.[v]||(n===6?normal[i]:[360+220*Math.cos(Math.PI+2*Math.PI*i/n),123+84*Math.sin(Math.PI+2*Math.PI*i/n)])]));
    const edgeStyle = i => frame.edge === i ? 'edge-active' : frame.chosen?.includes(i) ? 'chosen' : frame.reject?.includes(i) ? 'rejected' : '';
    let shapes = g.edges.map(([a,b,c],i)=>{
        const [x,y]=coords.get(a),[xx,yy]=coords.get(b);
        const dx=xx-x, dy=yy-y, length=Math.hypot(dx,dy);
        const both=g.directed&&g.edges.some(([s,t])=>s===b&&t===a);
        const start=17, end=g.directed?23:17, offset=both?6:0;
        const ox=offset*dy/length, oy=-offset*dx/length;
        const geometry=line(x+start*dx/length+ox,y+start*dy/length+oy,xx-end*dx/length+ox,yy-end*dy/length+oy,edgeStyle(i),g.directed);
        const mx=(x+xx)/2+ox, my=(y+yy)/2+oy;
        return geometry+(g.weighted ? `<rect class="edge-label" x="${mx-13}" y="${my-10}" width="26" height="20" rx="4"/>`+txt(mx,my,c,'index') : '');
    }).join('');
    shapes+=g.vertices.map(v=>{
        const [x,y]=coords.get(v);
        return `<circle class="tile ${stateClass(v,frame)} ${frame.groups && frame.groups[v]!==undefined?'group-'+(frame.groups[v]%5):''}" cx="${x}" cy="${y}" r="18"/>`+
            txt(x,y,v,'value')+(frame.nodeLabel?.[v]!==undefined?`<rect class="vertex-label" x="${x-22}" y="${y+21}" width="44" height="18" rx="4"/>`+txt(x,y+30,frame.nodeLabel[v],'index'):'');
    }).join('');
    return diagram(w,h,shapes,"Graph vertices, edges, and current state");
}
function binsDiagram(frame) {
    const rows = frame.values || [];
    const step = Math.min(92,620/Math.max(1,rows.length));
    const left=(720-step*rows.length)/2;
    const shapes = rows.map((row,i) => {
        const x=left+i*step;
        return pill(x+2,42,step-4,Math.max(49,23*row.length+14),stateClass(i,frame))+
            txt(x+step/2,23,frame.labels?.[i]??i,'index')+
            row.map((v,j)=>txt(x+step/2,60+j*23,v,'value')).join('');
    }).join('');
    return diagram(720,Math.max(109,...rows.map(row=>65+row.length*23)),shapes,"Buckets and their contents");
}
const renderers = {array:arrayDiagram,list:listDiagram,matrix:matrixDiagram,ring:ringDiagram,stack:stackDiagram,tree:treeDiagram,graph:graphDiagram,bins:binsDiagram,linkedInsertion:linkedInsertionDiagram};

export { renderers };
