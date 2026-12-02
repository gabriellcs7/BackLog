/* Selecionar, arrastar ou colar uma foto usa o mesmo recorte e rascunho do perfil. */
(() => {
    'use strict';
    const input = document.getElementById('profile-photo'),
        api = window.BacklogProfileSocial,
        ui = window.BacklogUI;
    if (!input || !api || !ui) return;
    const el = ui.element,
        t = (s) => window.BacklogI18n?.t(s) || s,
        field = input.parentElement;
    input.classList.add('avatar-upload-input');
    field.classList.add('avatar-upload-field');
    const zone = el('button', 'avatar-upload-dropzone');
    zone.type = 'button';
    zone.setAttribute('aria-label', 'Choose or drop a profile photo');
    const graphic = el('span', 'avatar-upload-icon'),
        copy = el('span', 'avatar-upload-copy');
    graphic.setAttribute('aria-hidden', 'true');
    graphic.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m-4 4 4-4 4 4M4 15v5h16v-5"/></svg>';
    const heading = el('strong', '', 'Drop your photo here'),
        hint = el('small', '', 'or choose a file'),
        types = el('span', 'avatar-upload-types', 'JPG, PNG or WebP · up to 5 MB'),
        layers = el('span', 'avatar-upload-layers');
    layers.setAttribute('aria-hidden', 'true');
    layers.append(el('span'), el('span'));
    copy.append(heading, hint, types);
    const file = el('span', 'avatar-upload-file');
    file.hidden = true;
    file.dataset.noTranslate = '';
    zone.append(layers, graphic, copy);
    field.append(zone, file);
    zone.addEventListener('click', (event) => {
        event.preventDefault();
        input.click();
    });
    let dragDepth = 0;
    function leave() {
        dragDepth = 0;
        zone.classList.remove('is-dragging');
    }
    function receive(files) {
        leave();
        if (files.length !== 1) {
            document.getElementById('edit-profile-feedback').textContent = t(
                'Choose one profile photo at a time.'
            );
            return;
        }
        api.acceptPhoto(files[0]);
    }
    zone.addEventListener('dragenter', (event) => {
        event.preventDefault();
        dragDepth++;
        zone.classList.add('is-dragging');
    });
    zone.addEventListener('dragover', (event) => {
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    });
    zone.addEventListener('dragleave', (event) => {
        event.preventDefault();
        dragDepth = Math.max(0, dragDepth - 1);
        if (!dragDepth) zone.classList.remove('is-dragging');
    });
    zone.addEventListener('drop', (event) => {
        event.preventDefault();
        receive([...event.dataTransfer.files]);
    });
    zone.addEventListener('paste', (event) => {
        const files = [...(event.clipboardData?.files || [])];
        if (files.length) {
            event.preventDefault();
            receive(files);
        }
    });
    window.addEventListener('backlog-photo-stage', (event) => {
        if (event.detail.status === 'reset') {
            file.hidden = true;
            file.textContent = '';
            zone.classList.remove('has-photo');
            graphic.querySelector('img')?.remove();
            heading.textContent = 'Drop your photo here';
            hint.textContent = 'or choose a file';
            leave();
            return;
        }
        if (event.detail.status === 'ready') {
            zone.classList.add('has-photo');
            heading.textContent = 'Photo ready for your profile';
            hint.textContent = 'Choose another photo';
            const preview = document.getElementById('photo-preview');
            function thumbnail() {
                const source = preview?.querySelector('img');
                if (!source) return;
                graphic.querySelector('img')?.remove();
                const img = el('img');
                img.src = source.src;
                img.alt = '';
                graphic.append(img);
            }
            thumbnail();
            if (preview) {
                const observer = new MutationObserver(() => {
                    thumbnail();
                    observer.disconnect();
                });
                observer.observe(preview, { childList: true, subtree: true });
                setTimeout(() => observer.disconnect(), 1500);
            }
            file.hidden = false;
            file.textContent =
                event.detail.name +
                ' · ' +
                new Intl.NumberFormat(window.BacklogI18n?.locale || 'en', {
                    maximumFractionDigits: 1,
                }).format(event.detail.size / 1024) +
                ' KB';
        }
    });
    document.getElementById('profile-dialog').addEventListener('close', leave);
})();
