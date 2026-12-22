import {esc} from '../core/utils.js';
import {analysisMath} from './math-markup.js';
import {enableFullscreen} from './fullscreen.js';
import {renderers} from '../visuals/renderers.js';
import {timeAlgorithms, memoryAlgorithms, exampleAlgorithms, makeValues, searchTarget, traceTime, traceMemory, traceLoop, makeGraph, traceBfs} from './engine.js';

const find = (root, name) => root.querySelector(`[data-${name}]`);
const number = n => Number(n).toLocaleString('en-US');

class AnalysisPlayer {
    constructor(host, label) {
        this.host = host;
        this.cursor = 0;
        this.timer = null;
        host.classList.add('analysis-player');
        host.innerHTML = `
            <div class="analysis-player-toolbar"><span class="analysis-player-title" data-player-title></span><button type="button" class="plain analysis-fullscreen-button" data-fullscreen aria-pressed="false">Fullscreen</button></div>
            <div class="analysis-metrics" data-metrics></div>
            <div class="analysis-execution">
                <div class="analysis-stage">
                    <div class="analysis-legend"><span><i class="analysis-dot current"></i>Current</span><span><i class="analysis-dot settled"></i>Processed / sorted</span></div>
                    <div class="analysis-graphic" data-graphic></div>
                    <div class="analysis-memory" data-memory hidden></div>
                </div>
                <div class="analysis-code-wrap"><span class="analysis-code-label">Pseudocode</span><pre class="analysis-code" data-code aria-label="${esc(label)} pseudocode"></pre></div>
            </div>
            <div class="analysis-playback">
                <button type="button" class="plain" data-reset>Reset</button>
                <button type="button" class="plain" data-prev>Previous</button>
                <button type="button" class="primary" data-play>Play</button>
                <button type="button" class="plain" data-next>Next</button>
                <label>Speed <select data-speed aria-label="${esc(label)} playback speed"><option value="1000">Slow</option><option value="450" selected>Normal</option><option value="90">Fast</option></select></label>
                <span class="analysis-step" data-step></span>
                <label class="analysis-timeline">Timeline <input type="range" min="0" value="0" data-timeline aria-label="${esc(label)} timeline"></label>
            </div>`;
        this.closeFullscreen = enableFullscreen(host, find(host, 'fullscreen'));
        find(host, 'reset').addEventListener('click', () => this.move(0));
        find(host, 'prev').addEventListener('click', () => this.move(this.cursor - 1));
        find(host, 'next').addEventListener('click', () => this.move(this.cursor + 1));
        find(host, 'play').addEventListener('click', () => this.toggle());
        find(host, 'timeline').addEventListener('input', e => this.move(Number(e.target.value)));
        find(host, 'speed').addEventListener('change', () => {if (this.timer) {this.pause(); this.toggle();}});
    }
    load(trace, model, memory = false) {
        this.pause(); this.frames = trace.frames; this.cursor = 0; this.memory = memory;
        find(this.host, 'player-title').textContent = model.title;
        find(this.host, 'code').innerHTML = model.code.map((line, i) => `<span data-code-line="${i}"><b aria-hidden="true">${i + 1}</b><code>${esc(line)}</code></span>`).join('');
        this.draw();
    }
    pause() {
        clearInterval(this.timer); this.timer = null;
        find(this.host, 'play').textContent = 'Play';
    }
    toggle() {
        if (this.timer) return this.pause();
        if (!this.frames || this.frames.length < 2) return;
        if (this.cursor === this.frames.length - 1) this.cursor = 0;
        find(this.host, 'play').textContent = 'Pause';
        this.draw();
        this.timer = setInterval(() => {
            this.cursor++; this.draw();
            if (this.cursor === this.frames.length - 1) this.pause();
        }, Number(find(this.host, 'speed').value));
    }
    move(cursor) {
        this.pause(); this.cursor = Math.max(0, Math.min(this.frames.length - 1, cursor)); this.draw();
    }
    draw() {
        const f = this.frames[this.cursor], host = this.host;
        let metrics = {...f.metrics};
        if (f.kind === 'linkedInsertion') {
            const {comparisons, nextReads, linkUpdates} = metrics;
            metrics = {'Key comparisons': comparisons, 'Next reads': nextReads, 'Link updates': linkUpdates, 'Counted work': comparisons + nextReads + linkUpdates};
        } else if (!this.memory && 'comparisons' in metrics) {
            const {comparisons, writes, shifts} = metrics;
            delete metrics.comparisons; delete metrics.writes; delete metrics.shifts;
            if (!Object.keys(metrics).length) Object.assign(metrics, {'Key comparisons': comparisons, 'Array writes': writes, 'Shifts': shifts, 'Comparisons + writes': comparisons + writes});
        } else {delete metrics.comparisons; delete metrics.writes; delete metrics.shifts;}
        find(host, 'metrics').innerHTML = Object.entries(metrics).map(([label, value]) => `<div><span>${esc(label)}</span><strong>${number(value)}</strong></div>`).join('');
        const graphic = find(host, 'graphic');
        graphic.innerHTML = renderers[f.kind](f);
        graphic.classList.toggle('analysis-many', f.kind === 'array' && f.values.length > 16);
        find(host, 'memory').hidden = !f.memory;
        if (f.memory) {
            const {fixed, allocated, peak} = f.memory;
            find(host, 'memory').innerHTML = `<div class="analysis-memory-track" aria-hidden="true"><i style="width:${100 * fixed / peak}%"></i><i style="width:${100 * allocated / peak}%"></i></div>`;
        }
        for (const line of host.querySelectorAll('[data-code-line]')) {
            const active = Number(line.dataset.codeLine) === f.line;
            line.classList.toggle('is-current', active);
            if (active) line.setAttribute('aria-current', 'step'); else line.removeAttribute('aria-current');
            if (active) {
                const panel = line.closest('.analysis-code-wrap');
                const row = line.getBoundingClientRect(), box = panel.getBoundingClientRect();
                if (row.top < box.top || row.bottom > box.bottom) panel.scrollTop += row.top - box.top - panel.clientHeight / 2;
            }
        }
        const timeline = find(host, 'timeline');
        timeline.max = this.frames.length - 1; timeline.value = this.cursor;
        timeline.setAttribute('aria-valuetext', `Step ${this.cursor + 1} of ${this.frames.length}`);
        find(host, 'step').textContent = `Step ${number(this.cursor + 1)} / ${number(this.frames.length)}`;
        find(host, 'prev').disabled = this.cursor === 0;
        find(host, 'next').disabled = this.cursor === this.frames.length - 1;
    }
}

