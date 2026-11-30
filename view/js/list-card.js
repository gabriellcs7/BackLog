/* List previews use real covers and link directly to the full list. */
(() => {
    'use strict';
    const ui = window.BacklogUI,
        { element: el } = ui;
    function listCard(list, profileId) {
        const card = el('article', 'game-list-card collection-list-card');
        const url = ui.href(
            'view/list.html?' + new URLSearchParams({ profile: profileId, id: list.id })
        );
        const games = list.gameIds.map(ui.game).filter(Boolean).slice(0, 6);
        const preview = el('a', 'collection-list-preview');
        preview.href = url;
        preview.setAttribute('aria-label', 'Open full list: ' + list.name);
        preview.style.setProperty('--preview-count', Math.max(1, games.length));
        for (const game of games) {
            const image = el('img');
            image.src = ui.href('imagens/capas/' + game.cover);
            image.alt = game.title;
            image.loading = 'lazy';
            image.width = 120;
            image.height = 160;
            preview.append(image);
        }
        if (!games.length) preview.append(el('span', 'social-small', 'No games yet.'));
        const title = el('a', 'collection-list-title', list.name);
        title.href = url;
        title.dataset.noTranslate = '';
        const meta = el(
            'p',
            'social-small',
            list.gameIds.length +
                (list.gameIds.length === 1 ? ' game' : ' games') +
                (list.is_ranked ? ' · Ranked' : '') +
                (list.is_public ? ' · Public' : ' · Private')
        );
        card.append(
            preview,
            title,
            meta,
            window.BacklogListProgress.create(list.gameIds, { compact: true })
        );
        if (list.tags?.length) card.append(window.BacklogListTags.chips(list.tags));
        if (list.description) {
            const description = el('p', 'collection-list-description', list.description);
            description.dataset.noTranslate = '';
            card.append(description);
        }
        return card;
    }
    window.BacklogListCard = listCard;
})();
