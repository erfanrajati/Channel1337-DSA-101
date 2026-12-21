const demos = [];
function demo(chapter, id, title, type, run, options = {}) {
    demos.push({chapter, id, title, type, run, ...options});
}

function recorder() {
    const frames = [];
    function step(kind, caption, state = {}) {
        frames.push(JSON.parse(JSON.stringify({kind, caption, ...state})));
    }
    return {frames, step};
}

export { demos, demo, recorder };
