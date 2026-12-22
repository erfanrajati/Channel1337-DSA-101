import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {timeAlgorithms, makeValues, traceTime, traceMemory, traceLoop, makeGraph, traceBfs} from '../src/assets/js/analysis/engine.js';
import {renderers} from '../src/assets/js/visuals/renderers.js';
import '../src/assets/js/algorithms/sorting.js';
import '../src/assets/js/algorithms/searching.js';
import '../src/assets/js/algorithms/analysis.js';
import '../src/assets/js/algorithms/arrays-and-lists.js';
import '../src/assets/js/algorithms/stacks-and-queues.js';
import '../src/assets/js/algorithms/recursion.js';
import '../src/assets/js/algorithms/hashing.js';
import '../src/assets/js/algorithms/trees.js';
import '../src/assets/js/algorithms/heaps.js';
import '../src/assets/js/algorithms/graphs.js';
import {demos} from '../src/assets/js/core/registry.js';

test('Linear search distinguishes first, last and absent targets at the same N', () => {
    for (const n of [1, 2, 7, 16, 64]) {
        const values = makeValues(n, 'sorted');
        assert.equal(traceTime('linear', values, 1).metrics.comparisons, 1);
        assert.equal(traceTime('linear', values, n).metrics.comparisons, n);
        const absent = traceTime('linear', values, n + 1);
        assert.equal(absent.metrics.comparisons, n);
        assert.equal(absent.result, -1);
    }
});

test('Binary search finds each sorted key within its logarithmic comparison bound', () => {
    for (const n of [1, 2, 3, 8, 15, 64]) {
        const values = makeValues(n, 'sorted');
        for (let key = 0; key <= n + 1; key++) {
            const trace = traceTime('binary', values, key);
            assert.equal(trace.result, values.indexOf(key));
            assert.ok(trace.metrics.comparisons <= Math.floor(Math.log2(n)) + 1);
        }
    }
    assert.throws(() => traceTime('binary', [2, 1], 1), /sorted input/);
});

test('Both insertion sorts preserve inputs and sort duplicates and negative keys', () => {
    for (const values of [[], [3], [3, -2, 3, 0, -2], makeValues(12, 'mixed')]) {
        const before = values.slice();
        for (const id of ['insertion', 'binaryInsertion']) {
            assert.deepEqual(traceTime(id, values).result, [...values].sort((a, b) => a - b));
        }
        assert.deepEqual(values, before);
    }
});

test('Linked binary insertion reduces comparisons but still traverses a quadratic number of links', () => {
    for (const n of [8, 16, 32, 64]) {
        const sorted = makeValues(n, 'sorted'), triangular = n * (n - 1) / 2;
        const linear = traceTime('insertion', sorted, undefined, {collect: false}).metrics;
        const binary = traceTime('binaryInsertion', sorted, undefined, {collect: false}).metrics;
        assert.equal(linear.comparisons, triangular);
        for (const m of [linear, binary]) {
            assert.equal(m.nextReads, triangular + n);
            assert.equal(m.linkUpdates, 4 * n);
            assert.equal(m.writes, undefined);
        }
        assert.ok(binary.comparisons < linear.comparisons);
        assert.ok(binary.comparisons <= n * Math.ceil(Math.log2(n)));
        assert.equal(traceTime('insertion', makeValues(n), undefined, {collect: false}).metrics.comparisons, n - 1);
    }
});

test('Every insertion frame preserves each node and its original value exactly once', () => {
    for (const input of [[3, 1, 2], [3, -2, 3, 0, -2], makeValues(12, 'mixed')]) {
        for (const id of ['insertion', 'binaryInsertion']) {
            const {frames} = traceTime(id, input);
            const walk = (frame, head) => {
                const seen = new Set(), order = [];
                for (let cur = head; cur !== null; cur = frame.nodes[cur].next) {
                    assert.ok(!seen.has(cur), 'No pointer cycle');
                    seen.add(cur); order.push(cur);
                }
                return order;
            };
            for (const frame of frames) {
                assert.deepEqual(frame.nodes.map(node => node.value), input, 'Values never change at fixed node addresses');
                const sorted = walk(frame, frame.sortedHead), remaining = walk(frame, frame.remainingHead);
                const partition = [...sorted, ...remaining, ...(frame.keyId === null ? [] : [frame.keyId])];
                assert.deepEqual([...partition].sort((a, b) => a - b), input.map((_, i) => i));
                assert.equal(new Set(partition).size, input.length);
                const sortedValues = sorted.map(i => input[i]);
                assert.deepEqual(sortedValues, [...sortedValues].sort((a, b) => a - b));
                const svgIds = [...renderers[frame.kind](frame).matchAll(/data-node-id="(\d+)"/g)].map(match => Number(match[1]));
                assert.deepEqual(svgIds.sort((a, b) => a - b), input.map((_, i) => i), 'Every node is drawn once');
                if (frame.compare) {
                    assert.equal(frame.compare[1], frame.keyId);
                    assert.ok(sorted.includes(frame.compare[0]));
                    assert.notEqual(frame.compare[0], frame.compare[1]);
                }
            }
            const last = frames.at(-1), order = walk(last, last.sortedHead);
            assert.deepEqual(order, input.map((_, i) => i).sort((a, b) => input[a] - input[b] || a - b), 'Equal keys retain their original node order');
            assert.ok(frames.some(frame => frame.phase === 'detach'));
            assert.ok(frames.some(frame => frame.phase === 'link-key'));
            assert.ok(frames.some(frame => frame.phase === 'attach'));
        }
    }
});

