/* Prévias de perfis públicos; os links mantêm a navegação normal para o perfil. */
(() => {
    'use strict';
    const ui = window.BacklogUI,
        api = window.BacklogCommunity,
        account = window.BacklogAccount;
    if (!ui || !api || !account) return;
    const el = ui.element,
        t = (text) => window.BacklogI18n?.t(text) || text;
    const panel = el('section', 'player-preview');
    panel.id = 'player-preview';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Player preview');
    const native = typeof panel.showPopover === 'function';
    if (native) panel.setAttribute('popover', 'manual');
    document.body.append(panel);
    const profileURL = new URL(ui.href('view/profile.html'));
    let active = null,
        identity = null,
        version = 0,
        openTimer,
        closeTimer,
        current = null,
        touchPreview = null,
        restoringFocus = false;
    const metadata = new Map();
    function playerLink(target) {
        const link = target instanceof Element ? target.closest('a[href]') : null;
        if (!link || panel.contains(link)) return null;
        try {
            const url = new URL(link.href),
                id = url.searchParams.get('id');
            return url.origin === profileURL.origin &&
                url.pathname === profileURL.pathname &&
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id || '')
                ? { link, id }
                : null;
        } catch {
            return null;
        }
    }
    function position() {
        if (!active || panel.hidden) return;
        if (!active.isConnected || !active.getClientRects().length) {
            hide();
            return;
        }
        const anchor = active.getBoundingClientRect();
        panel.style.width = Math.min(330, innerWidth - 24) + 'px';
        panel.style.maxHeight = Math.max(140, innerHeight - 24) + 'px';
        panel.style.left =
            Math.max(12, Math.min(innerWidth - panel.offsetWidth - 12, anchor.left)) + 'px';
        panel.style.top =
            Math.max(
                12,
                Math.min(
                    innerHeight - panel.offsetHeight - 12,
                    anchor.bottom + 10 + panel.offsetHeight <= innerHeight - 12
                        ? anchor.bottom + 10
                        : anchor.top - panel.offsetHeight - 10
                )
            ) + 'px';
    }
    function hide() {
        clearTimeout(openTimer);
        clearTimeout(closeTimer);
        ++version;
        if (native && panel.matches(':popover-open')) panel.hidePopover();
        panel.hidden = true;
        active = null;
        identity = null;
        current = null;
    }
    function scheduleHide() {
        clearTimeout(closeTimer);
        closeTimer = setTimeout(() => {
            if (
                !panel.matches(':hover') &&
                !panel.contains(document.activeElement) &&
                active !== document.activeElement
            )
                hide();
        }, 220);
    }
    function showPanel() {
        (
            active.closest('dialog[open]') ||
            (native && active.closest('[popover]:popover-open')) ||
            document.body
        ).append(panel);
        panel.hidden = false;
        if (native && !panel.matches(':popover-open')) panel.showPopover();
        position();
    }
    function metric(value, label) {
        const node = el('span');
        node.append(
            el('strong', '', Number(value).toLocaleString(window.BacklogI18n?.locale || 'en')),
            document.createTextNode(' ' + t(label))
        );
        return node;
    }
    function render() {
        if (!current || !active) return;
        const focused = panel.contains(document.activeElement) ? document.activeElement : null;
        const focusClass = focused?.matches('.player-preview-follow,.player-preview-name')
            ? '.' +
              (focused.classList.contains('player-preview-follow')
                  ? 'player-preview-follow'
                  : 'player-preview-name')
            : focused?.matches('.player-preview-actions a')
              ? '.player-preview-actions a'
              : null;
        const { profile, social, metrics } = current;
        panel.replaceChildren();
        const bannerGame = ui.game(profile.banner_game_id);
        if (bannerGame?.banner) {
            const banner = el('div', 'player-preview-banner'),
                image = el('img');
            image.src = ui.href('imagens/' + bannerGame.banner);
            image.alt = '';
            image.style.objectPosition = bannerGame.bannerPosition || 'center';
            banner.append(image);
            panel.append(banner);
        }
        const info = el('div', 'player-preview-info');
        const avatar = ui.avatar(profile, 'community-avatar player-preview-avatar');
        if (bannerGame?.banner) avatar.classList.add('has-banner');
        const name = el('a', 'player-preview-name', profile.display_name);
        name.href = active.href;
        info.append(avatar, name);
        if (profile.bio) info.append(el('p', 'player-preview-bio', profile.bio));
        const counts = el('div', 'player-preview-counts');
        if (metrics?.logged_games != null)
            counts.append(metric(metrics.logged_games, 'Games logged'));
        if (social?.follower_count != null)
            counts.append(metric(social.follower_count, 'Followers'));
        if (counts.childNodes.length) info.append(counts);
        const actions = el('div', 'player-preview-actions');
        const visit = el('a', 'social-button', t('View profile'));
        visit.href = active.href;
        actions.append(visit);
        if (profile.id !== account.user?.id && social) {
            const follow = el(
                'button',
                'social-button player-preview-follow',
                t(
                    !account.user
                        ? 'Sign in to follow'
                        : social.is_following
                          ? 'Following ✓'
                          : 'Follow'
                )
            );
            follow.type = 'button';
            follow.disabled = account.loading || Boolean(current.followPending);
            follow.setAttribute('aria-pressed', String(Boolean(social.is_following)));
            const feedback = el('p', 'player-preview-feedback');
            feedback.setAttribute('role', 'status');
            follow.addEventListener('click', async () => {
                if (!current || current.followPending) return;
                if (!account.user) {
                    location.href = ui.href('view/profile.html#account');
                    return;
                }
                const ticket = version,
                    id = identity,
                    owner = account.user.id;
                follow.disabled = true;
                current.followPending = true;
                try {
                    const next = !social.is_following;
                    await api.follow(id, next);
                    window.dispatchEvent(
                        new CustomEvent('backlog-follow-change', { detail: { id } })
                    );
                    if (ticket !== version || account.user?.id !== owner) return;
                    social.is_following = next;
                    if (social.follower_count != null)
                        social.follower_count = Math.max(
                            0,
                            Number(social.follower_count) + (next ? 1 : -1)
                        );
                    current.followPending = false;
                    render();
                    panel.querySelector('.player-preview-follow')?.focus({ preventScroll: true });
                } catch {
                    if (ticket === version && account.user?.id === owner)
                        panel.querySelector('.player-preview-feedback').textContent = t(
                            'Could not update follow status. Please try again.'
                        );
                } finally {
                    follow.disabled = false;
                    if (ticket === version && current) {
                        current.followPending = false;
                        const control = panel.querySelector('.player-preview-follow');
                        if (control) control.disabled = account.loading;
                    }
                }
            });
            actions.append(follow);
            info.append(actions, feedback);
        } else info.append(actions);
        panel.append(info);
        position();
        if (focusClass) panel.querySelector(focusClass)?.focus({ preventScroll: true });
    }
    async function show(target) {
        clearTimeout(openTimer);
        clearTimeout(closeTimer);
        if (active === target.link && !panel.hidden) return;
        hide();
        active = target.link;
        identity = target.id;
        const ticket = version;
        panel.replaceChildren(el('p', 'player-preview-loading', t('Loading profile…')));
        showPanel();
        try {
            const cached = metadata.get(identity);
            const profile =
                cached && Date.now() - cached.time < 60000
                    ? cached.profile
                    : await api.profilePreview(identity);
            if (ticket !== version || !active?.isConnected) return;
            if (!profile) throw new Error('Profile not found.');
            if (metadata.size >= 40) metadata.delete(metadata.keys().next().value);
            metadata.set(identity, { profile, time: Date.now() });
            current = { profile };
            render();
            const results = await Promise.allSettled([
                api.social(identity),
                api.metrics(identity, new Date().getFullYear()),
            ]);
            if (ticket !== version || !active?.isConnected) return;
            current.social = results[0].status === 'fulfilled' ? results[0].value : null;
            current.metrics = results[1].status === 'fulfilled' ? results[1].value : null;
            render();
        } catch {
            if (ticket !== version) return;
            const info = el('div', 'player-preview-info'),
                visit = el('a', 'social-button', t('View profile'));
            visit.href = active.href;
            info.append(
                el('p', 'player-preview-feedback', t('Could not load this profile.')),
                visit
            );
            panel.replaceChildren(info);
            position();
        }
    }
    document.addEventListener('pointerover', (event) => {
        if (event.pointerType === 'touch') return;
        if (panel.contains(event.target)) {
            clearTimeout(closeTimer);
            return;
        }
        const target = playerLink(event.target);
        if (!target) return;
        if (target.link.contains(event.relatedTarget)) return;
        clearTimeout(openTimer);
        openTimer = setTimeout(() => show(target), 180);
    });
    document.addEventListener('pointerout', (event) => {
        const target = playerLink(event.target);
        if (target && !target.link.contains(event.relatedTarget)) {
            clearTimeout(openTimer);
            scheduleHide();
        }
    });
    panel.addEventListener('pointerleave', scheduleHide);
    panel.addEventListener('pointerenter', () => clearTimeout(closeTimer));
    document.addEventListener('focusin', (event) => {
        if (restoringFocus) return;
        if (panel.contains(event.target)) return;
        const target = playerLink(event.target);
        if (target) show(target);
        else hide();
    });
    document.addEventListener('click', (event) => {
        const firstTouch = touchPreview;
        touchPreview = null;
        if (
            !matchMedia('(hover: none)').matches ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
        )
            return;
        const target = playerLink(event.target);
        if (target && (firstTouch === target.link || active !== target.link || panel.hidden)) {
            event.preventDefault();
            show(target);
        }
    });
    document.addEventListener('pointerdown', (event) => {
        const target = playerLink(event.target);
        touchPreview =
            event.pointerType === 'touch' && target && (active !== target.link || panel.hidden)
                ? target.link
                : null;
        if (!panel.contains(event.target) && !active?.contains(event.target)) hide();
    });
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || panel.hidden) return;
        event.preventDefault();
        const trigger = active;
        hide();
        restoringFocus = true;
        trigger?.focus({ preventScroll: true });
        restoringFocus = false;
    });
    window.addEventListener(
        'scroll',
        (event) => {
            if (!panel.contains(event.target)) hide();
        },
        { passive: true, capture: true }
    );
    window.addEventListener('resize', position);
    window.addEventListener('backlog-account-change', () => {
        metadata.clear();
        hide();
    });
    window.addEventListener('backlog-language-change', render);
    if (typeof ResizeObserver === 'function') new ResizeObserver(position).observe(panel);
})();
