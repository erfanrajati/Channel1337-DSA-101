import {linkedInsertionAlgorithms, traceLinkedInsertion} from './linked-insertion.js';

// Chapter 1 counts abstract operations, not wall-clock milliseconds.
// Trace collection and drawing are teaching infrastructure, excluded from costs.
const ltr = value => '\u2066' + value + '\u2069';
export const timeAlgorithms = {
    linear: {title: 'Linear Search', bound: 'O(n)', code: [
        'for i = 0 to n - 1:', '    if A[i] == target:', '        return i', 'return NOT_FOUND',
    ]},
    binary: {title: 'Binary Search', bound: 'O(log n)', code: [
        'lo = 0; hi = n', 'while lo < hi:', '    mid = floor((lo + hi) / 2)',
        '    compare A[mid] with target', '    if equal: return mid',
        '    if smaller: lo = mid + 1', '    else: hi = mid', 'return NOT_FOUND',
    ]},
    ...linkedInsertionAlgorithms,
};

export const memoryAlgorithms = {
    sum: {title: 'Running Sum · Constant Workspace', bound: 'Θ(1) auxiliary', code: [
        'sum = 0', 'for i = 0 to n - 1:', '    sum = sum + A[i]', 'return sum',
    ]},
    buffer: {title: 'Temporary Copy · Linear Workspace', bound: 'Θ(n) auxiliary', code: [
        'scratch = allocate(n)', 'for i = 0 to n - 1:', '    scratch[i] = A[i]',
        'sum = 0', 'for i = 0 to n - 1:', '    sum = sum + scratch[i]',
        'free(scratch)', 'return sum',
    ]},
    table: {title: 'Pairwise Table · Quadratic Workspace', bound: 'Θ(n²) auxiliary', code: [
        'scratch = allocate(n, n)', 'for i = 0 to n - 1:', '    for j = 0 to n - 1:',
        '        scratch[i][j] = A[i] + A[j]', 'sum = sum_of_all_cells(scratch)',
        'free(scratch)', 'return sum',
    ]},
};

export const exampleAlgorithms = {
    rectangle: {title: 'A Rectangular Nested Loop', bound: 'Θ(n²)', code: [
        'count = 0', 'for i = 0 to n - 1:', '    for j = 0 to floor(n / 2) - 1:',
        '        count = count + 1', 'return count',
    ]},
    series: {title: 'Doubling Rows · A Geometric Sum', bound: 'Θ(n)', code: [
        'count = 0; i = 1', 'while i <= n:', '    for j = 0 to i - 1:',
        '        count = count + 1', '    i = 2 * i', 'return count',
    ]},
    bfs: {title: 'BFS over Every Component', bound: 'Θ(V + E)', code: [
        'visited = empty_set(); Q = empty_queue()', 'for s in vertices:',
        '    if s in visited: continue', '    mark(s); Q.enqueue(s)',
        '    while Q is not empty:', '        u = Q.dequeue()',
        '        for v in adjacency[u]:', '            if v not in visited:',
        '                mark(v); Q.enqueue(v)',
    ]},
    sum: {...memoryAlgorithms.sum, title: 'Array Sum', bound: 'Θ(n) time · Θ(1) auxiliary'},
};

export function makeValues(n, order = 'reverse') {
    const values = Array.from({length: n}, (_, i) => i + 1);
    if (order === 'reverse') return values.reverse();
    // A deterministic permutation keeps comparisons between N values reproducible.
    if (order === 'mixed') {
        let seed = 1337;
        for (let i = n - 1; i > 0; i--) {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            const j = seed % (i + 1);
            [values[i], values[j]] = [values[j], values[i]];
        }
    }
    return values;
}

export function searchTarget(n, position) {
    return position === 'first' ? 1 : position === 'middle' ? Math.floor(n / 2) + 1 : position === 'last' ? n : n + 1;
}

function traceBuilder(collect) {
    const frames = [];
    const metrics = {comparisons: 0, writes: 0, shifts: 0};
    const emit = (kind, caption, line, state) => {
        if (collect) frames.push(JSON.parse(JSON.stringify({kind, caption, captionLang: 'fa', line, ...state, metrics: {...metrics, ...state.metrics}})));
    };
    return {frames, metrics, emit};
}

