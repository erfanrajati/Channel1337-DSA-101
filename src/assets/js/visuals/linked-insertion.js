import {esc} from '../core/utils.js';

let diagramId = 0;

export function linkedInsertionDiagram(frame) {
    const {nodes, sortedHead, remainingHead, keyId} = frame;
    const chain = head => {
        const order = [], seen = new Set();
        for (let id = head; id !== null && nodes[id] && !seen.has(id); id = nodes[id].next) {
            seen.add(id); order.push(id);
        }
        return order;
    };
    const sorted = chain(sortedHead), remaining = chain(remainingHead);
    const longest = Math.max(sorted.length, remaining.length), width = Math.max(720, 72 + 76 * longest);
    const arrow = `insertion-arrow-${++diagramId}`, coords = new Map();
    sorted.forEach((id, i) => coords.set(id, {x: 65 + i * 76, y: 75}));
    remaining.forEach((id, i) => coords.set(id, {x: 65 + i * 76, y: 285}));
    if (keyId !== null) {
        const successor = coords.get(nodes[keyId].next);
        coords.set(keyId, {x: successor ? successor.x : Math.min(width - 70, 65 + sorted.length * 76), y: 180});
    }
    const text = (x, y, value, cls = 'index', anchor = 'middle') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}" dominant-baseline="middle">${esc(value)}</text>`;
    const headName = head => head === null ? 'null' : `n${head}`;
    let drawing = text(24, 22, `Sorted head: ${headName(sortedHead)} · ${sorted.length} nodes`, 'index', 'start') +
        text(24, 240, `Remaining head: ${headName(remainingHead)} · ${remaining.length} nodes`, 'index', 'start');
    for (const [id, point] of coords) {
        const nextId = nodes[id].next, target = coords.get(nextId);
        if (!target) continue;
        const active = frame.traversed?.[0] === id && frame.traversed?.[1] === nextId;
        const path = id === keyId
            ? `M ${point.x} ${point.y - 24} C ${point.x} 122 ${target.x} 122 ${target.x} ${target.y + 25}`
            : `M ${point.x + 27} ${point.y} L ${target.x - 29} ${target.y}`;
        drawing += `<path data-link-from="${id}" data-link-to="${nextId}" d="${path}" class="edge ${active ? 'edge-active' : ''}" marker-end="url(#${arrow})"/>`;
    }
    for (const [id, {x, y}] of coords) {
        const state = frame.active?.includes(id) ? 'active' : sorted.includes(id) ? 'done' : '';
        drawing += `<g data-node-id="${id}" data-node-value="${esc(nodes[id].value)}"><rect class="tile ${state}" x="${x - 26}" y="${y - 23}" width="52" height="46" rx="8"/>` +
            text(x, y - 5, nodes[id].value, 'value') + text(x, y + 13, `n${id}`, 'index node-identity') + '</g>';
    }
    if (!sorted.length) drawing += text(65, 75, '∅', 'value');
    if (!remaining.length) drawing += text(65, 285, '∅', 'value');
    if (keyId !== null) drawing += text(coords.get(keyId).x, 218, 'Detached node', 'index');
    return `<svg class="linked-insertion-diagram" viewBox="0 0 ${width} 330" ${longest > 10 ? `style="min-width:${width}px;max-height:none"` : ''} lang="en" direction="ltr" role="img" aria-label="Linked-list insertion: stable node identities, sorted list, remaining input, and detached node" xmlns="http://www.w3.org/2000/svg"><defs><marker id="${arrow}" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#62738b"/></marker></defs>${drawing}</svg>`;
}
