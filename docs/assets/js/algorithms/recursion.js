import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";

demo(4,'callstack',"Trace the Call Stack",'array',({values},step)=>{
    const n=values.length, frames=[];
    for(let i=n;i>=0;i--){
        frames.push('length('+i+')');
        step('stack',i?"Make a recursive call on a shorter list.":"The base case returns 0.",{values:frames,active:[frames.length-1],stats:{"Depth":frames.length}});
    }
    for(let i=0;i<=n;i++){frames.pop();step('stack',"This call returns "+num(i)+".",{values:frames,active:[frames.length-1],stats:{"Depth":frames.length,"Return value":i}});}
},{cost:'Θ(n) time / Θ(n) stack'});
demo(4,'recTree',"Merge Sort Recursion Tree",'array',({values},step)=>{
    const n=values.length,nodes=[];
    function build(lo,hi,parent=null,d=0){
        const id=nodes.length;
        nodes.push({id,parent,v:hi-lo,x:53+614*((lo+hi)/2)/n,y:28+57*d,depth:d});
        if(hi-lo>1){const mid=Math.floor((lo+hi)/2);build(lo,mid,id,d+1);build(mid,hi,id,d+1);}
    }
    build(0,n);
    for(let depth=0;depth<=Math.max(...nodes.map(n=>n.depth));depth++){
        const level=nodes.filter(n=>n.depth===depth);
        step('tree',"Each node shows its subproblem size. Add the sizes at the highlighted level.",{nodes:nodes.filter(n=>n.depth<=depth),active:level.map(n=>n.id),stats:{"Level":depth,"Total size":level.reduce((s,n)=>s+n.v,0)}});
    }
},{cost:'Θ(n log n)'});
