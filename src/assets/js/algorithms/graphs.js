import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";
import { sift } from "../core/heap.js";

const presets = {
    graph:'A-B, A-C, B-D, C-E, D-F, E-F',
    directed:'A>B, A>C, B>D, C>E, D>F, E>F',
    cycle:'A>B, B>C, C>A, C>D, D>E, E>D, E>F',
    triangle:'A-B, B-C, C-A, C-D, D-E, E-F',
    disconnected:'A-B, B-C, D-E, F',
    weighted:'A-B:4, A-C:2, B-C:1, B-D:5, C-E:1, D-E:2, D-F:3, E-F:6',
    weightedDirected:'A>B:4, A>C:2, C>B:1, B>D:5, C>E:1, E>D:2, D>F:3, E>F:6',
};
function graphInput(text,type){
    const vertices=new Set(),edges=[],used=new Set();
    const directed=type==='directed'||type==='weightedDirected', weighted=type.startsWith('weighted');
    for(const entry of text.trim().toUpperCase().split(/[,،\n]+/).map(x=>x.trim()).filter(Boolean)){
        const part=entry.match(/^([A-Z])(?:\s*([-›>])\s*([A-Z])(?:\s*:\s*(-?\d+))?)?$/);
        if(!part)throw Error("Use A-B, A>B, or A-B:4 for edges. Use a single letter such as F for an isolated vertex.");
        const [,a,,b,c]=part;
        vertices.add(a);if(!b)continue;vertices.add(b);
        if(a===b)throw Error("Self-loops are not supported in this demo.");
        if(weighted&&c===undefined)throw Error("Enter a weight for every edge, for example A-B:4.");
        const weight=weighted?Number(c):1;
        if(!Number.isInteger(weight)||Math.abs(weight)>99)throw Error("Weights must be integers from -99 to 99.");
        const key=directed?a+b:[a,b].sort().join('');
        if(used.has(key))throw Error("Enter each edge once.");
        used.add(key);edges.push([a,b,weight]);
    }
    if(!vertices.size||vertices.size>10||edges.length>24)throw Error("Enter 1 to 10 vertices and up to 24 edges.");
    return {vertices:[...vertices].sort(),edges,directed,weighted};
}
function adjacency(g){
    const out=new Map(g.vertices.map(v=>[v,[]]));
    g.edges.forEach(([a,b,w],i)=>{
        out.get(a).push({v:b,w,i});
        if(!g.directed)out.get(b).push({v:a,w,i});
    });
    return out;
}
function graphSteps(g,step){
    return (caption,state={})=>step('graph',caption,{graph:g,...state});
}
function route(previous,source,target) {
    const path=[],edges=[];
    if(!target)return {path,edges};
    let v=target;
    while(v!==source&&previous.has(v)){
        path.unshift(v);const {u,i}=previous.get(v);edges.unshift(i);v=u;
    }
    if(v!==source)return {path:[],edges:[]};
    path.unshift(source);return {path,edges};
}
for(const type of ['graph','directed']) demo(9,type==='graph'?'bfs':'bfsDirected',"BFS · "+(type==='graph'?"Undirected":"Directed"),type,({graph:g,source,target},step)=>{
    const show=graphSteps(g,step),out=adjacency(g),q=[source],prev=new Map(),dist={[source]:0},done=[];
    show("Discover the source and enqueue it.",{active:[source],nodeLabel:dist,detail:"Queue: "+q.join(", ")});
    while(q.length){
        const u=q.shift();done.push(u);
        show("Vertex "+u+" leaves the queue. Check its neighbors.",{active:[u],done,nodeLabel:dist,detail:"Queue: "+q.join(", ")});
        for(const {v,i} of out.get(u)){
            if(v in dist)continue;
            dist[v]=dist[u]+1;prev.set(v,{u,i});q.push(v);
            show("Enqueue an undiscovered neighbor at a distance of one more edge.",{active:[v],edge:i,done,nodeLabel:dist,detail:"Queue: "+q.join(", ")});
        }
    }
    const {path,edges}=route(prev,source,target);
    show(path.length?"The highlighted path uses the fewest edges.":"Traversal is complete. The selected target is unreachable from the source.",{done,nodeLabel:dist,chosen:edges,detail:path.length?"Path: "+path.join(' → '):"Order: "+done.join(", "),result:dist});
},{cost:'Θ(V + E)',target:true});
function dfsTrace(g,source,step,{mode='dfs'}={}){
    const show=graphSteps(g,step),out=adjacency(g), seen=new Set(),active=[],finished=[],groups={},edgePath=[],labels={};
    const incoming={}, finishRank={};
    let time=0,cycle=false,component=0;
    function dfs(u,parentEdge){
        seen.add(u);active.push(u);groups[u]=component;incoming[u]=++time;labels[u]=String(incoming[u]);
        show("Vertex "+u+" is discovered and pushed onto the DFS stack.",{active,groups:mode==='cc'?groups:undefined,done:finished,nodeLabel:mode==='dfs'?labels:undefined,chosen:edgePath,detail:"Stack: "+active.join(", ")});
        for(const {v,i} of out.get(u)){
            if(!seen.has(v)){edgePath.push(i);dfs(v,i);}
            else if(mode==='cycle'&&(g.directed?active.includes(v):i!==parentEdge)){
                cycle=true;
                show("This edge leads to a vertex that reveals a cycle.",{active:[u,v],edge:i,chosen:edgePath,done:finished});
            }
        }
        active.pop();finished.push(u);finishRank[u]=++time;labels[u]=incoming[u]+'/'+finishRank[u];
        show("All neighbors are checked. Pop the vertex from the stack.",{active,groups:mode==='cc'?groups:undefined,done:finished,nodeLabel:mode==='dfs'?labels:undefined,chosen:edgePath,detail:"Finish order: "+finished.join(", ")});
    }
    const order=mode==='dfs'?[source]:[source,...g.vertices.filter(v=>v!==source)];
    for(const u of order)if(!seen.has(u)){dfs(u,-1);component++;}
    if(mode==='cc')show("Each color represents a connected component.",{groups,stats:{"Components":component},result:groups});
    if(mode==='cycle')show(cycle?"The graph contains a cycle.":"No cycle was found.",{done:finished,result:cycle});
}
for(const type of ['graph','directed']) demo(9,type==='graph'?'dfs':'dfsDirected',"DFS · "+(type==='graph'?"Undirected":"Directed"),type,({graph,source},step)=>dfsTrace(graph,source,step),{cost:'Θ(V + E)'});
demo(9,'components',"Connected Components",'graph',({graph,source},step)=>dfsTrace(graph,source,step,{mode:'cc'}),{sample:presets.disconnected,cost:'Θ(V + E)'});
demo(9,'cycleUndirected',"Undirected Cycle Detection",'graph',({graph,source},step)=>dfsTrace(graph,source,step,{mode:'cycle'}),{sample:presets.triangle,cost:'Θ(V + E)'});
demo(9,'cycleDirected',"Directed Cycle Detection",'directed',({graph,source},step)=>dfsTrace(graph,source,step,{mode:'cycle'}),{sample:presets.cycle,cost:'Θ(V + E)'});
demo(9,'kosaraju',"Strongly Connected Components (Kosaraju)",'directed',({graph:g,source},step)=>{
    const seen=new Set(),finish=[],groups={};let component=0;
    const traverse=(u,out,visited,enter,leave)=>{
        visited.add(u);enter(u);
        for(const {v} of out.get(u))if(!visited.has(v))traverse(v,out,visited,enter,leave);
        leave(u);
    };
    const out=adjacency(g),show=graphSteps(g,step);
    for(const v of [source,...g.vertices.filter(v=>v!==source)])if(!seen.has(v))traverse(v,out,seen,()=>{},u=>{
        finish.push(u);show("First pass: vertex "+u+" finishes.",{active:[u],done:finish,detail:"Finish order: "+finish.join(", ")});
    });
    const reverse={...g,edges:g.edges.map(([a,b,w])=>[b,a,w])},out2=adjacency(reverse),seen2=new Set();
    for(const v of finish.slice().reverse())if(!seen2.has(v)){
        traverse(v,out2,seen2,u=>{
            groups[u]=component;
            step('graph',"Second pass on reversed edges: add vertex "+u+" to the current component.",{graph:reverse,groups,active:[u]});
        },()=>{});
        component++;
    }
    show("The components are now marked on the original graph.",{groups,stats:{"Components":component},result:groups});
},{sample:presets.cycle,cost:'Θ(V + E)'});
demo(9,'bipartite',"Bipartite Check",'graph',({graph:g,source},step)=>{
    const out=adjacency(g),show=graphSteps(g,step),groups={};
    for(const start of [source,...g.vertices.filter(v=>v!==source)]){
        if(start in groups)continue;
        const q=[start];groups[start]=0;
        show("Assign the first color to the start vertex of this component.",{active:[start],groups});
        while(q.length){
            const u=q.shift();
            for(const {v,i} of out.get(u)){
                if(v in groups){
                    if(groups[u]===groups[v])return show("The endpoints of this edge share a color. The graph is not bipartite.",{groups,edge:i,active:[u,v],result:false});
                } else {
                    groups[v]=1-groups[u];q.push(v);
                    show("Assign the opposite color to the neighbor and enqueue it.",{groups,active:[v],edge:i});
                }
            }
        }
    }
    show("Every edge connects vertices in different groups.",{groups,result:true});
},{cost:'Θ(V + E)'});
demo(9,'kahn',"Topological Sort (Kahn)",'directed',({graph:g},step)=>{
    const out=adjacency(g),show=graphSteps(g,step),degree=Object.fromEntries(g.vertices.map(v=>[v,0]));
    for(const [,v] of g.edges)degree[v]++;
    const q=g.vertices.filter(v=>!degree[v]),done=[];
    show("Enqueue all vertices with in-degree 0.",{nodeLabel:degree,active:q});
    while(q.length){
        const u=q.shift();done.push(u);
        show("This vertex has no remaining prerequisites. Append it to the result.",{nodeLabel:degree,active:[u],done,detail:done.join(' → ')});
        for(const {v,i} of out.get(u)){
            if(--degree[v]===0)q.push(v);
            show("Remove the outgoing edge and decrease the neighbor's in-degree.",{nodeLabel:degree,active:[v],edge:i,done});
        }
    }
    show(done.length===g.vertices.length?"The topological order is complete.":"The queue is empty with vertices still remaining. The graph contains a cycle.",{nodeLabel:degree,done,detail:done.join(' → '),result:done.length===g.vertices.length?done:null});
},{cost:'Θ(V + E)'});
demo(9,'topoDfs',"Topological Sort (DFS Finish Order)",'directed',({graph:g,source},step)=>{
    const grey=new Set(),black=new Set(),order=[],show=graphSteps(g,step),out=adjacency(g);
    function visit(u){
        grey.add(u);
        show("Enter the vertex and continue DFS.",{active:[...grey],done:order});
        for(const {v,i} of out.get(u)){
            if(grey.has(v)){show("An edge to a vertex on the active path reveals a cycle.",{edge:i,active:[v,u],result:null});return false;}
            if(!black.has(v)&&!visit(v))return false;
        }
        grey.delete(u);black.add(u);order.push(u);
        show("Append this vertex to the finish order.",{active:[...grey],done:order,detail:order.join(", ")});
        return true;
    }
    for(const v of [source,...g.vertices.filter(v=>v!==source)])if(!black.has(v)&&!visit(v))return;
    order.reverse();show("Reverse the finish order to get the topological order.",{done:order,detail:order.join(' → '),result:order});
},{cost:'Θ(V + E)'});

