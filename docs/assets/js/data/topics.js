const atlasData = {
    1:[['array',"Array and Memory Model","Fixed indices let us count operations on consecutive cells."]],
    2:[['array',"Fixed-Size Array","Every cell has a fixed index. The highlighted cell can be accessed directly at index 2."],['dynamic',"Dynamic Array","The empty cells after the last value show the current spare capacity."],['matrix',"Two-Dimensional Array","A cell is identified by its row and column. The highlighted example is at row 1, column 2."],['singly',"Singly Linked List","Each node stores a reference to the next node."],['doubly',"Doubly Linked List","The link between neighboring nodes can be followed in both directions."],['circular',"Circular Linked List","The tail links back to the head."]],
    3:[['stack',"Stack","Read and remove items at the top of the stack."],['queue',"Queue","Items leave at the front and enter at the back."],['ring',"Circular Buffer","After the last array index, the next index wraps to 0."],['deque',"Deque","Both ends support insertion and removal."]],
    4:[['calls',"Call Stack","The base-case call is on top. Its result returns through the earlier calls."]],
    5:[['array',"Input Array","The simulator draws each array element as a bar so swaps and moves are visible."]],
    6:[['chain',"Hash Table with Chaining","Keys that hash to the same index share a bucket."],['probing',"Hash Table with Open Addressing","The tombstone (†) marks a deleted entry. Lookups continue past it."]],
    7:[['binary',"Binary Tree","Each node has at most two children, one left and one right."],['bst',"Binary Search Tree","Keys in the left subtree are smaller than the root. Keys in the right subtree are larger."],['avl',"AVL Tree","The heights of the two child subtrees differ by at most 1 at each node."]],
    8:[['heap',"Min-Heap","The smallest key is at the root. The final level fills from left to right."],['priority',"Priority Queue","Priority 1 is served first. A secondary key can preserve arrival order when priorities tie."]],
    9:[['graph',"Directed Graph","Arrowheads show the direction in which each edge can be traversed."],['weighted',"Undirected Graph","An edge without an arrow can be traversed in either direction."],['adjacency',"Adjacency Matrix","A 1 indicates an edge between the row and column vertices."],['adjacencyList',"Adjacency List","Each vertex stores a list of its neighbors."]],
    10:[['weighted',"Weighted Graph","The number beside each edge is its weight."],['dsu',"Disjoint Sets","Each tree represents a set, and its root is the representative."]],
};
const labTopics = [
    'Algorithm Analysis','Arrays and Linked Lists','Stacks, Queues, and Deques',
    'Recursion and Recursive Analysis','Sorting','Hash Tables','Trees and BSTs',
    'Heaps and Priority Queues','Graphs and Traversal','Weighted Graphs and Spanning Trees',
];

export { atlasData, labTopics };
