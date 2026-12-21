import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";

function bstAdd(root,v) {
    if(!root)return {v,left:null,right:null};
    if(v<root.v)root.left=bstAdd(root.left,v);
    if(v>root.v)root.right=bstAdd(root.right,v);
    return root;
}
function treeNodes(root) {
    const ordered=[];
    function visit(n,parent,depth){if(!n)return;visit(n.left,n.v,depth+1);ordered.push({id:n.v,v:n.v,parent,y:31+depth*54});visit(n.right,n.v,depth+1);}
    visit(root,null,0);
    return ordered.map((n,i)=>({...n,x:55+(i+.5)*(610/Math.max(1,ordered.length))}));
}
function treeOf(values){return values.reduce(bstAdd,null);}
function traverse(root,mode) {
    if(!root)return [];
    if(mode==='level'){
        const q=[root],out=[];
        while(q.length){const n=q.shift();out.push(n.v);if(n.left)q.push(n.left);if(n.right)q.push(n.right);}
        return out;
    }
    const l=traverse(root.left,mode),r=traverse(root.right,mode);
    return mode==='pre'?[root.v,...l,...r]:mode==='post'?[...l,...r,root.v]:[...l,root.v,...r];
}
const treeSample='8, 4, 12, 2, 6, 10, 14';
for(const [mode,title] of [['pre',"Preorder Traversal"],['in',"Inorder Traversal"],['post',"Postorder Traversal"],['level',"Level-Order Traversal"]]){
    demo(7,'tree'+mode,title,'array',({values},step)=>{
        const tree=treeOf(values),nodes=treeNodes(tree),order=traverse(tree,mode),done=[];
        step('tree',"Start with the example tree.",{nodes});
        for(const v of order){
            done.push(v);step('tree',"Visit node "+num(v)+".",{nodes,active:[v],done,detail:"Visit order: "+done.join(", "),result:done});
        }
    },{sample:treeSample,cost:'Θ(n)'});
}
demo(7,'treecount',"Count Nodes, Leaves, and Height",'array',({values},step)=>{
    const root=treeOf(values),nodes=treeNodes(root),done=[];
    function solve(n){
        if(!n)return [0,0,-1];
        const l=solve(n.left),r=solve(n.right),out=[l[0]+r[0]+1,l[1]+r[1]+(!n.left&&!n.right?1:0),Math.max(l[2],r[2])+1];
        done.push(n.v);
        step('tree',"Combine the results of both subtrees with the current node.",{nodes,active:[n.v],done,stats:{"Nodes":out[0],"Leaves":out[1],"Height":out[2]}});
        return out;
    }
    solve(root);
},{sample:treeSample,cost:'Θ(n)'});
for (const mode of ['pre','post']) demo(7,'rebuild'+mode,"Rebuild Tree from "+(mode==='pre'?"Preorder":"Postorder")+" and Inorder",'array',({values},step)=>{
    const original=treeOf(values),inorder=traverse(original,'in'), other=traverse(original,mode);
    const indices=new Map(inorder.map((v,i)=>[v,i]));
    let cursor=mode==='pre'?0:other.length-1;
    const nodes=[];
    function build(lo,hi,parent,depth) {
        if(lo>=hi)return;
        const v=other[cursor];cursor+=mode==='pre'?1:-1;const i=indices.get(v);
        nodes.push({id:v,v,parent,x:55+610*(i+.5)/inorder.length,y:31+54*depth});
        step('tree',"The root of this range is "+num(v)+". Its inorder position splits the left and right subtrees.",{nodes,active:[v],detail:"Inorder: "+inorder.join(", ")+"  |  Other traversal: "+other.join(", ")});
        if(mode==='pre'){build(lo,i,v,depth+1);build(i+1,hi,v,depth+1);}
        else{build(i+1,hi,v,depth+1);build(lo,i,v,depth+1);}
    }
    build(0,inorder.length,null,0);
},{sample:treeSample,cost:'Θ(n) expected'});

