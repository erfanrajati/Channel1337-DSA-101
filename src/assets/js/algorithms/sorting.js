import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";
import { sift } from "../core/heap.js";

function sorting(method) {
    return function({values}, step) {
        const a=[...values], n=a.length;
        let comparisons=0,writes=0,done=[];
        const show=(caption,active=[],extra={})=>step('array',caption,{values:a,active,done,bars:true,stats:{"Comparisons":comparisons,"Array writes":writes},...extra});
        const compare=(i,j)=>{comparisons++;show("Compare the two highlighted values.",[i,j]);return a[i]-a[j];};
        const swap=(i,j)=>{if(i===j)return; [a[i],a[j]]=[a[j],a[i]];writes+=2;show("Swap the two elements.",[i,j]);};
        const write=(i,v,label="Write the value into its position.")=>{a[i]=v;writes++;show(label,[i]);};
        show("Start with the input array. Indices appear below the bars.");
        if (method==='insertion' || method==='shell') {
            let gap = method==='insertion'?1:Math.floor(n/2);
            for(;gap>0;gap=Math.floor(gap/2)){
                if (method==='shell') show("Gap for this pass: "+num(gap)+".");
                for(let i=gap;i<n;i++){
                    const key=a[i];let j=i;
                    while(j>=gap){
                        comparisons++;show("Key "+num(key)+" is compared with the previous element in the same subsequence.",[j-gap,j]);
                        if(a[j-gap]<=key)break;
                        write(j,a[j-gap],"Shift the larger value right and keep the key in temporary storage.");
                        j-=gap;
                    }
                    if(j!==i)write(j,key,"Key "+num(key)+" is now in place.");
                    if(method==='insertion')done=sequence(i+1);
                }
            }
        }
        if (method==='selection') {
            for(let i=0;i<n-1;i++){
                let min=i;
                for(let j=i+1;j<n;j++)if(compare(j,min)<0){min=j;show("Update the minimum of the unsorted region.",[min]);}
                swap(i,min);done.push(i);show("Move the smallest remaining value to the start of the unsorted region.",[i]);
            }
        }
        if (method==='bubble') {
            for(let end=n-1;end>0;end--){
                let changed=false;
                for(let j=0;j<end;j++)if(compare(j,j+1)>0){swap(j,j+1);changed=true;}
                done.push(end);show("The largest value from this pass reaches the end of the active range.",[end]);
                if(!changed){show("A full pass made no swaps. The array is sorted.");break;}
            }
        }
        if (method==='merge') {
            function merge(lo,hi) {
                if(hi-lo<2)return;
                const m=(lo+hi)>>1;
                show("Split the range at index "+num(m)+".",[lo,m,hi-1]);
                merge(lo,m);merge(m,hi);
                const left=a.slice(lo,m), right=a.slice(m,hi), merged=[];
                let i=0,j=0;
                while(i<left.length&&j<right.length){
                    comparisons++;
                    show("Compare the front values of the two buffers.",[lo+i,m+j],{detail:"Left: "+left.slice(i).join(", ")+"  |  Right: "+right.slice(j).join(", ")});
                    merged.push(left[i]<=right[j]?left[i++]:right[j++]);
                }
                merged.concat(left.slice(i),right.slice(j)).forEach((v,k)=>write(lo+k,v,"Write the next merged value into this cell."));
            }
            merge(0,n);
        }
        if (['quick','hoare','quick3'].includes(method)) {
            function quick(lo,hi){
                if(lo>=hi)return;
                if(method==='quick'){
                    const p=a[hi];let i=lo;
                    show("Lomuto pivot: "+num(p),[hi]);
                    for(let j=lo;j<hi;j++)if(compare(j,hi)<0)swap(i++,j);
                    swap(i,hi);done.push(i);
                    quick(lo,i-1);quick(i+1,hi);
                } else if(method==='hoare'){
                    const p=a[lo];let i=lo-1,j=hi+1;
                    show("Hoare pivot: "+num(p),[lo]);
                    while(true){
                        do{ i++;comparisons++;show("Advance the left pointer.",[i]); }while(a[i]<p);
                        do{ j--;comparisons++;show("Move the right pointer inward.",[j]); }while(a[j]>p);
                        if(i>=j)break;
                        swap(i,j);
                    }
                    show("Fix the boundary between the two ranges.",[j,j+1]);quick(lo,j);quick(j+1,hi);
                } else {
                    const p=a[lo];let lt=lo,i=lo,gt=hi;
                    show("Partition the range around pivot "+num(p)+".",[lo]);
                    while(i<=gt){
                        comparisons++;show("Compare the current element with pivot "+num(p)+".",[i]);
                        if(a[i]<p)swap(lt++,i++);
                        else if(a[i]>p)swap(i,gt--);
                        else i++;
                    }
                    for(let j=lt;j<=gt;j++)done.push(j);
                    quick(lo,lt-1);quick(gt+1,hi);
                }
            }
            quick(0,n-1);
        }
        if(method==='heap'){
            const visit=(i,j)=>{comparisons++;show("Compare the parent with its larger child.",[i,j]);};
            for(let i=Math.floor(n/2)-1;i>=0;i--)sift(a,i,n,(x,y)=>x>y,swap,visit);
            show("The max-heap is ready. Index 0 is the root.",[0]);
            for(let end=n-1;end>0;end--){swap(0,end);done.push(end);sift(a,0,end,(x,y)=>x>y,swap,visit);}
        }
        if(['counting','radix','bucket'].includes(method)){
            const offset=Math.min(...a), range=Math.max(...a)-offset;
            if(method==='counting'&&range>32)throw Error("For Counting Sort, the largest and smallest values must differ by at most 32.");
            const bins=(caption,values,active=[])=>step('bins',caption,{values,active,labels:values.map((_,i)=>method==='counting'?i+offset:i)});
            if(method==='counting'){
                const counts=Array.from({length:range+1},()=>[]);
                a.forEach(v=>{counts[v-offset].push(v);bins("Key "+num(v)+" is recorded in its count bucket.",counts,[v-offset]);});
                counts.flat().forEach((v,i)=>write(i,v));
            }
            if(method==='radix'){
                for(let divisor=1;divisor<=Math.max(1,range);divisor*=10){
                    const buckets=Array.from({length:10},()=>[]);
                    a.forEach(v=>{
                        const k=Math.floor((v-offset)/divisor)%10;
                        buckets[k].push(v);bins("The adjusted key's digit at place value "+num(divisor)+" is "+num(k)+".",buckets,[k]);
                    });
                    buckets.flat().forEach((v,i)=>write(i,v,"Read the buckets in order, preserving the order within each bucket."));
                }
            }
            if(method==='bucket'){
                const count=Math.min(5,n), buckets=Array.from({length:count},()=>[]);
                a.forEach(v=>{
                    const k=Math.floor((v-offset)*count/(range+1));
                    buckets[k].push(v);bins("Place the element in the bucket for its value range.",buckets,[k]);
                });
                buckets.forEach((b,k)=>{
                    for(let i=1;i<b.length;i++){
                        const key=b[i];let j=i-1;
                        while(j>=0){comparisons++;if(b[j]<=key)break;b[j+1]=b[j];j--;}
                        b[j+1]=key;
                        bins("Run Insertion Sort within this bucket.",buckets,[k]);
                    }
                });
                buckets.flat().forEach((v,i)=>write(i,v));
            }
        }
        done=sequence(n);show("Sorting is complete.",[],{result:a});
    };
}
for(const [chapter,id,title,cost,sample,note] of [
    [2,'insertion',"Insertion Sort",'O(n²)'],
    [2,'selection',"Selection Sort",'Θ(n²)'],
    [5,'bubble',"Bubble Sort",'O(n²)'],
    [5,'shell',"Shell Sort",'O(n²)'],
    [5,'merge',"Merge Sort",'Θ(n log n)'],
    [5,'quick',"Quicksort (Lomuto)",'O(n²)'],
    [5,'hoare',"Quicksort (Hoare)",'O(n²)'],
    [5,'quick3',"Quicksort (Three-Way)",'O(n²)','7, 3, 7, 1, 5, 7, 2'],
    [5,'heap',"Heapsort",'O(n log n)'],
    [5,'counting',"Counting Sort",'Θ(n + k)','5, 1, 4, 1, 3, 5, 0',"Each bucket records the frequency of one key."],
    [5,'radix',"Radix Sort",'Θ(d(n + b))','170, 45, 75, 90, 802, 24, 2',"Subtract the smallest input value before reading the digits. This also handles negative keys."],
    [5,'bucket',"Bucket Sort",'O(n²)','42, 17, 81, 23, 55, 11, 67, 33']
]) demo(chapter,id,title,'array',sorting(id),{cost,sample,note});