test('Nested loops match rectangular and geometric sums, including non-powers of two', () => {
    for (let n = 2; n <= 12; n++) {
        assert.equal(traceLoop('rectangle', n).result, n * Math.floor(n / 2));
        const count = traceLoop('series', n).result;
        assert.equal(count, 2 ** (Math.floor(Math.log2(n)) + 1) - 1);
        assert.ok(n <= count && count < 2 * n);
    }
});

test('Random graph density selects an exact, reproducible subset of simple edges', () => {
    for (const n of [2, 6, 10]) for (const seed of [1337, 1338, 2026]) {
        const possible = n * (n - 1) / 2;
        let previous = [];
        for (const density of [0, 0.1, 0.4, 0.7, 1]) {
            const graph = makeGraph(n, 'random', {density, seed});
            assert.equal(graph.edges.length, Math.round(density * possible));
            assert.deepEqual(graph, makeGraph(n, 'random', {density, seed}));
            assert.deepEqual(graph.edges.slice(0, previous.length), previous);
            const pairs = new Set();
            for (const [u, v] of graph.edges) {
                assert.ok(graph.vertices.includes(u) && graph.vertices.includes(v));
                assert.notEqual(u, v);
                pairs.add([u, v].sort().join('-'));
            }
            assert.equal(pairs.size, graph.edges.length);
            previous = graph.edges;
        }
    }
    assert.notDeepEqual(makeGraph(10, 'random', {seed: 1337}).edges, makeGraph(10, 'random', {seed: 1338}).edges);
});

test('Generated trees stay connected and acyclic, with a bounded hierarchical layout', () => {
    for (let n = 2; n <= 10; n++) for (const seed of [1, 1337, 1338, 2026]) {
        const graph = makeGraph(n, 'tree', {seed});
        assert.equal(graph.edges.length, n - 1);
        const reached = new Set([graph.vertices[0]]);
        for (const [parent, child] of graph.edges) {
            assert.ok(reached.has(parent));
            assert.ok(!reached.has(child));
            reached.add(child);
            assert.ok(graph.positions[parent][1] < graph.positions[child][1]);
        }
        assert.equal(reached.size, n);
        for (const [x, y] of Object.values(graph.positions)) {
            assert.ok(x >= 18 && x <= 702);
            assert.ok(y >= 18 && y <= graph.height - 18);
        }
    }
});

test('A complete BFS counts all vertices and exactly two adjacency entries per edge', () => {
    for (const n of [2, 6, 10]) for (const shape of ['path', 'star', 'complete', 'disconnected', 'random', 'tree']) {
        const graph = makeGraph(n, shape), {result, frames} = traceBfs(graph);
        assert.deepEqual(result, {visited: n, scanned: 2 * graph.edges.length, outer: n});
        assert.equal(frames.at(-1).detail, 'Queue: empty');
    }
});

test('Memory is peak live storage: freeing scratch does not erase the peak', () => {
    for (const n of [2, 6, 12]) {
        const values = makeValues(n, 'sorted'), sum = n * (n + 1) / 2;
        for (const id of ['sum', 'buffer', 'table']) {
            const trace = traceMemory(id, values), last = trace.frames.at(-1);
            const fixed = id === 'table' ? 5 : id === 'buffer' ? 4 : 3;
            const scratch = id === 'table' ? n * n : id === 'buffer' ? n : 0;
            assert.equal(trace.peak, fixed + scratch);
            assert.equal(trace.result, id === 'table' ? 2 * n * sum : sum);
            assert.equal(last.memory.allocated, 0);
            assert.equal(last.memory.peak, trace.peak);
            if (id === 'sum') assert.equal(last.metrics['Elements read'], n);
            const peakFrame = trace.frames.find(f => f.memory.allocated === scratch);
            assert.ok(peakFrame);
        }
    }
});

test('Every new teaching trace can be rendered by the shared SVG renderer', () => {
    const values = makeValues(6);
    const traces = [
        ...Object.keys(timeAlgorithms).map(id => traceTime(id, id === 'binary' ? [...values].reverse() : values, 9)),
        ...['sum', 'buffer', 'table'].map(id => traceMemory(id, values)),
        ...['rectangle', 'series'].map(id => traceLoop(id, 6)),
        traceBfs(makeGraph(6, 'disconnected')),
        traceBfs(makeGraph(6, 'random', {density: 0})),
        traceBfs(makeGraph(10, 'random', {density: 1})),
        traceBfs(makeGraph(10, 'tree')),
    ];
    for (const trace of traces) for (const frame of trace.frames) assert.match(renderers[frame.kind](frame), /^<svg\b/);
});

test('All chapter lesson links resolve, including the unchanged amortized-array link', () => {
    const ids = new Set(demos.map(d => d.id));
    for (const name of readdirSync(new URL('../src/chapters/', import.meta.url))) {
        const source = readFileSync(new URL(`../src/chapters/${name}`, import.meta.url), 'utf8');
        for (const [, list] of source.matchAll(/data-algorithms="([^"]+)"/g)) for (const id of list.split(' ')) {
            assert.ok(ids.has(id), `${name}: unknown demo ${id}`);
        }
    }
});
