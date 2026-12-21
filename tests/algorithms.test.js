import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/assets/js/algorithms/sorting.js';
import '../src/assets/js/algorithms/searching.js';
import '../src/assets/js/algorithms/analysis.js';
import '../src/assets/js/algorithms/arrays-and-lists.js';
import '../src/assets/js/algorithms/stacks-and-queues.js';
import '../src/assets/js/algorithms/recursion.js';
import '../src/assets/js/algorithms/hashing.js';
import '../src/assets/js/algorithms/trees.js';
import '../src/assets/js/algorithms/heaps.js';
import { graphInput, presets } from '../src/assets/js/algorithms/graphs.js';
import { demos, recorder } from '../src/assets/js/core/registry.js';
import { renderers } from '../src/assets/js/visuals/renderers.js';
import { diagrams } from '../src/assets/js/data/diagrams.js';

function defaultInput(demo) {
    const sample = demo.sample || (presets[demo.type] ?? '8, 3, 10, 4, 7, 2, 6');
    if (['graph','directed','weighted','weightedDirected'].includes(demo.type)) {
        const graph = graphInput(sample, demo.type);
        return {graph, source: graph.vertices[0], target: graph.vertices.at(-1)};
    }
    if (demo.type === 'text') return {text: sample};
    return {values: sample.split(/[\s,،;]+/).filter(Boolean).map(Number), key: demo.key ?? 7};
}
function trace(demo, input = defaultInput(demo)) {
    const {frames, step} = recorder();
    demo.run(input, step);
    assert.ok(frames.length, 'At least one frame is required');
    return frames;
}
test('Demo identifiers are unique', () => {
    assert.equal(new Set(demos.map(d => d.id)).size, demos.length);
    assert.deepEqual([...new Set(demos.map(d => d.chapter))].sort((a,b)=>a-b), [1,2,3,4,5,6,7,8,9,10]);
});
for (const demo of demos) {
    test(`${demo.id}: default input and SVG frames`, () => {
        for (const frame of trace(demo)) {
            assert.ok(renderers[frame.kind], `Renderer exists for ${frame.kind}`);
            assert.match(renderers[frame.kind](frame), /^<svg\b/);
        }
    });
}
for (const [name, data] of Object.entries(diagrams)) {
    test(`Atlas: ${name}`, () => assert.match(renderers[data.kind](data), /^<svg\b/));
}
for (const id of ['insertion','selection','bubble','shell','merge','quick','hoare','quick3','heap','counting','radix','bucket']) {
    test(`${id}: handles duplicates and negative integers`, () => {
        const values = [5, -2, 5, 0, 3, -1];
        const result = trace(demos.find(d => d.id === id), {values}).at(-1).result;
        assert.deepEqual(result, [-2,-1,0,3,5,5]);
    });
}