export function traceTime(id, input, target, {collect = true} = {}) {
    if (!timeAlgorithms[id]) throw new Error('Unknown time algorithm');
    if (timeAlgorithms[id].structure === 'linked') return traceLinkedInsertion(id, input, {collect});
    const a = [...input], n = a.length;
    const {frames, metrics, emit} = traceBuilder(collect);
    const show = (caption, line, state = {}) => emit('array', caption, line, {values: a, ...state});
    let result = -1;
    show(`به دنبال مقدار ${ltr(target)} می‌گردیم.`, 0);
    if (id === 'linear') {
        for (let i = 0; i < n; i++) {
            metrics.comparisons++;
            show(`مقدار ${ltr(`A[${i}] = ${a[i]}`)} را با هدف ${ltr(target)} مقایسه می‌کنیم.`, 1, {active: [i]});
            if (a[i] === target) {result = i; break;}
        }
    } else if (id === 'binary') {
        if (a.some((v, i) => i > 0 && a[i - 1] > v)) throw new Error('Binary Search needs sorted input.');
        let lo = 0, hi = n;
        while (lo < hi) {
            const mid = Math.floor((lo + hi) / 2);
            metrics.comparisons++;
            const state = {active: [mid], muted: Array.from({length: n}, (_, i) => i).filter(i => i < lo || i >= hi), detail: `Active interval: [${lo}, ${hi})`};
            show(`مقدار میانیِ ${ltr(`A[${mid}] = ${a[mid]}`)} را با هدف ${ltr(target)} مقایسه می‌کنیم.`, 3, state);
            if (a[mid] === target) {result = mid; break;}
            const smaller = a[mid] < target;
            if (smaller) lo = mid + 1; else hi = mid;
            show(smaller ? 'نیمهٔ چپ، شامل خانهٔ میانی، از بازهٔ جست‌وجو کنار می‌رود.' : 'خانهٔ میانی و نیمهٔ راست از بازهٔ جست‌وجو کنار می‌روند.', smaller ? 5 : 6,
                {muted: Array.from({length: n}, (_, i) => i).filter(i => i < lo || i >= hi), detail: `Active interval: [${lo}, ${hi})`});
        }
    }
    show(result < 0 ? 'مقدار هدف در آرایه وجود ندارد.' : `مقدار هدف در اندیس ${ltr(result)} پیدا شد.`, -1,
        {done: result < 0 ? [] : [result], result});
    return {frames, result, metrics};
}

