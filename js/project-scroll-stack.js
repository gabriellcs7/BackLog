/* Empilhamento leve, sem capturar a roda do mouse ou criar uma rolagem interna. */
(() => {
    'use strict';
    const section = document.querySelector('.project-feature-stack');
    if (!section) return;
    const cards = [...section.querySelectorAll('.project-card')];
    const motion = window.BacklogMotion || matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true,
        frame = 0;
    function reset() {
        for (const card of cards) {
            card.style.removeProperty('--feature-scale');
            card.style.removeProperty('--feature-brightness');
        }
    }
    function draw() {
        frame = 0;
        if (!visible || section.dataset.stacking !== 'true') return;
        cards.forEach((card, index) => {
            const next = cards[index + 1];
            const covered = next
                ? Math.max(
                      0,
                      Math.min(
                          1,
                          (card.getBoundingClientRect().top +
                              card.offsetHeight -
                              next.getBoundingClientRect().top) /
                              card.offsetHeight
                      )
                  )
                : 0;
            card.style.setProperty('--feature-scale', String(1 - covered * 0.05));
            card.style.setProperty('--feature-brightness', String(1 - covered * 0.2));
        });
    }
    function schedule() {
        if (!frame && visible) frame = requestAnimationFrame(draw);
    }
    function layout() {
        section.dataset.stacking = String(!motion.matches);
        if (!motion.matches) {
            const fits = cards.every(
                (card) =>
                    card.offsetHeight + parseFloat(getComputedStyle(card).top) + 24 <= innerHeight
            );
            section.dataset.stacking = String(fits);
        }
        if (section.dataset.stacking !== 'true') reset();
        schedule();
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', layout);
    window.addEventListener('backlog-language-change', layout);
    motion.addEventListener('change', layout);
    if (typeof ResizeObserver === 'function') {
        const observer = new ResizeObserver(layout);
        for (const card of cards) observer.observe(card);
    }
    if (typeof IntersectionObserver === 'function')
        new IntersectionObserver(
            (entries) => {
                visible = entries[0].isIntersecting;
                if (visible) schedule();
            },
            { rootMargin: '100px' }
        ).observe(section);
    layout();
})();
