function sift(a, root, size, higher, swap, visit = () => {}) {
    while (root * 2 + 1 < size) {
        let child = root * 2 + 1;
        if (child+1 < size && higher(a[child+1],a[child])) child++;
        visit(root,child);
        if (!higher(a[child],a[root])) break;
        swap(root,child);
        root=child;
    }
}

export { sift };
