const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const num = value => String(value);
const dataText = v => v === null || v === undefined ? '·' : num(v);
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const token = v => '<bdi dir="ltr">' + esc(v) + '</bdi>';
const icon = name => `<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
const set = values => new Set(values);
const sequence = n => Array.from({length:n}, (_, i) => i);

export { $, $$, num, dataText, esc, token, icon, set, sequence };
