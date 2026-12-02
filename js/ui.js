/* Elementos seguros para perfis, listas e reviews sociais. */
(() => {
    const element = (tag, className = '', text) => {
        const node = document.createElement(tag);
        node.className = className;
        if (text !== undefined) {
            const format = window.BacklogReviewText;
            if (format?.isSpoiler(text)) {
                node.textContent =
                    window.BacklogI18n?.t('This review contains spoilers.') ||
                    'This review contains spoilers.';
                node.classList.add('spoiler-preview');
            } else
                node.textContent =
                    format && String(text).startsWith(format.marker)
                        ? format.plain(text)
                        : String(text);
        }
        return node;
    };
    const base = new URL('../', document.currentScript.src);
    const href = (path) => new URL(path, base).href;
    const game = (id) => window.BacklogGames.find((game) => game.id === id);
    function gameCard(id) {
        const item = game(id);
        if (!item) return element('span');
        const a = element('a', 'library-card');
        a.href = href('view/game.html?id=' + encodeURIComponent(id));
        const art = element('div', 'library-art'),
            img = element('img');
        img.src = href('imagens/capas/' + item.cover);
        img.alt = '';
        img.loading = 'lazy';
        art.append(img);
        a.append(art, element('h3', '', item.title));
        return a;
    }
    function profileLink(profile) {
        const a = element('a', 'player-link', profile?.display_name || 'Player');
        a.href = href('view/profile.html?id=' + encodeURIComponent(profile.id));
        return a;
    }
    function avatar(profile, className = 'community-avatar') {
        const node = element(
            'span',
            className,
            (profile?.display_name || 'Player').slice(0, 1).toUpperCase()
        );
        node.setAttribute('aria-hidden', 'true');
        let src = null;
        if (profile?.id === 'local' && /^data:image\/webp;base64,/.test(profile.avatar_local || ''))
            src = profile.avatar_local;
        else if (
            profile?.avatar_path &&
            new RegExp('^' + profile.id + '/[0-9a-f-]+\\.webp$').test(profile.avatar_path) &&
            window.BacklogConfig?.supabaseUrl
        )
            src =
                window.BacklogConfig.supabaseUrl.replace(/\/$/, '') +
                '/storage/v1/object/public/avatars/' +
                profile.avatar_path;
        if (src) {
            const img = element('img');
            img.src = src;
            img.alt = '';
            img.loading = 'lazy';
            img.addEventListener('error', () => img.remove(), { once: true });
            node.append(img);
        }
        return node;
    }
    function loadingCards(label = 'Loading…', count = 3) {
        const group = element('div', 'loading-card-group');
        group.setAttribute('role', 'status');
        group.setAttribute('aria-label', label);
        group.append(element('span', 'visually-hidden', label));
        for (let i = 0; i < count; i++) {
            const card = element('div', 'loading-card');
            card.setAttribute('aria-hidden', 'true');
            const art = element('span', 'loading-card-art'),
                copy = element('span', 'loading-card-copy');
            copy.append(
                element('span', 'loading-card-line'),
                element('span', 'loading-card-line loading-card-line-short'),
                element('span', 'loading-card-line')
            );
            card.append(art, copy);
            group.append(card);
        }
        return group;
    }
    const saveAnimations = new WeakMap();
    function buttonState(button) {
        saveAnimations.get(button)?.();
        const originalBusy = button.getAttribute('aria-busy');
        const content = element('span', 'save-state-content');
        content.dataset.noTranslate = '';
        content.setAttribute('aria-hidden', 'true');
        button.style.setProperty('--save-state-color', getComputedStyle(button).color);
        const original = element('span', 'save-state-original');
        original.append(...button.childNodes);
        button.append(original, content);
        button.classList.add('stateful-save');
        let timer;
        function clear() {
            clearTimeout(timer);
            button.removeAttribute('data-save-state');
            button.classList.remove('stateful-save');
            button.style.removeProperty('--save-state-color');
            if (originalBusy === null) button.removeAttribute('aria-busy');
            else button.setAttribute('aria-busy', originalBusy);
            original.replaceWith(...original.childNodes);
            content.remove();
            window.removeEventListener('backlog-language-change', label);
            saveAnimations.delete(button);
        }
        function label() {
            const text = button.dataset.saveState === 'success' ? 'Saved' : 'Saving…';
            content.textContent = window.BacklogI18n?.t(text) || text;
        }
        button.dataset.saveState = 'saving';
        button.setAttribute('aria-busy', 'true');
        window.addEventListener('backlog-language-change', label);
        label();
        saveAnimations.set(button, clear);
        return {
            success() {
                if (saveAnimations.get(button) !== clear) return;
                if (button.dataset.saveState === 'success') return;
                button.dataset.saveState = 'success';
                button.setAttribute('aria-busy', 'false');
                label();
                timer = setTimeout(clear, 1600);
                if (window.BacklogMotion && !window.BacklogMotion.matches)
                    return new Promise((resolve) => setTimeout(resolve, 550));
            },
            clear,
        };
    }
    async function action(button, feedback, task) {
        if (button.disabled) return;
        const save = button.closest(
            '#profile-form, #profile-banner-form, #favorites-form, #list-form'
        )
            ? buttonState(button)
            : null;
        button.disabled = true;
        feedback.textContent = '';
        try {
            const result = await task(save?.success);
            save?.success();
            return result;
        } catch (error) {
            save?.clear();
            feedback.textContent = error.message || 'Something went wrong. Please try again.';
        } finally {
            button.disabled = false;
        }
    }
    function reviewOrdinal(number) {
        const suffix = new Intl.PluralRules('en', { type: 'ordinal' }).select(Number(number));
        return number + { one: 'st', two: 'nd', few: 'rd', other: 'th' }[suffix] + ' review';
    }
    function reviewHref(key, value) {
        return href('view/review.html?' + new URLSearchParams({ [key]: value }));
    }
    function ratingStars(rating, gameId) {
        const stars = element('span', 'game-rating-stars', '★★★★★');
        stars.setAttribute('role', 'img');
        stars.setAttribute('aria-label', rating + ' out of 5 stars');
        stars.title = rating + ' / 5';
        stars.style.setProperty('--rating-fill', Number(rating) * 20 + '%');
        window.BacklogRatingThemes?.apply(stars, gameId, rating);
        return stars;
    }

    // A navegação usa sempre a identidade da conta local, nunca a do perfil visitado.
    const navProfile = document.querySelector('#navigation a[href$="profile.html"]');
    const account = window.BacklogAccount;
    function updateNavAvatar() {
        if (!navProfile || !account) return;
        navProfile.querySelector('.nav-profile-avatar')?.remove();
        navProfile.classList.add('nav-profile-link');
        navProfile.prepend(avatar(account.getState().profile, 'nav-profile-avatar'));
    }
    updateNavAvatar();
    account?.ready.then(updateNavAvatar);
    window.addEventListener('backlog-account-change', updateNavAvatar);

    window.BacklogUI = {
        loadingCards,
        element,
        game,
        gameCard,
        ratingStars,
        profileLink,
        avatar,
        href,
        reviewHref,
        action,
        buttonState,
        reviewOrdinal,
        date: (value) =>
            new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(value)),
    };
})();
