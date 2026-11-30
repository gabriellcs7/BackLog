/* The three most liked reviews remain still and appear only once. */
(() => {
    'use strict';
    const root = document.querySelector('#popular-reviews');
    if (!root) return;
    function clear() {
        root.replaceChildren();
    }
    function render(reviews, createCard) {
        clear();
        const unique = [...new Map(reviews.map((review) => [review.id, review])).values()].slice(
            0,
            3
        );
        for (const review of unique) {
            const card = createCard(review);
            if (card) root.append(card);
        }
    }
    window.BacklogReviewWall = { render, clear };
})();