export function traceMemory(id, input) {
    if (!memoryAlgorithms[id]) throw new Error('Unknown memory algorithm');
    const n = input.length, {frames, emit} = traceBuilder(true);
    // Abstract fixed-width slots, including indices, length, sum and references.
    // Input storage and the single scalar output are reported separately.
    const fixed = id === 'table' ? 5 : id === 'buffer' ? 4 : 3;
    let allocated = 0, peak = fixed, total = 0, read = 0;
    const scratch = id === 'table' ? Array.from({length: n}, () => Array(n).fill(null)) : Array(n).fill(null);
    function show(caption, line, active = []) {
        peak = Math.max(peak, fixed + allocated);
        const table = id === 'table' && allocated;
        const state = table ? {values: scratch, active} : {values: id === 'buffer' && allocated ? scratch : input, active};
        emit(table ? 'matrix' : 'array', caption, line, {...state,
            metrics: {'Input cells': n, 'Fixed slots': fixed, 'Scratch cells': allocated, 'Live auxiliary': fixed + allocated, 'Peak auxiliary': peak, ...(id === 'sum' ? {'Elements read': read} : {})},
            memory: {fixed, allocated, peak, input: n}, detail: `Running sum: ${total}`,
        });
    }
    show('آرایهٔ ورودی از قبل ذخیره شده است؛ فقط حافظهٔ اضافهٔ زنده را می‌شماریم.', -1);
    if (id === 'sum') {
        for (let i = 0; i < n; i++) {total += input[i]; read++; show(`خانهٔ ${ltr(`A[${i}]`)} را می‌خوانیم و از همان متغیرهای مجموع و اندیس دوباره استفاده می‌کنیم.`, 2, [i]);}
    } else if (id === 'buffer') {
        allocated = n; show(`هر ${ltr(n)} خانهٔ بافر موقت را تخصیص می‌دهیم. خانه‌های پرنشده هم حافظه اشغال می‌کنند.`, 0);
        for (let i = 0; i < n; i++) {scratch[i] = input[i]; show(`مقدار ${ltr(`A[${i}]`)} را در ${ltr(`scratch[${i}]`)} کپی می‌کنیم.`, 2, [i]);}
        for (let i = 0; i < n; i++) {total += scratch[i]; show(`مقدار ${ltr(`scratch[${i}]`)} را به مجموع جاری اضافه می‌کنیم.`, 5, [i]);}
        allocated = 0; show('بافر را آزاد می‌کنیم. حافظهٔ زنده کم می‌شود، اما اوج مصرف تغییر نمی‌کند.', 6);
    } else {
        allocated = n * n; show(`یک جدول موقتِ ${ltr(`${n} × ${n}`)} خانه‌ای تخصیص می‌دهیم.`, 0);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
            scratch[i][j] = input[i] + input[j];
            show(`خانهٔ جدول را با رابطهٔ ${ltr(`scratch[${i}][${j}] = A[${i}] + A[${j}]`)} پر می‌کنیم.`, 3, [i * n + j]);
        }
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
            total += scratch[i][j]; show(`مقدار ${ltr(`scratch[${i}][${j}]`)} را به مجموع جاری اضافه می‌کنیم.`, 4, [i * n + j]);
        }
        allocated = 0; show('جدول موقت را آزاد می‌کنیم؛ مقدار اوج حافظه همچنان ثبت می‌ماند.', 5);
    }
    show(`مقدار نهاییِ ${ltr(total)} را برمی‌گردانیم. فضای ورودی و خروجی جدا از فضای کمکی حساب می‌شود.`, memoryAlgorithms[id].code.length - 1);
    return {frames, result: total, peak};
}

export function traceLoop(id, n) {
    const series = id === 'series';
    const rowSizes = series ? Array.from({length: Math.floor(Math.log2(n)) + 1}, (_, i) => 2 ** i) : Array(n).fill(Math.floor(n / 2));
    const columns = series ? n : Math.floor(n / 2);
    const values = rowSizes.map(size => Array.from({length: columns}, (_, j) => j >= size ? '—' : '·'));
    const {frames, emit} = traceBuilder(true);
    let count = 0;
    const show = (caption, line, active = []) => emit('matrix', caption, line, {values, active, metrics: {'N': n, 'Body executions': count}});
    show('هر خانهٔ قابل استفاده، یک بار اجرای بدنهٔ حلقهٔ داخلی را نشان می‌دهد.', 0);
    for (let i = 0; i < rowSizes.length; i++) {
        const iterations = rowSizes[i];
        for (let j = 0; j < iterations; j++) {
            values[i][j] = '✓'; count++;
            show(`در سطر ${ltr(i + 1)}، خانهٔ ${ltr(j + 1)} از ${ltr(iterations)} را می‌بینیم. شمار کل اجراها تا اینجا ${ltr(count)} است.`, 3, [i * columns + j]);
        }
    }
    show(series ? `مجموع اجراها: ${ltr(`${rowSizes.join(' + ')} = ${count}`)}. این تعداد حداقل ${ltr('N')} و کمتر از ${ltr('2N')} است.` : `تعداد اجرای بدنه برابر است با ${ltr(`${n} × ⌊${n}/2⌋ = ${count}`)}.`, series ? 5 : 4);
    return {frames, result: count};
}

