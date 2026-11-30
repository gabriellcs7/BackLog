/* Shared like control: state feedback without decorative particles. */
(() => {
    'use strict';
    window.BacklogLikeEffects = {
        render(button, liked, count, label) {
            liked = Boolean(liked);
            button.dataset.likeState = String(liked);
            button.classList.add('like-burst-control');
            const heart = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            heart.setAttribute('viewBox', '0 0 24 24');
            heart.setAttribute('aria-hidden', 'true');
            heart.setAttribute('fill', liked ? 'currentColor' : 'none');
            heart.setAttribute('stroke', 'currentColor');
            heart.setAttribute('stroke-width', '1.5');
            heart.classList.add('like-burst-heart');
            const path = document.createElementNS(heart.namespaceURI, 'path');
            path.setAttribute(
                'd',
                'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z'
            );
            heart.append(path);
            const text = document.createElement('span');
            text.textContent =
                (liked ? 'Liked' : 'Like') + ' · ' + Number(count || 0).toLocaleString('en');
            button.replaceChildren(heart, text);
            button.setAttribute(
                'aria-label',
                (liked ? 'Unlike' : 'Like') + ' ' + label + ', ' + Number(count || 0) + ' likes'
            );
        },
    };
})();