function bstRemove(n,key){
    if(!n)return n;
    if(key<n.v)n.left=bstRemove(n.left,key);
    else if(key>n.v)n.right=bstRemove(n.right,key);
    else{
        if(!n.left||!n.right)return n.left||n.right;
        let s=n.right;while(s.left)s=s.left;
        n.v=s.v;n.right=bstRemove(n.right,s.v);
    }
    return n;
}
for(const [mode,title] of [['search',"BST Search"],['insert',"BST Insertion"],['delete',"BST Deletion"],['neighbors',"Minimum, Maximum, Predecessor, and Successor"],['validate',"Validate BST Bounds"]]){
    demo(7,'bst'+mode,title,'search',({values,key},step)=>{
        let root=treeOf(values);
        const show=(caption,active=[],detail)=>step('tree',caption,{nodes:treeNodes(root),active,detail});
        if(mode==='validate'){
            if(root.left&&root.right)root.left.v=Math.max(...values)+1;
            function check(n,lo,hi){
                if(!n)return true;
                show("Check that the key falls within its inherited bounds.",[n.v],'('+lo+', '+hi+')');
                if(n.v<=lo||n.v>=hi){show("This key is outside its bounds. The tree is not a BST.",[n.v]);return false;}
                return check(n.left,lo,n.v)&&check(n.right,n.v,hi);
            }
            if(check(root,-Infinity,Infinity))show("Every node satisfies the BST ordering rule.");
            return;
        }
        let n=root,previous=null,next=null;
        while(n){
            show("Compare the target with node "+num(n.v)+".",[n.v],"Target: "+num(key));
            if(n.v===key)break;
            if(key<n.v){next=n.v;n=n.left;}else{previous=n.v;n=n.right;}
        }
        if(mode==='search')return show(n?"The node was found.":"The search reached a null child. The key is absent.",n?[n.v]:[]);
        if(mode==='insert'){if(n)return show("This example keeps one node per key.",[key]);root=bstAdd(root,key);return show("Insert the new node at the first null link.",[key]);}
        if(mode==='delete'){
            if(!n)return show("The key was not found.");
            show(n.left&&n.right?"This node has two children. Replace it with the smallest key in its right subtree.":n.left||n.right?"Replace the node with its only child.":"Remove the link to the leaf.",[n.v]);
            root=bstRemove(root,key);return show("Deletion is complete and BST ordering holds.");
        }
        const min=n=>{while(n?.left)n=n.left;return n?.v;}, max=n=>{while(n?.right)n=n.right;return n?.v;};
        previous=max(n?.left)??previous;next=min(n?.right)??next;
        show("The tree bounds and the key's inorder neighbors are highlighted.",[min(root),max(root),previous,next],"Minimum: "+dataText(min(root))+"  |  Maximum: "+dataText(max(root))+"  |  Predecessor: "+dataText(previous)+"  |  Successor: "+dataText(next));
    },{sample:treeSample,key:mode==='insert'?7:8,cost:mode==='validate'?'Θ(n)':'O(h)'});
}
function avl(input,step,remove=false) {
    let root=null;
    const h=n=>n?1+Math.max(h(n.left),h(n.right)):0;
    const show=(caption,nodes,active=[])=>step('tree',caption,{nodes:treeNodes(nodes),active});
    const right=n=>{const l=n.left;n.left=l.right;l.right=n;return l;};
    const left=n=>{const r=n.right;n.right=r.left;r.left=n;return r;};
    function fix(n){
        if(!n)return n;
        const b=h(n.left)-h(n.right);
        if(b>1||b< -1)show("The balance factor is "+num(b)+". Rotate this subtree to restore balance.",n,[n.v]);
        if(b>1){if(h(n.left.right)>h(n.left.left)){n.left=left(n.left);show("First half of the double rotation: rotate the child left.",n,[n.v]);}return right(n);}
        if(b< -1){if(h(n.right.left)>h(n.right.right)){n.right=right(n.right);show("First half of the double rotation: rotate the child right.",n,[n.v]);}return left(n);}
        return n;
    }
    function add(n,v){if(!n)return {v,left:null,right:null};if(v<n.v)n.left=add(n.left,v);else if(v>n.v)n.right=add(n.right,v);return fix(n);}
    function del(n,v){
        if(!n)return n;
        if(v<n.v)n.left=del(n.left,v);
        else if(v>n.v)n.right=del(n.right,v);
        else{
            if(!n.left||!n.right)return n.left||n.right;
            let s=n.right;while(s.left)s=s.left;
            n.v=s.v;n.right=del(n.right,s.v);
        }
        return fix(n);
    }
    for(const v of input.values){root=add(root,v);show("After inserting "+num(v)+", the path to the root is balanced.",root,[v]);}
    if(remove){root=del(root,input.key);show("After deletion, check the balance of the nodes on the path back to the root.",root);}
}
demo(7,'avl',"AVL Insertion and Rotation",'array',(i,s)=>avl(i,s),{sample:'30, 10, 20, 45, 50, 42, 60',cost:'O(log n) per insertion'});
demo(7,'avlDelete',"AVL Deletion and Rotation",'search',(i,s)=>avl(i,s,true),{sample:'9, 5, 10, 0, 6, 11, -1, 1, 2',key:10,cost:'O(log n) per deletion'});
