import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";

demo(1,'growth',"Loop Growth and Operation Counts",'array',({values},step)=>{
    const n=values.length;
    for(let i=1;i<=n;i++){
        step('array',"At step "+num(i)+", the linear loop performs one more operation.",{values,active:[i-1],stats:{"Linear":i,"Triangular":i*(i+1)/2,"Doubling":Math.ceil(Math.log2(i))}});
    }
},{cost:'Θ(n) · Θ(n²) · Θ(log n)'});
demo(1,'amortized',"Amortized Dynamic Array Append",'array',({values},step)=>{
    let a=[null], copies=0;
    step('array',"Start with capacity 1.",{values:a,stats:{"Copies":0,"Capacity":1}});
    values.forEach((v,i)=>{
        if(i===a.length){
            copies+=a.length;a=a.concat(Array(a.length).fill(null));
            step('array',"Double the capacity and copy the existing values.",{values:a,done:sequence(i),stats:{"Copies":copies,"Capacity":a.length}});
        }
        a[i]=v;
        step('array',"Write the new value into the first empty cell.",{values:a,active:[i],stats:{"Copies":copies,"Capacity":a.length}});
    });
},{cost:'Θ(1) amortized'});