function minQueue() {
    const a=[], higher=(a,b)=>a.priority===b.priority?a.sequence<b.sequence:a.priority<b.priority;
    let sequence=0;
    const swap=(i,j)=>{[a[i],a[j]]=[a[j],a[i]];};
    return {
        push(entry){
            a.push({...entry,sequence:sequence++});
            let i=a.length-1;
            while(i){const p=Math.floor((i-1)/2);if(!higher(a[i],a[p]))break;swap(p,i);i=p;}
        },
        pop(){
            if(!a.length)return undefined;
            const first=a[0],last=a.pop();
            if(a.length){a[0]=last;sift(a,0,a.length,higher,swap);}
            return first;
        },
        get size(){return a.length;},
    };
}
for(const type of ['weighted','weightedDirected']) demo(10,type==='weighted'?'dijkstra':'dijkstraDirected',"Dijkstra · "+(type==='weighted'?"Undirected":"Directed"),type,({graph:g,source,target},step)=>{
    if(g.edges.some(([, ,w])=>w<0))throw Error("Dijkstra requires nonnegative edge weights.");
    const out=adjacency(g),show=graphSteps(g,step),q=minQueue(),dist=new Map(g.vertices.map(v=>[v,Infinity])),prev=new Map(),done=[];
    const marks=()=>Object.fromEntries([...dist].map(([v,d])=>[v,Number.isFinite(d)?d:'∞']));
    const showState=(caption,state={})=>show(caption,{done,nodeLabel:marks(),chosen:[...prev.values()].map(({i})=>i),...state});
    dist.set(source,0);q.push({v:source,priority:0});
    showState("Set the source distance to 0 and all other distances to infinity.",{active:[source]});
    while(q.size){
        const item=q.pop(),u=item.v;
        if(item.priority!==dist.get(u))continue;
        done.push(u);showState("Vertex "+u+" has the smallest tentative distance. Its distance is now final.",{active:[u]});
        for(const {v,w,i} of out.get(u)){
            const candidate=dist.get(u)+w;
            if(candidate<dist.get(v)){
                dist.set(v,candidate);prev.set(v,{u,i});q.push({v,priority:candidate});
                showState("A shorter path was found. Update the neighbor's distance and predecessor.",{active:[v],edge:i,stats:{"New distance":candidate}});
            } else showState("This edge does not improve the neighbor's distance.",{active:[v],edge:i,stats:{"Proposed distance":candidate}});
        }
    }
    const {path,edges}=route(prev,source,target);
    showState(path.length?"The highlighted edges form the shortest path to the target.":"The target is unreachable from the source.",{chosen:edges,detail:path.length?"Path: "+path.join(' → '):'',result:marks()});
},{cost:'O((V + E) log(V + 1))',target:true});

