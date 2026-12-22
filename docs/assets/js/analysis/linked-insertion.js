const ltr = value => '\u2066' + value + '\u2069';

export const linkedInsertionAlgorithms = {
    insertion: {title: 'Linked-List Insertion Sort · Linear Search', bound: 'O(n²)', structure: 'linked', code: [
        'sorted = null; remaining = input_head',
        'while remaining != null:',
        '    key = remaining; remaining = key.next; key.next = null',
        '    prev = null; cur = sorted',
        '    while cur != null and cur.value <= key.value:',
        '        prev = cur; cur = cur.next',
        '    key.next = cur',
        '    if prev == null: sorted = key',
        '    else: prev.next = key',
    ]},
    binaryInsertion: {title: 'Linked-List Insertion Sort · Binary Search', bound: 'O(n²)', structure: 'linked', code: [
        'sorted = null; size = 0; remaining = input_head',
        'while remaining != null:',
        '    key = remaining; remaining = key.next; key.next = null',
        '    first = sorted; length = size; prev = null',
        '    while length > 0:',
        '        half = floor(length / 2); mid = first',
        '        repeat half times: mid = mid.next',
        '        if mid.value <= key.value:',
        '            prev = mid; first = mid.next',
        '            length = length - half - 1',
        '        else: length = half',
        '    key.next = first',
        '    if prev == null: sorted = key',
        '    else: prev.next = key',
        '    size = size + 1',
    ]},
};

// Node IDs are simulated addresses, not ranks in the sorted list. Searching
// follows next references; it never indexes into an array of sorted positions.
export function traceLinkedInsertion(id, values, {collect = true} = {}) {
    const binary = id === 'binaryInsertion';
    const nodes = values.map((value, i) => ({id: i, value, next: i + 1 < values.length ? i + 1 : null}));
    const metrics = {comparisons: 0, nextReads: 0, linkUpdates: 0}, frames = [];
    let sortedHead = null, remainingHead = nodes.length ? 0 : null, keyId = null, sortedSize = 0;
    const show = (caption, line, phase, state = {}) => {
        if (collect) frames.push(JSON.parse(JSON.stringify({kind: 'linkedInsertion', caption, captionLang: 'fa',
            line, phase, nodes, sortedHead, remainingHead, keyId, sortedSize, metrics, ...state})));
    };
    const next = node => {metrics.nextReads++; return nodes[node].next;};
    show('هر گره یک شناسهٔ ثابت دارد. مقدارهای گره‌ها تغییر نمی‌کنند؛ فقط پیوندها عوض می‌شوند.', 0, 'start');
    while (remainingHead !== null) {
        keyId = remainingHead;
        remainingHead = next(keyId); metrics.linkUpdates++;
        nodes[keyId].next = null; metrics.linkUpdates++;
        show(`گرهٔ ${ltr(`n${keyId}`)} با مقدار ${ltr(nodes[keyId].value)} را از ورودی جدا می‌کنیم. این گره فقط یک بار در تصویر حضور دارد.`, 2, 'detach', {active: [keyId]});
        let prev = null, cur = sortedHead;
        if (binary) {
            let first = sortedHead, length = sortedSize;
            while (length > 0) {
                const half = Math.floor(length / 2);
                let mid = first;
                show(`برای رسیدن به وسطِ بازه، باید ${ltr(half)} پیوند را دنبال کنیم؛ دسترسی مستقیم به گرهٔ میانی نداریم.`, 5, 'locate', {active: [first, keyId], detail: `Search range length: ${length} · Midpoint hops: ${half}`});
                for (let hop = 0; hop < half; hop++) {
                    const from = mid; mid = next(mid);
                    show('برای نزدیک شدن به گرهٔ میانی، یک پیوند بعدی را می‌خوانیم.', 6, 'walk', {active: [mid, keyId], traversed: [from, mid]});
                }
                metrics.comparisons++;
                show(`مقدار ${ltr(nodes[mid].value)} در گرهٔ میانی را با مقدار ${ltr(nodes[keyId].value)} در گرهٔ جداشده مقایسه می‌کنیم.`, 7, 'compare', {active: [mid, keyId], compare: [mid, keyId]});
                if (nodes[mid].value <= nodes[keyId].value) {
                    prev = mid; first = next(mid); length -= half + 1;
                    show('جای درج پس از گرهٔ میانی است؛ جست‌وجو را در نیمهٔ راست ادامه می‌دهیم.', 8, 'narrow', {active: [mid, keyId]});
                } else {
                    length = half;
                    show('جست‌وجو را در نیمهٔ چپ ادامه می‌دهیم؛ برای یافتن وسطِ تازه باز هم پیمایش لازم است.', 10, 'narrow', {active: [mid, keyId]});
                }
            }
            cur = first;
        } else {
            while (cur !== null) {
                metrics.comparisons++;
                show(`مقدار ${ltr(nodes[cur].value)} را با مقدار ${ltr(nodes[keyId].value)} در گرهٔ جداشده مقایسه می‌کنیم.`, 4, 'compare', {active: [cur, keyId], compare: [cur, keyId]});
                if (nodes[cur].value > nodes[keyId].value) break;
                prev = cur; cur = next(cur);
                show('از ابتدای بخش مرتب، یک پیوند جلو می‌رویم تا جای درج را پیدا کنیم.', 5, 'walk', {active: [cur, keyId], traversed: [prev, cur]});
            }
        }
        nodes[keyId].next = cur; metrics.linkUpdates++;
        const placed = keyId;
        show('ابتدا پیوندِ گرهٔ جداشده را به جانشینش وصل می‌کنیم؛ مقدار هیچ گره‌ای کپی نمی‌شود.', binary ? 11 : 6, 'link-key',
            {active: [keyId, cur], detail: `Key: n${keyId} · Previous: ${prev === null ? 'HEAD' : `n${prev}`} · Next: ${cur === null ? 'null' : `n${cur}`}`});
        if (prev === null) sortedHead = keyId; else nodes[prev].next = keyId;
        metrics.linkUpdates++;
        keyId = null; sortedSize++;
        show('سپس پیوندِ گرهٔ قبلی یا سرِ لیست را به گرهٔ تازه وصل می‌کنیم. درج با تغییر پیوندها کامل شد.', binary ? (prev === null ? 12 : 13) : (prev === null ? 7 : 8), 'attach', {active: [placed]});
    }
    const result = [];
    for (let cur = sortedHead; cur !== null; cur = nodes[cur].next) result.push(nodes[cur].value);
    show('لیست مرتب شد. همهٔ گره‌های ورودی با همان شناسه و مقدار اولیه حفظ شده‌اند.', -1, 'complete', {result});
    return {frames, result, metrics};
}
