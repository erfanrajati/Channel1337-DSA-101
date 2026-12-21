import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";

demo(2,'array-write',"Array Insertion and Deletion",'search',({values,key},step)=>{
    const a=values.slice(), pos=Math.floor(a.length/2);
    step('array',"Make room for a value in the middle of the array.",{values:a,active:[pos]});
    a.push(null);
    for(let i=a.length-1;i>pos;i--){a[i]=a[i-1];step('array',"Shift the element one position right.",{values:a,active:[i]});}
    a[pos]=key;step('array',"Write the key into the open cell.",{values:a,active:[pos]});
    for(let i=pos;i<a.length-1;i++){a[i]=a[i+1];step('array',"After deletion, shift the remaining elements left.",{values:a,active:[i]});}
    a.pop();step('array',"Remove the extra position at the end.",{values:a,result:a});
},{key:15,cost:'O(n)'});
demo(2,'matrix',"Row-Major and Column-Major Traversal",'array',({values},step)=>{
    const cols=Math.min(4,values.length), rows=[];
    for(let i=0;i<values.length;i+=cols)rows.push(Array.from({length:cols},(_,j)=>values[i+j]??null));
    for(const mode of ['row','column']){
        const order=sequence(rows.length*cols).sort((a,b)=>mode==='row'?a-b:(a%cols)*rows.length+Math.floor(a/cols)-(b%cols)*rows.length-Math.floor(b/cols));
        for(const i of order){
            const r=Math.floor(i/cols),c=i%cols;
            if(rows[r][c]===null)continue;
            step('matrix',(mode==='row'?"Row-major":"Column-major")+" at cell "+num(r)+", "+num(c),{values:rows,active:[i],stats:{"Offset":mode==='row'?i:c*rows.length+r}});
        }
    }
},{cost:'Θ(RC)',sample:'8, 3, 5, 7, 2, 9, 1, 6, 4, 2, 7, 0'});
function listReversal({values:a},step,recursive=false) {
    const links=a.map((_,i)=>i+1<a.length?i+1:null), done=[];
    const show=(caption,active=[],detail)=>step('list',caption,{values:a,links,done,active,detail});
    show("Each node points to the next node.");
    if(recursive){
        for(let i=0;i<a.length;i++)show("The recursive call moves to the next node.",[i],"Depth: "+num(i+1));
        for(let i=a.length-2;i>=0;i--){
            links[i+1]=i;links[i]=null;done.push(i+1);
            show("Reverse the link as the call returns.",[i,i+1],"Depth: "+num(i+1));
        }
    } else {
        for(let i=0;i<a.length;i++){
            links[i]=i>0?i-1:null;done.push(i);
            show("Change the current node's link to its predecessor.",[i]);
        }
    }
    show("The old tail is now the head.",[a.length-1]);
}
demo(2,'reverse',"Reverse a Linked List",'array',listReversal,{cost:'Θ(n)'});
demo(4,'reverseRec',"Reverse a Linked List Recursively",'array',(input,step)=>listReversal(input,step,true),{cost:'Θ(n)'});
for (const cycle of [false,true]) demo(2,cycle?'floyd':'middle',cycle?"Floyd's Cycle Detection":"Find the Middle Node",'array',({values:a},step)=>{
    const entry=Math.floor(a.length/2);
    const links=a.map((_,i)=>i+1<a.length?i+1:cycle?entry:null);
    let s=0,f=0;
    const show=caption=>step('list',caption,{values:a,links,active:[s,f],stats:{"Slow":s,"Fast":f===null?'∅':f}});
    show("Start both pointers at the head.");
    while(f!==null&&links[f]!==null){
        s=links[s];f=links[links[f]];show("The slow pointer moves one link and the fast pointer moves two.");
        if(cycle&&s===f)break;
    }
    if(!cycle)return show("The slow pointer is at the middle node.");
    f=0;show("After the collision, reset one pointer to the head.");
    while(f!==s){f=links[f];s=links[s];show("Both pointers move one link.");}
    show("The pointers meet at the cycle entry.");
},{cost:'Θ(n)'});
demo(2,'mergeLists',"Merge Two Sorted Lists",'array',({values:a},step)=>{
    const l=a.slice(0,Math.ceil(a.length/2)).sort((x,y)=>x-y),r=a.slice(Math.ceil(a.length/2)).sort((x,y)=>x-y),out=[];
    while(l.length||r.length){
        step('bins',"Compare the two heads and take the smaller one.",{values:[l,r,out],labels:["List 1","List 2","Result"],active:[0,1]});
        out.push(!r.length||(l.length&&l[0]<=r[0])?l.shift():r.shift());
    }
    step('list',"The merged list is sorted.",{values:out,result:out,done:sequence(out.length)});
},{cost:'O(n + m)'});


demo(2,'listEdit',"Linked List Insertion and Deletion",'search',({values,key},step)=>{
    const a=values.slice(),i=Math.floor(a.length/2), links=a.map((_,j)=>j+1<a.length?j+1:null);
    step('list',"Keep a reference to the predecessor.",{values:a,links,active:[i]});
    a.push(key);links.push(links[i]);
    step('list',"Point the new node to the old successor.",{values:a,links,active:[a.length-1]});
    links[i]=a.length-1;
    step('list',"The predecessor now points to the new node.",{values:a,links,active:[i,a.length-1]});
    links[i]=links[a.length-1];a.pop();links.pop();
    step('list',"To delete the node, point its predecessor directly to its successor.",{values:a,links,active:[i]});
},{cost:'Θ(1) (+ lookup)',key:15});
