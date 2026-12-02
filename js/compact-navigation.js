/* A barra se compacta sem deslocar o conteúdo ou esconder os controles. */
(() => {
    'use strict';
    const header = document.querySelector('.site-header');
    if (!header || !header.querySelector('.navbar')) return;
    header.classList.add('resizable-header');
    let compact = false,
        scheduled = false;
    function update() {
        scheduled = false;
        const next = window.scrollY > (compact ? 48 : 112);
        if (next === compact) return;
        compact = next;
        header.classList.toggle('is-compact', compact);
    }
    window.addEventListener(
        'scroll',
        () => {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(update);
        },
        { passive: true }
    );
    window.addEventListener('pageshow', update);
    update();
})();