export function makeGraph(n, shape = 'path', {density = 0.4, seed = 1337} = {}) {
    const vertices = Array.from({length: n}, (_, i) => String.fromCharCode(65 + i)), edges = [];
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2 ** 32;
    };
    if (shape === 'random') {
        const candidates = [];
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) candidates.push([vertices[i], vertices[j], 1]);
        // A fixed shuffled order makes density changes add/remove edges without
        // rearranging the whole sample; New graph changes the seed explicitly.
        for (let i = candidates.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        }
        edges.push(...candidates.slice(0, Math.round(Math.max(0, Math.min(1, density)) * candidates.length)));
    } else if (shape === 'tree') {
        const children = Array.from({length: n}, () => []), positions = {};
        for (let i = 1; i < n; i++) {
            const parent = Math.floor(random() * i);
            edges.push([vertices[parent], vertices[i], 1]);
            children[parent].push(i);
        }
        const leaves = children.filter(list => !list.length).length;
        let leaf = 0, depth = 0;
        const place = (i, level) => {
            const xs = children[i].map(child => place(child, level + 1));
            const x = xs.length ? (xs[0] + xs.at(-1)) / 2 : 50 + 620 * (leaf++ + 0.5) / leaves;
            positions[vertices[i]] = [x, 40 + level * 70];
            depth = Math.max(depth, level);
            return x;
        };
        if (n) place(0, 0);
        return {vertices, edges, directed: false, positions, height: Math.max(246, 80 + depth * 70)};
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        if (shape === 'complete' || (shape === 'star' && i === 0) ||
            (shape === 'path' && j === i + 1) || (shape === 'disconnected' && j === i + 1 && j !== Math.floor(n / 2))) {
            edges.push([vertices[i], vertices[j], 1]);
        }
    }
    return {vertices, edges, directed: false};
}

export function traceBfs(graph) {
    const {frames, emit} = traceBuilder(true), adjacency = new Map(graph.vertices.map(v => [v, []]));
    graph.edges.forEach(([u, v], i) => {adjacency.get(u).push({v, i}); adjacency.get(v).push({v: u, i});});
    const seen = new Set(), queue = [], done = [];
    const possibleEdges = graph.vertices.length * (graph.vertices.length - 1) / 2;
    const density = possibleEdges ? Math.round(1000 * graph.edges.length / possibleEdges) / 10 : 0;
    let scanned = 0, outer = 0, processed = 0, head = 0;
    const show = (caption, line, state = {}) => emit('graph', caption, line, {graph, done, ...state,
        detail: `Queue: ${queue.slice(head).join(', ') || 'empty'}`,
        metrics: {'V': graph.vertices.length, 'E': graph.edges.length, 'Density (%)': density, 'Outer checks': outer, 'Dequeued': processed, 'Neighbor checks': scanned},
    });
    show('از لیست مجاورت استفاده می‌کنیم؛ هر یال بدون‌جهت در دو لیست دیده می‌شود.', 0);
    for (const start of graph.vertices) {
        outer++; show(`رأس ${ltr(start)} را در حلقهٔ بیرونی بررسی می‌کنیم.`, 2, {active: [start]});
        if (seen.has(start)) continue;
        seen.add(start); queue.push(start); show(`پیمایش مؤلفه‌ای تازه را از ${ltr(start)} آغاز می‌کنیم و رأس را هنگام ورود به صف علامت می‌زنیم.`, 3, {active: [start]});
        head = 0;
        while (head < queue.length) {
            const u = queue[head++]; processed++; done.push(u);
            show(`رأس ${ltr(u)} را از صف خارج می‌کنیم و لیست همسایه‌هایش را می‌خوانیم.`, 5, {active: [u]});
            for (const {v, i} of adjacency.get(u)) {
                scanned++; show(`از رأس ${ltr(u)}، همسایهٔ ${ltr(v)} را بررسی می‌کنیم.`, 7, {active: [u, v], edge: i});
                if (!seen.has(v)) {seen.add(v); queue.push(v); show(`رأس ${ltr(v)} تازه کشف شد؛ آن را علامت می‌زنیم و یک بار وارد صف می‌کنیم.`, 8, {active: [v], edge: i});}
            }
        }
        queue.length = 0;
    }
    show(`همهٔ مؤلفه‌ها پیمایش شدند: ${ltr(processed)} خروج از صف و ${ltr(scanned)} بررسی همسایه، یعنی ${ltr('2E')}.`, -1);
    return {frames, result: {visited: processed, scanned, outer}};
}
