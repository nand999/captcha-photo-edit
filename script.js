/**
 * CAPTCHA Image Generator
 * Full-featured reCAPTCHA-style image editor
 */

(function () {
    'use strict';

    // ===== State =====
    const state = {
        image: null,
        gridSize: 3,
        gridGap: 2,
        headerColor: '#4285F4',
        selectedTiles: new Set(),
        zoom: 1,
        thumbPosition: 'right', // 'right', 'left', 'none'
    };

    // ===== DOM Elements =====
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const elements = {
        uploadZone: $('#uploadZone'),
        imageInput: $('#imageInput'),
        uploadPreview: $('#uploadPreview'),
        previewImg: $('#previewImg'),
        removeImage: $('#removeImage'),
        uploadContent: document.querySelector('.upload-content'),
        headerText: $('#headerText'),
        mainText: $('#mainText'),
        subText: $('#subText'),
        captchaHeaderText: $('#captchaHeaderText'),
        captchaMainText: $('#captchaMainText'),
        captchaSubText: $('#captchaSubText'),
        captchaHeader: $('#captchaHeader'),
        captchaGrid: $('#captchaGrid'),
        captchaCard: $('#captchaCard'),
        captchaWrapper: $('#captchaWrapper'),
        gridPlaceholder: $('#gridPlaceholder'),
        headerColor: $('#headerColor'),
        headerColorText: $('#headerColorText'),
        gridGap: $('#gridGap'),
        gridGapValue: $('#gridGapValue'),
        verifyText: $('#verifyText'),
        captchaVerifyBtn: $('#captchaVerifyBtn'),
        thumbnailImg: $('#thumbnailImg'),
        captchaThumbnail: $('#captchaThumbnail'),
        themeToggle: $('#themeToggle'),
        savePng: $('#savePng'),
        saveJpg: $('#saveJpg'),
        resetSelections: $('#resetSelections'),
        toast: $('#toast'),
        toastMessage: $('#toastMessage'),
        zoomIn: $('#zoomIn'),
        zoomOut: $('#zoomOut'),
        zoomLevel: $('#zoomLevel'),
        zoomFit: $('#zoomFit'),
    };

    // ===== Theme =====
    function initTheme() {
        const saved = localStorage.getItem('captcha-gen-theme') || 'dark';
        document.documentElement.setAttribute('data-theme', saved);
        updateThemeIcon(saved);
    }

    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('captcha-gen-theme', next);
        updateThemeIcon(next);
    }

    function updateThemeIcon(theme) {
        const sun = elements.themeToggle.querySelector('.icon-sun');
        const moon = elements.themeToggle.querySelector('.icon-moon');
        if (theme === 'dark') {
            sun.style.display = 'block';
            moon.style.display = 'none';
        } else {
            sun.style.display = 'none';
            moon.style.display = 'block';
        }
    }

    // ===== Image Upload =====
    function handleImageUpload(file) {
        if (!file || !file.type.startsWith('image/')) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            state.image = e.target.result;
            elements.previewImg.src = state.image;
            elements.uploadPreview.style.display = 'block';
            elements.uploadContent.style.display = 'none';
            elements.thumbnailImg.src = state.image;
            elements.gridPlaceholder.style.display = 'none';
            buildGrid();
        };
        reader.readAsDataURL(file);
    }

    function removeImage() {
        state.image = null;
        elements.previewImg.src = '';
        elements.uploadPreview.style.display = 'none';
        elements.uploadContent.style.display = 'block';
        elements.thumbnailImg.src = '';
        elements.gridPlaceholder.style.display = 'flex';
        clearGrid();
    }

    function clearGrid() {
        // Remove only tiles, keep placeholder
        const tiles = elements.captchaGrid.querySelectorAll('.grid-tile');
        tiles.forEach(tile => tile.remove());
        state.selectedTiles.clear();
    }

    // ===== Grid =====
    function buildGrid() {
        clearGrid();
        if (!state.image) return;

        const size = state.gridSize;
        elements.captchaGrid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        elements.captchaGrid.style.gap = `${state.gridGap}px`;
        elements.captchaGrid.style.padding = `${state.gridGap}px`;

        const img = new Image();
        img.onload = () => {
            // Wait a frame so the grid has its layout dimensions
            requestAnimationFrame(() => {
                const gridEl = elements.captchaGrid;
                const gridOuterSize = gridEl.offsetWidth;
                // Content area is the total area minus outer padding on both sides
                const gridContentSize = gridOuterSize - (state.gridGap * 2);
                // Each tile size (the gaps between tiles are handled by CSS grid)
                const tileSize = (gridContentSize - state.gridGap * (size - 1)) / size;

                const imgRatio = img.naturalWidth / img.naturalHeight;

                // Calculate cover-fit dimensions for the image across the full grid content area
                let renderW, renderH;
                if (imgRatio > 1) {
                    renderH = gridContentSize;
                    renderW = gridContentSize * imgRatio;
                } else {
                    renderW = gridContentSize;
                    renderH = gridContentSize / imgRatio;
                }

                // Centering crop offset
                const cropX = (renderW - gridContentSize) / 2;
                const cropY = (renderH - gridContentSize) / 2;

                for (let row = 0; row < size; row++) {
                    for (let col = 0; col < size; col++) {
                        const tile = document.createElement('div');
                        tile.className = 'grid-tile';
                        tile.dataset.row = row;
                        tile.dataset.col = col;

                        tile.style.backgroundImage = `url(${state.image})`;
                        tile.style.backgroundSize = `${renderW}px ${renderH}px`;

                        // Each tile's origin in the grid content area
                        const tileOriginX = col * (tileSize + state.gridGap);
                        const tileOriginY = row * (tileSize + state.gridGap);

                        // Offset into the cover-fitted image
                        tile.style.backgroundPosition = `${-(tileOriginX + cropX)}px ${-(tileOriginY + cropY)}px`;

                        tile.addEventListener('click', () => toggleTile(tile, row, col));
                        elements.captchaGrid.appendChild(tile);
                    }
                }
            });
        };
        img.src = state.image;
    }

    function toggleTile(tile, row, col) {
        const key = `${row}-${col}`;
        if (state.selectedTiles.has(key)) {
            state.selectedTiles.delete(key);
            tile.classList.remove('selected');
        } else {
            state.selectedTiles.add(key);
            tile.classList.add('selected');
        }

        // Add click ripple animation
        tile.style.transform = 'scale(0.93)';
        setTimeout(() => {
            tile.style.transform = '';
        }, 150);
    }

    // ===== Text Updates =====
    function updateTexts() {
        elements.captchaHeaderText.textContent = elements.headerText.value || 'Select all squares with';
        elements.captchaMainText.textContent = elements.mainText.value || 'Your Text';
        elements.captchaSubText.textContent = elements.subText.value || 'If there are none, click skip';
    }

    // ===== Header Color =====
    function updateHeaderColor(color) {
        state.headerColor = color;
        elements.captchaHeader.style.background = color;
        elements.headerColor.value = color;
        elements.headerColorText.value = color;

        // Also update verify button
        elements.captchaVerifyBtn.style.background = color;

        // Update tile selection overlay color
        updateSelectionColor(color);
    }

    function updateSelectionColor(color) {
        // Dynamic CSS for tile selection color
        let styleEl = document.getElementById('dynamic-tile-style');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'dynamic-tile-style';
            document.head.appendChild(styleEl);
        }
        styleEl.textContent = `
            .grid-tile.selected::before { background: ${color}88; }
            .grid-tile.selected::after { background: ${color}; }
        `;
    }

    // ===== Grid Gap =====
    function updateGridGap(val) {
        state.gridGap = parseInt(val);
        elements.gridGapValue.textContent = val + 'px';
        elements.captchaGrid.style.gap = val + 'px';
        elements.captchaGrid.style.padding = val + 'px';
    }

    // ===== Verify Button Text =====
    function updateVerifyText() {
        elements.captchaVerifyBtn.textContent = elements.verifyText.value || 'VERIFY';
    }

    // ===== Thumbnail Position =====
    function updateThumbnailPosition(pos) {
        state.thumbPosition = pos;
        elements.captchaHeader.classList.remove('thumb-left');
        elements.captchaThumbnail.classList.remove('hidden');

        if (pos === 'left') {
            elements.captchaHeader.classList.add('thumb-left');
        } else if (pos === 'none') {
            elements.captchaThumbnail.classList.add('hidden');
        }
    }

    // ===== Zoom =====
    function updateZoom(newZoom) {
        state.zoom = Math.max(0.5, Math.min(2, newZoom));
        elements.captchaWrapper.style.transform = `scale(${state.zoom})`;
        elements.zoomLevel.textContent = Math.round(state.zoom * 100) + '%';
    }

    // ===== Save Image =====
    async function saveImage(format) {
        try {
            // Temporarily remove selections visual for clean capture if needed
            const card = elements.captchaCard;

            const canvas = await html2canvas(card, {
                scale: 3,
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#f9f9f9',
                logging: false,
            });

            const link = document.createElement('a');
            const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');

            if (format === 'png') {
                link.download = `captcha_${timestamp}.png`;
                link.href = canvas.toDataURL('image/png');
            } else {
                link.download = `captcha_${timestamp}.jpg`;
                link.href = canvas.toDataURL('image/jpeg', 0.95);
            }

            link.click();
            showToast(`Image saved as ${format.toUpperCase()}!`);
        } catch (err) {
            console.error('Save error:', err);
            showToast('Error saving image. Please try again.');
        }
    }

    // ===== Toast =====
    function showToast(message) {
        elements.toastMessage.textContent = message;
        elements.toast.classList.add('show');
        setTimeout(() => {
            elements.toast.classList.remove('show');
        }, 3000);
    }

    // ===== Reset =====
    function resetSelections() {
        state.selectedTiles.clear();
        const tiles = elements.captchaGrid.querySelectorAll('.grid-tile');
        tiles.forEach(tile => tile.classList.remove('selected'));
        showToast('Selections cleared!');
    }

    // ===== Event Listeners =====
    function bindEvents() {
        // Theme
        elements.themeToggle.addEventListener('click', toggleTheme);

        // Image Upload
        elements.uploadZone.addEventListener('click', (e) => {
            if (e.target.closest('.remove-btn')) return;
            elements.imageInput.click();
        });

        elements.imageInput.addEventListener('change', (e) => {
            if (e.target.files[0]) handleImageUpload(e.target.files[0]);
        });

        elements.removeImage.addEventListener('click', (e) => {
            e.stopPropagation();
            removeImage();
        });

        // Drag & Drop
        elements.uploadZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            elements.uploadZone.classList.add('drag-over');
        });

        elements.uploadZone.addEventListener('dragleave', () => {
            elements.uploadZone.classList.remove('drag-over');
        });

        elements.uploadZone.addEventListener('drop', (e) => {
            e.preventDefault();
            elements.uploadZone.classList.remove('drag-over');
            if (e.dataTransfer.files[0]) handleImageUpload(e.dataTransfer.files[0]);
        });

        // Text inputs
        elements.headerText.addEventListener('input', updateTexts);
        elements.mainText.addEventListener('input', updateTexts);
        elements.subText.addEventListener('input', updateTexts);

        // Header Color
        elements.headerColor.addEventListener('input', (e) => updateHeaderColor(e.target.value));
        elements.headerColorText.addEventListener('change', (e) => {
            const val = e.target.value;
            if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                updateHeaderColor(val);
            }
        });

        // Grid size
        $$('.grid-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                $$('.grid-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.gridSize = parseInt(btn.dataset.grid);
                buildGrid();
            });
        });

        // Grid gap
        elements.gridGap.addEventListener('input', (e) => updateGridGap(e.target.value));

        // Verify text
        elements.verifyText.addEventListener('input', updateVerifyText);

        // Thumbnail position
        $$('.thumb-pos-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                $$('.thumb-pos-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                updateThumbnailPosition(btn.dataset.pos);
            });
        });

        // Zoom
        elements.zoomIn.addEventListener('click', () => updateZoom(state.zoom + 0.1));
        elements.zoomOut.addEventListener('click', () => updateZoom(state.zoom - 0.1));
        elements.zoomFit.addEventListener('click', () => updateZoom(1));

        // Save
        elements.savePng.addEventListener('click', () => saveImage('png'));
        elements.saveJpg.addEventListener('click', () => saveImage('jpg'));

        // Reset
        elements.resetSelections.addEventListener('click', resetSelections);

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                saveImage('png');
            }
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                resetSelections();
            }
        });

        // Also allow global paste for image upload
        document.addEventListener('paste', (e) => {
            const items = e.clipboardData?.items;
            if (items) {
                for (const item of items) {
                    if (item.type.startsWith('image/')) {
                        handleImageUpload(item.getAsFile());
                        break;
                    }
                }
            }
        });
    }

    // ===== Init =====
    function init() {
        initTheme();
        bindEvents();

        // Set initial grid
        elements.captchaGrid.style.gridTemplateColumns = `repeat(${state.gridSize}, 1fr)`;
        elements.captchaGrid.style.gap = `${state.gridGap}px`;
        elements.captchaGrid.style.padding = `${state.gridGap}px`;
    }

    // Start
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
