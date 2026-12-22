// Keep the existing player and its current frame when changing presentation size.
export function enableFullscreen(host, button) {
    let dialog = null, placeholder = null, pending = false;

    const update = active => {
        const wasActive = host.classList.contains('is-fullscreen');
        host.classList.toggle('is-fullscreen', active);
        button.textContent = active ? 'Exit fullscreen' : 'Fullscreen';
        button.setAttribute('aria-pressed', String(active));
        if (wasActive && !active) button.focus({preventScroll: true});
    };
    const restore = () => {
        placeholder.replaceWith(host);
        placeholder = null;
        dialog.remove(); dialog = null;
        update(false);
    };
    const openDialog = () => {
        // A modal also supports fullscreen-sized playback on browsers without
        // the Fullscreen API, with native focus trapping and Escape handling.
        placeholder = document.createElement('div');
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.style.height = `${host.getBoundingClientRect().height}px`;
        host.before(placeholder);
        dialog = document.createElement('dialog');
        dialog.className = 'analysis-fullscreen-dialog';
        dialog.lang = 'en'; dialog.dir = 'ltr';
        dialog.setAttribute('aria-label', 'Algorithm visualization');
        placeholder.after(dialog);
        dialog.append(host);
        dialog.addEventListener('close', restore, {once: true});
        update(true);
        try {dialog.showModal();}
        catch (error) {restore(); throw error;}
    };
    const close = async () => {
        if (dialog?.open) dialog.close();
        if (document.fullscreenElement === host) await document.exitFullscreen();
    };
    document.addEventListener('fullscreenchange', () => update(document.fullscreenElement === host || !!dialog?.open));
    button.addEventListener('click', async () => {
        if (pending) return;
        pending = true; button.disabled = true;
        try {
            if (document.fullscreenElement === host || dialog?.open) {
                await close();
                return;
            }
            if (document.fullscreenEnabled && host.requestFullscreen) {
                try {
                    await host.requestFullscreen();
                    if (host.closest('.chapter')?.hidden) await close();
                    return;
                } catch {
                    // Embedded previews can deny native fullscreen.
                }
            }
            if (!host.closest('.chapter')?.hidden) openDialog();
        } finally {
            pending = false; button.disabled = false;
            if (host.classList.contains('is-fullscreen')) button.focus({preventScroll: true});
        }
    });
    return close;
}