function disjoint(vertices){
    const parent=new Map(vertices.map(v=>[v,v])),size=new Map(vertices.map(v=>[v,1]));
    function find(v){if(parent.get(v)!==v)parent.set(v,find(parent.get(v)));return parent.get(v);}
    function union(a,b){
        a=find(a);b=find(b);
        if(a===b)return false;
        if(size.get(a)<size.get(b))[a,b]=[b,a];
        parent.set(b,a);size.set(a,size.get(a)+size.get(b));return true;
    }
    return {find,union,parent};
}
demo(10,'prim',"Minimum Spanning Tree (Prim)",'weighted',({graph:g,source},step)=>{
    const show=graphSteps(g,step), out=adjacency(g), done=[], seen=new Set(), chosen=[],reject=[];
    let weight=0,components=0;
    for(const start of [source,...g.vertices.filter(v=>v!==source)]){
        if(seen.has(start))continue;
        components++;
        const q=minQueue();
        function expand(u){seen.add(u);done.push(u);for(const {v,w,i} of out.get(u))if(!seen.has(v))q.push({v,i,priority:w});}
        expand(start);
        show("Start growing a new component from this vertex.",{active:[start],done,chosen,stats:{"Total weight":weight}});
        while(q.size){
            const {v,i,priority}=q.pop();
            if(seen.has(v)){reject.push(i);show("Both endpoints are already in the component. Skip this edge.",{edge:i,done,chosen,reject});continue;}
            weight+=priority;chosen.push(i);expand(v);
            show("Choose the lightest crossing edge and add a new vertex to the tree.",{active:[v],edge:i,done,chosen,stats:{"Total weight":weight}});
        }
    }
    show(components===1?"The minimum spanning tree is complete.":"The graph is disconnected. The result is a minimum spanning forest.",{done,chosen,stats:{"Total weight":weight,"Components":components},result:{weight,edges:chosen,components}});
},{cost:'O(E log(V + 1) + V)'});
demo(10,'kruskal',"Minimum Spanning Tree (Kruskal)",'weighted',({graph:g},step)=>{
    const show=graphSteps(g,step), sets=disjoint(g.vertices),chosen=[],reject=[];
    let weight=0;
    const groups=()=>Object.fromEntries(g.vertices.map(v=>[v,g.vertices.indexOf(sets.find(v))]));
    const order=sequence(g.edges.length).sort((a,b)=>g.edges[a][2]-g.edges[b][2]);
    show("Sort the edges by weight. Each vertex starts in its own component.",{groups:groups(),detail:"Edge weights in order: "+order.map(i=>g.edges[i][2]).join(", ")});
    for(const i of order){
        const [u,v,w]=g.edges[i], added=sets.union(u,v);
        if(added){chosen.push(i);weight+=w;}else reject.push(i);
        show(added?"The endpoints are in different components. Accept this edge.":"The endpoints are already connected. Reject this edge because it would create a cycle.",{groups:groups(),chosen,reject,edge:i,active:[u,v],stats:{"Total weight":weight}});
    }
    const components=g.vertices.length-chosen.length;
    show(components===1?"The minimum spanning tree is complete.":"The result is a minimum spanning forest.",{groups:groups(),chosen,reject,stats:{"Total weight":weight,"Components":components},result:{weight,edges:chosen,components}});
},{cost:'O(E log E + V)'});
demo(10,'unionfind',"Disjoint Sets (Union–Find)",'graph',({graph:g},step)=>{
    const sets=disjoint(g.vertices),show=graphSteps(g,step);
    const groups=()=>Object.fromEntries(g.vertices.map(v=>[v,g.vertices.indexOf(sets.find(v))]));
    show("Every vertex starts as its own representative.",{groups:groups()});
    const chosen=[];
    for(const [i,[u,v]] of g.edges.entries()){
        const a=sets.find(u),b=sets.find(v),added=sets.union(u,v);
        if(added)chosen.push(i);
        show(added?"Attach the smaller set's root to the larger set's root.":"Both vertices have the same representative. No merge is needed.",{groups:groups(),edge:i,active:[u,v],chosen,detail:"Representatives before merging: "+a+", "+b});
    }
},{cost:'O(α(V)) amortized'});

export { presets, graphInput };
