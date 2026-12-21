import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";

function searching(method) {
    return ({values,key},step)=>{
        const a=method==='linear'?[...values]:[...values].sort((a,b)=>a-b);
        const n=a.length;
        let comparisons=0,lo=0,hi=n,found=-1;
        const show=(caption,active=[],more={})=>step('array',caption,{values:a,active,muted:sequence(n).filter(i=>i<lo||i>=hi),stats:{"Target":key,"Comparisons":comparisons},...more});
        show(method==='linear'?"Start at the first element and scan for the target.":"Binary Search starts with a sorted copy of the input.");
        if(method==='linear'){
            for(let i=0;i<n;i++){
                comparisons++;show("Check cell "+num(i)+".",[i]);
                if(a[i]===key){found=i;break;}lo=i+1;
            }
        } else {
            while(lo<hi){
                const m=Math.floor((lo+hi)/2);
                comparisons++;show("The midpoint is index "+num(m)+".",[m],{detail:"Active range: ["+lo+', '+hi+')'});
                if(method==='binary'&&a[m]===key){found=m;break;}
                if(a[m]<key||(method==='upper'&&a[m]===key))lo=m+1;
                else hi=m;
                show("Discard the half that cannot contain the answer.");
            }
            if(method==='lower'||method==='upper'){
                const answer=lo;
                const occurrence=method==='lower'?answer:answer-1;
                const detail=a[occurrence]===key?"Index of the "+(method==='lower'?"first":"last")+" occurrence: "+num(occurrence):"The key is absent from the array.";
                return show("The "+(method==='lower'?"lower bound":"upper bound")+" is "+num(answer)+" is "+(answer===n?", the end position of the array.":'.'),[],{done:answer<n?[answer]:[],result:answer,detail});
            }
        }
        show(found<0?"The target was not found.":"The target is at index "+num(found)+".",[],{done:found<0?[]:[found],result:found});
    };
}
for(const [id,title,cost] of [['linear',"Linear Search",'O(n)'],['binary',"Binary Search",'O(log n)'],['lower',"Lower Bound and First Occurrence",'O(log n)'],['upper',"Upper Bound and Last Occurrence",'O(log n)']]){
    demo(2,id,title,'search',searching(id),{cost,key:7,sample:'12, 3, 7, 4, 9, 7, 1'});
}
