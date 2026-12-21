import { demo } from "../core/registry.js";
import { num, dataText, esc, token, icon, set, sequence } from "../core/utils.js";

for(const [id,title,kind] of [['stackOps',"Stack Operations",'stack'],['queueOps',"Queue Operations",'array'],['dequeOps',"Deque Operations",'list']]){
    demo(3,id,title,'array',({values},step)=>{
        const a=[],show=(caption,active=[])=>step(kind,caption,{values:a,active,double:kind==='list',stats:{"Size":a.length}});
        show("Start with an empty structure.");
        values.forEach((v,i)=>{
            const front=kind==='list'&&i%2===0;
            if(front)a.unshift(v);else a.push(v);
            show("Insert "+num(v)+(front?" at the front.":" at the back."),[front?0:a.length-1]);
        });
        while(a.length){
            const back=kind==='stack'||(kind==='list'&&a.length%2===0);
            const v=back?a.pop():a.shift();show("Remove "+num(v)+(back?" from the back.":" from the front."));
        }
    },{cost:'Θ(1) per operation'});
}
demo(3,'ring',"Circular Buffer",'array',({values},step)=>{
    const a=Array(5).fill(null);let head=0,size=0;
    const show=(caption,active=[])=>step('ring',caption,{values:a,active,head,size});
    show("The buffer has 5 slots. Indices wrap around the ring.");
    for(const v of values){
        if(size===a.length||size>=3){
            const i=head;a[i]=null;head=(head+1)%a.length;size--;show("Remove the front item and advance the head modulo the capacity.",[i]);
        }
        const i=(head+size)%a.length;a[i]=v;size++;
        show("Write the element at index "+num(i)+".",[i]);
    }
},{cost:'Θ(1) per operation'});
demo(3,'delimiters',"Match Delimiters",'text',({text},step)=>{
    const a=[],match={')':'(',']':'[','}':'{'};
    const show=(caption)=>step('stack',caption,{values:a,active:[a.length-1]});
    show("Start with an empty stack.");
    for(const c of text){
        if('([{'.includes(c)){a.push(c);show("Push the opening delimiter.");}
        if(c in match){
            if(a.at(-1)!==match[c])return show("The closing delimiter does not match the top of the stack.");
            a.pop();show("The delimiters match. Pop the opener.");
        }
    }
    show(a.length?"An opening delimiter has no match.":"All delimiters are matched.");
},{sample:'[ ( ) { [ ] } ]',cost:'Θ(n)'});
function expression(postfix) {
    return ({text},step)=>{
        const input=text.match(/\d+|[()+*/^\-]/g)||[], stack=[], output=[];
        if(input.join('')!==text.replace(/\s/g,''))throw Error("Use integers, parentheses, and the operators + - * / ^.");
        const priority={'+':1,'-':1,'*':2,'/':2,'^':3};
        const operations={'+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>a/b,'^':(a,b)=>a**b};
        if(!input.length)throw Error("Enter an expression.");
        if(!postfix){
            let expectsOperand=true,depth=0;
            for(const t of input){
                if(/^\d+$/.test(t)&&expectsOperand)expectsOperand=false;
                else if(t==='('&&expectsOperand)depth++;
                else if(t===')'&&!expectsOperand&&depth>0)depth--;
                else if(t in operations&&!expectsOperand)expectsOperand=true;
                else throw Error("Check the order of the operands, operators, and parentheses.");
            }
            if(expectsOperand||depth)throw Error("The infix expression is incomplete.");
        }
        const show=caption=>step('stack',caption,{values:stack,detail:postfix?"Operand stack":"Postfix output: "+output.join(' '),active:[stack.length-1]});
        show("Read the expression from left to right.");
        for(const t of input){
            if(postfix){
                if(/^\d+$/.test(t)){stack.push(+t);show("Push the operand.");}
                else if(t in operations&&stack.length>=2){
                    const b=stack.pop(),a=stack.pop(),r=operations[t](a,b);
                    if(!Number.isFinite(r))throw Error("The result is not finite.");
                    stack.push(r);show("Apply the operator to the top two operands.");
                } else throw Error("The postfix expression is invalid.");
            } else if(/^\d+$/.test(t)){output.push(t);show("Send this operand directly to the output.");}
            else if(t==='('){stack.push(t);show("Push the opening parenthesis.");}
            else if(t===')'){
                while(stack.length&&stack.at(-1)!=='(')output.push(stack.pop());
                if(stack.pop()!=='(')throw Error("The parentheses do not match.");
                show("Pop operators into the output until the opening parenthesis.");
            } else {
                while(stack.length&&(priority[stack.at(-1)]>priority[t]||(priority[stack.at(-1)]===priority[t]&&t!=='^')))output.push(stack.pop());
                stack.push(t);show("Use precedence and associativity to place the operator.");
            }
        }
        if(postfix){
            if(stack.length!==1)throw Error("A postfix expression must produce exactly one result.");
            show("Result: "+num(stack[0]));
        } else {
            if(stack.includes('('))throw Error("The parentheses do not match.");
            while(stack.length)output.push(stack.pop());
            show("The postfix expression is complete.");
        }
    };
}
demo(3,'infix',"Infix to Postfix",'text',expression(false),{sample:'2 + 3 * ( 4 - 1 )',cost:'Θ(n)'});
demo(3,'rpn',"Evaluate Postfix",'text',expression(true),{sample:'2 3 4 1 - * +',cost:'Θ(n)'});
demo(3,'nextGreater',"Next Greater Element",'array',({values:a},step)=>{
    const stack=[],out=Array(a.length).fill(null), done=[];
    const show=(caption,i)=>step('array',caption,{values:a,active:[i],done,detail:"Stack indices: "+stack.join(", ")+"  |  Results: "+out.map(dataText).join(", ")});
    for(let i=0;i<a.length;i++){
        show("Compare the current value with the one at the top of the stack.",i);
        while(stack.length&&a[stack.at(-1)]<a[i]){const j=stack.pop();out[j]=a[i];done.push(j);show("Found the next greater element for index "+num(j)+".",i);}
        stack.push(i);
    }
    show("The remaining indices have no greater value to their right.");
},{cost:'Θ(n)'});
demo(3,'window',"Sliding Window Maximum",'search',({values:a,key:k},step)=>{
    if(k<1||k>a.length)throw Error("The window length must be between 1 and the number of values.");
    const deque=[],maxima=[];
    for(let i=0;i<a.length;i++){
        while(deque.length&&deque[0]<=i-k)deque.shift();
        while(deque.length&&a[deque.at(-1)]<=a[i])deque.pop();
        deque.push(i);if(i+1>=k)maxima.push(a[deque[0]]);
        step('array',"The front of the deque holds the index of the largest value in the window.",{values:a,active:[i],done:deque,muted:sequence(a.length).filter(j=>j<=i-k||j>i),detail:"Deque: "+deque.join(", ")+"  |  Maxima: "+maxima.join(", "),result:maxima});
    }
},{key:3,keyLabel:"Window length",cost:'Θ(n)'});
