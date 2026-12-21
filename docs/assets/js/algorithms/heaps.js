import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";
import { sift } from "../core/heap.js";

function heapNodes(a){
    return a.map((v,i)=>{
        const depth=Math.floor(Math.log2(i+1)),slot=i-(2**depth-1);
        return {id:i,v,parent:i?Math.floor((i-1)/2):null,x:45+630*(slot+.5)/2**depth,y:30+54*depth};
    });
}
function heapDemo(mode) {
    return ({values,key},step)=>{
        const a=values.slice(), higher=(a,b)=>a<b;
        const show=(caption,active=[],extra={})=>step('tree',caption,{nodes:heapNodes(a),active,detail:"Heap array: "+a.join(", "),...extra});
        const swap=(i,j)=>{[a[i],a[j]]=[a[j],a[i]];show("Swap the two nodes to restore the heap property.",[i,j]);};
        const down=i=>sift(a,i,a.length,higher,swap,(j,k)=>show("Compare the parent with its smaller child.",[j,k]));
        const up=i=>{while(i>0){const p=Math.floor((i-1)/2);if(!higher(a[i],a[p]))break;swap(p,i);i=p;}};
        show("Start with a complete tree and check its key order.");
        for(let i=Math.floor(a.length/2)-1;i>=0;i--)down(i);
        show("The min-heap is ready.",[0]);
        if(mode==='insert'){a.push(key);show("Insert the new key at the end of the last level.",[a.length-1]);up(a.length-1);}
        if(mode==='extract'){const extracted=a[0],last=a.pop();if(a.length)a[0]=last;show("Extract the minimum and move the last item to the root.",[0],{stats:{"Extracted value":extracted}});down(0);}
        if(mode==='priority'){const i=a.length-1,previous=a[i];a[i]=key;show("Update the last node's priority. The change determines whether to sift up or down.",[i]);key<previous?up(i):down(i);}
        show("Final heap.",[0],{result:a});
    };
}
for(const [mode,title] of [['build',"Bottom-Up Heap Construction"],['insert',"Heap Insertion and Sift-Up"],['extract',"Heap Extraction and Sift-Down"],['priority',"Change Heap Priority"]])
    demo(8,'heap'+mode,title,mode==='insert'||mode==='priority'?'search':'array',heapDemo(mode),{key:1,cost:mode==='build'?'Θ(n)':'O(log n) after build'});
demo(8,'topK',"Find the k Largest Values",'search',({values,key:k},step)=>{
    if(k<1||k>values.length)throw Error("Enter a k between 1 and the number of values.");
    const a=values.slice(0,k), swap=(i,j)=>{[a[i],a[j]]=[a[j],a[i]];}, down=i=>sift(a,i,a.length,(x,y)=>x<y,swap);
    for(let i=Math.floor(k/2)-1;i>=0;i--)down(i);
    const show=(caption,v)=>step('tree',caption,{nodes:heapNodes(a),active:[0],stats:{"Root":a[0],"Incoming value":v??'—'},result:a.slice().sort((x,y)=>y-x)});
    show("The min-heap holds the first k values.");
    for(const v of values.slice(k)){if(v>a[0]){a[0]=v;down(0);show("The incoming value replaces the heap minimum.",v);}else show("The incoming value is outside the k largest values.",v);}
    show("The nodes show the final k largest values.");
},{key:3,keyLabel:"Number of values (k)",cost:'O(n log(k + 1))'});
demo(8,'mergeK',"Merge k Sorted Sequences",'array',({values},step)=>{
    const k=Math.min(3,values.length), bins=Array.from({length:k},(_,i)=>values.filter((_,j)=>j%k===i).sort((a,b)=>a-b));
    const a=bins.map((b,i)=>({v:b.shift(),i})), out=[];
    const higher=(x,y)=>x.v<y.v, swap=(i,j)=>{[a[i],a[j]]=[a[j],a[i]];}, down=i=>sift(a,i,a.length,higher,swap);
    for(let i=Math.floor(a.length/2)-1;i>=0;i--)down(i);
    while(a.length){
        step('tree',"The heap holds the head of each sequence, labeled with its source.",{nodes:heapNodes(a.map(x=>x.v+':'+x.i)),active:[0],detail:"Merged so far: "+out.join(", ")});
        const {v,i}=a[0];out.push(v);
        if(bins[i].length)a[0]={v:bins[i].shift(),i};
        else {const last=a.pop();if(a.length)a[0]=last;}
        down(0);
    }
    step('array',"All sequences are merged.",{values:out,done:sequence(out.length),result:out});
},{cost:'O(N log(k + 1))'});
