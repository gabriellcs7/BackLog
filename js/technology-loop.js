/* Pausa por interação, preferência de movimento e quando a seção sai da tela. */
(() => {
    'use strict';
    const section = document.querySelector('.project-tech-logos');
    const toggle = document.getElementById('technology-loop-toggle');
    if (!section || !toggle) return;
    const group = section.querySelector('.project-logo-group');
    const track = section.querySelector('.project-logo-track');
    const copy = group.cloneNode(true);
    copy.classList.add('project-logo-copy');
    copy.setAttribute('aria-hidden', 'true');
    copy.removeAttribute('aria-label');
    track.append(copy);
    let paused = false,
        visible = false;
    const motion = window.BacklogMotion || matchMedia('(prefers-reduced-motion: reduce)');
    function size() {
        section.style.setProperty('--technology-width', section.clientWidth + 'px');
    }
    function render() {
        const reduced = motion.matches;
        section.classList.toggle('is-static', reduced);
        section.dataset.logoPlaying = String(!reduced && !paused && visible && !document.hidden);
        toggle.hidden = reduced;
        toggle.setAttribute('aria-pressed', String(paused));
        const text = paused ? 'Resume animation' : 'Pause animation';
        toggle.textContent = window.BacklogI18n?.t(text) || text;
    }
    size();
    section.classList.add('has-loop');
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
        paused = !paused;
        render();
    });
    motion.addEventListener('change', render);
    document.addEventListener('visibilitychange', render);
    window.addEventListener('backlog-language-change', render);
    if (typeof ResizeObserver === 'function') new ResizeObserver(size).observe(section);
    else window.addEventListener('resize', size);
    if (typeof IntersectionObserver === 'function')
        new IntersectionObserver((entries) => {
            visible = entries[0].isIntersecting;
            render();
        }).observe(section);
    else visible = true;
    render();
})();