function growthTable(n, order, position) {
    const sizes = [Math.max(1, Math.floor(n / 2)), n, n * 2];
    return `<table><caption>Total work</caption><thead><tr><th scope="col">Algorithm</th>${sizes.map(size => `<th scope="col">${analysisMath.inputSize} = ${size}</th>`).join('')}</tr></thead><tbody>${Object.entries(timeAlgorithms).map(([id, model]) => {
        const rows = sizes.map(size => {
            const search = id === 'linear' || id === 'binary';
            const {metrics: m} = traceTime(id, makeValues(size, search ? 'sorted' : order), searchTarget(size, position), {collect: false});
            return `<td>${number(m.comparisons + (m.nextReads || 0) + (m.linkUpdates || 0))}<small>${number(m.comparisons)} comparisons${search ? '' : ` · ${number(m.nextReads)} next reads · ${number(m.linkUpdates)} links`}</small></td>`;
        });
        return `<tr><th scope="row">${esc(model.title)}</th>${rows.join('')}</tr>`;
    }).join('')}</tbody></table>`;
}

function initializeWorkbench(host, players) {
    host.innerHTML = `
        <div class="analysis-workbench-head"><h2>Algorithm Analysis</h2><span class="analysis-live-badge">STEP BY STEP</span></div>
        <div class="analysis-modes" role="group" aria-label="Complexity mode"><button type="button" data-mode="time" aria-pressed="true">Time Complexity</button><button type="button" data-mode="memory" aria-pressed="false">Memory Complexity</button></div>
        <div class="analysis-inputs">
            <label class="analysis-algorithm">Algorithm<select data-algorithm aria-label="Growth lab algorithm"></select></label>
            <label class="analysis-size">Input size <output data-size-output for="analysis-size">8</output><input id="analysis-size" data-size type="range" min="2" max="64" value="8" aria-label="Growth lab input size"></label>
            <label data-order-wrap>Input order<select data-order aria-label="Input order"><option value="reverse">Reverse sorted</option><option value="sorted">Already sorted</option><option value="mixed" selected>Shuffled (fixed seed)</option></select></label>
            <label data-target-wrap>Search target<select data-target aria-label="Search target"><option value="absent">Absent</option><option value="first">First element</option><option value="middle">Middle element</option><option value="last">Last element</option></select></label>
        </div>
        <div data-player></div>
        <details class="analysis-growth" open><summary>Input growth ${analysisMath.growthSizes}</summary><div class="analysis-table-scroll" data-growth></div></details>`;
    const player = new AnalysisPlayer(find(host, 'player'), 'Growth lab'); players.push(player);
    let mode = 'time';
    const algorithm = find(host, 'algorithm'), size = find(host, 'size');
    function run() {
        const n = Number(size.value), id = algorithm.value, memory = mode === 'memory';
        const search = !memory && (id === 'linear' || id === 'binary');
        find(host, 'size-output').textContent = n;
        find(host, 'order-wrap').hidden = memory || search;
        find(host, 'target-wrap').hidden = memory || !search;
        find(host, 'growth').closest('details').hidden = memory;
        const values = makeValues(n, search || memory ? 'sorted' : find(host, 'order').value);
        player.load(memory ? traceMemory(id, values) : traceTime(id, values, searchTarget(n, find(host, 'target').value)), (memory ? memoryAlgorithms : timeAlgorithms)[id], memory);
        if (!memory) find(host, 'growth').innerHTML = growthTable(n, find(host, 'order').value, find(host, 'target').value);
    }
    function setMode(next, selected) {
        mode = next;
        for (const button of host.querySelectorAll('[data-mode]')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
        const models = mode === 'time' ? timeAlgorithms : memoryAlgorithms;
        algorithm.replaceChildren(...Object.entries(models).map(([id, model]) => new Option(model.title, id)));
        if (selected && models[selected]) algorithm.value = selected;
        size.max = mode === 'memory' ? 12 : 64;
        size.value = Math.min(Number(size.value), Number(size.max));
        run();
    }
    for (const button of host.querySelectorAll('[data-mode]')) button.addEventListener('click', () => setMode(button.dataset.mode));
    for (const control of host.querySelectorAll('.analysis-inputs select')) control.addEventListener('change', run);
    size.addEventListener('input', run);
    setMode('time');
    return (id, position) => {
        setMode(id in memoryAlgorithms ? 'memory' : 'time', id);
        if (position) {find(host, 'target').value = position; run();}
        host.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start'});
        algorithm.focus({preventScroll: true});
    };
}

function initializeExample(host, players) {
    const id = host.dataset.analysisExample, model = exampleAlgorithms[id];
    const graph = id === 'bfs';
    host.innerHTML = `<div class="analysis-example-head"><h4>${esc(model.title)}</h4><span class="analysis-bound">${analysisMath[id]}</span></div>
        <div class="analysis-inputs"><label> ${graph ? 'Vertices (V)' : 'Input size (N)'} <output data-n-output>6</output><input type="range" data-n min="2" max="${graph ? 10 : 12}" value="6" aria-label="${esc(model.title)} input size"></label>
        ${graph ? '<label>Graph shape<select data-shape aria-label="Graph shape"><option value="path">Path</option><option value="star">Star</option><option value="complete">Complete graph</option><option value="disconnected">Two components</option><option value="random">Random graph</option><option value="tree">Tree</option></select></label><label>Target density<output data-density-output>40%</output><input type="range" data-density min="0" max="100" value="40" aria-label="Graph density"></label><button type="button" class="plain analysis-new-graph" data-new-graph>New graph</button>' : ''}</div>
        <div data-player></div>`;
    const player = new AnalysisPlayer(find(host, 'player'), model.title); players.push(player);
    let graphSeed = 1337, randomDensity = 40;
    const run = () => {
        const n = Number(find(host, 'n').value); find(host, 'n-output').textContent = n;
        let trace;
        if (graph) {
            const shape = find(host, 'shape').value;
            const input = makeGraph(n, shape, {density: randomDensity / 100, seed: graphSeed});
            const density = find(host, 'density'), adjustable = shape === 'random';
            const actual = 100 * input.edges.length / (n * (n - 1) / 2);
            density.disabled = !adjustable;
            density.value = adjustable ? randomDensity : Math.round(actual);
            const displayed = adjustable ? randomDensity : Math.round(actual * 10) / 10;
            find(host, 'density-output').textContent = `${number(displayed)}%`;
            density.setAttribute('aria-valuetext', `${number(displayed)} percent`);
            find(host, 'new-graph').disabled = shape !== 'random' && shape !== 'tree';
            trace = traceBfs(input);
        } else trace = id === 'sum' ? traceMemory('sum', makeValues(n, 'sorted')) : traceLoop(id, n);
        player.load(trace, model, id === 'sum');
    };
    find(host, 'n').addEventListener('input', run);
    if (graph) {
        find(host, 'shape').addEventListener('change', run);
        find(host, 'density').addEventListener('input', event => {randomDensity = Number(event.target.value); run();});
        find(host, 'new-graph').addEventListener('click', () => {graphSeed++; run();});
    }
    run();
}

export function initAnalysisChapter() {
    const chapter = document.getElementById('chapter_1');
    if (!chapter) return;
    const players = [];
    const focus = initializeWorkbench(find(chapter, 'analysis-main'), players);
    for (const host of chapter.querySelectorAll('[data-analysis-example]')) initializeExample(host, players);
    for (const button of chapter.querySelectorAll('[data-focus-demo]')) button.addEventListener('click', () => focus(button.dataset.focusDemo, button.dataset.position));
    for (const button of chapter.querySelectorAll('[data-analysis-section]')) button.addEventListener('click', () => document.getElementById(button.dataset.analysisSection).scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}));
    const pause = () => players.forEach(player => player.pause());
    window.addEventListener('hashchange', () => {
        pause();
        for (const player of players) player.closeFullscreen();
    });
    document.addEventListener('visibilitychange', () => {if (document.hidden) pause();});
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            pause();
            for (const player of players) player.closeFullscreen();
        }
    });
}
