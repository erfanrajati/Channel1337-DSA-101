import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";

const mod=(a,m)=>((a%m)+m)%m;
for(const [id,title] of [['chain',"Separate Chaining"],['probe',"Linear Probing and Tombstones"],['quadratic',"Quadratic Probing"],['doubleHash',"Double Hashing"]]){
    demo(6,id,title,'search',({values,key},step)=>{
        const size=11;
        if(id==='chain'){
            const buckets=Array.from({length:size},()=>[]);
            for(const v of values){
                const i=mod(v,size);if(!buckets[i].includes(v))buckets[i].push(v);
                step('bins',"Look up key "+num(v)+" in its hash bucket.",{values:buckets,active:[i]});
            }
            const i=mod(key,size);
            for(const v of buckets[i]){
                step('bins',"Compare "+num(key)+" with "+num(v)+" in the same bucket's chain.",{values:buckets,active:[i]});
                if(v===key)break;
            }
            step('bins',buckets[i].includes(key)?"The key was found.":"The key is absent from this bucket.",{values:buckets,done:[i]});
            return;
        }
        const a=Array(size).fill(null);
        const probe=(v,write)=>{
            const h=mod(v,size), stride=1+mod(v,size-1);
            let tomb=-1;
            for(let k=0;k<size;k++){
                const i=mod(h+(id==='quadratic'?k*k:id==='doubleHash'?k*stride:k),size);
                step('array',"Check slot "+num(i)+" in the probe sequence.",{values:a,active:[i],stats:{"Key":v,"Probe":k}});
                if(a[i]===v)return i;
                if(a[i]==='†'&&tomb<0)tomb=i;
                if(a[i]===null){
                    if(!write)return -1;
                    const dest=tomb>=0?tomb:i;a[dest]=v;
                    step('array',"Store the key in the first available slot.",{values:a,done:[dest]});return dest;
                }
            }
            if(write&&tomb>=0){a[tomb]=v;step('array',"Replace the tombstone with the new key.",{values:a,done:[tomb]});return tomb;}
            return -1;
        };
        for(const v of values)if(probe(v,true)<0)step('array',"No available slot in this probe sequence. Rebuild the table or increase its capacity.",{values:a});
        if(id==='probe'){
            const i=probe(values[0],false);
            if(i>=0){a[i]='†';step('array',"Mark the slot with a tombstone (†) so lookups still probe past it.",{values:a,active:[i]});}
        }
        const found=probe(key,false);
        step('array',found<0?"The key was not found.":"The key was found.",{values:a,done:found<0?[]:[found]});
    },{cost:'O(1) expected',key:25,sample:'3, 14, 25, 8, 19, 30'});
}
demo(6,'frequency',"Frequency Counting and Duplicate Detection",'array',({values},step)=>{
    const seen=new Map();
    for(const v of values){
        const count=(seen.get(v)||0)+1;seen.set(v,count);
        step('bins',count>1?"The key has appeared before. Increment its count.":"Record a new key.",{values:[...seen.values()].map(n=>[n]),labels:[...seen.keys()],active:[[...seen.keys()].indexOf(v)]});
    }
},{cost:'O(n) expected',sample:'4, 2, 4, 7, 2, 4, 9'});
