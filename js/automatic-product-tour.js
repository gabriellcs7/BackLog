/* The server grants one automatic tour per new account, even across tabs/devices. */
(() => {
    'use strict';
    const account = window.BacklogAccount;
    const tour = window.BacklogTour;
    if (!account || !tour || !account.claimAutomaticTour) return;
    const attempted = new Set();
    const seen = new Set();
    const manualRuns = new Set();
    const key = (owner) => 'backlog:automatic-tour:v1:' + owner;
    let pendingOwner = null,
        timer = 0;
    function remember(owner) {
        seen.add(owner);
        try {
            localStorage.setItem(key(owner), 'started');
        } catch {}
    }
    function known(owner) {
        if (seen.has(owner)) return true;
        try {
            return localStorage.getItem(key(owner)) === 'started';
        } catch {
            return false;
        }
    }
    function available() {
        return (
            !document.hidden &&
            !account.loading &&
            !account.error &&
            !document.querySelector('dialog[open], #auth-submit:disabled') &&
            tour.canStart()
        );
    }
    function beginPending() {
        if (!pendingOwner) return;
        if (account.user?.id !== pendingOwner) {
            pendingOwner = null;
            return;
        }
        if (!available()) return;
        if (tour.start({ owner: pendingOwner, automatic: true })) pendingOwner = null;
    }
    async function check() {
        timer = 0;
        if (pendingOwner) {
            beginPending();
            return;
        }
        const owner = account.user?.id;
        if (
            !owner ||
            !account.automaticTourEligible ||
            known(owner) ||
            attempted.has(owner) ||
            (tour.active ? tour.automatic : !available())
        )
            return;
        attempted.add(owner);
        try {
            const manual = tour.active && !tour.automatic;
            const claimed = await account.claimAutomaticTour();
            if (account.user?.id !== owner) return;
            // A false response also means another tab/device already consumed the tour.
            remember(owner);
            if (claimed && !manual && !manualRuns.has(owner)) {
                pendingOwner = owner;
                beginPending();
            }
        } catch {
            // Never block signup/login or fall back to a repeated local-only tour.
            // A later page load can retry a failed request; no polling or retry loop.
        }
    }
    function schedule() {
        if (timer) return;
        timer = setTimeout(check, 120);
    }
    new MutationObserver(() => {
        if (pendingOwner || (account.automaticTourEligible && !attempted.has(account.user?.id)))
            schedule();
    }).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['open', 'disabled'],
    });
    window.addEventListener('backlog-tour-start', ({ detail }) => {
        const owner = detail?.owner;
        if (
            detail?.automatic ||
            !owner ||
            owner !== account.user?.id ||
            !account.automaticTourEligible
        )
            return;
        manualRuns.add(owner);
        pendingOwner = null;
        remember(owner);
        if (!attempted.has(owner)) {
            attempted.add(owner);
            account.claimAutomaticTour().catch(() => {});
        }
    });
    window.addEventListener('backlog-account-change', schedule);
    document.addEventListener('visibilitychange', schedule);
    window.addEventListener('pageshow', schedule);
    account.ready.then(schedule);
})();
