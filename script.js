/**
 * CAPTCHA Image Generator
 * Full-featured reCAPTCHA-style image editor with crop support
 */

(function () {
    'use strict';

    // ===== State =====
    const state = {
        image: null,
        imageEl: null,
        gridSize: 3,
        gridGap: 2,
        headerColor: '#4285F4',
        selectedTiles: new Set(),
        thumbPosition: 'right',
        aspectRatio: '1/1',
        // Crop state
        cropOriginalImage: null,  // original uploaded dataURL before crop
        cropOriginalEl: null,     // original Image element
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
        // Crop modal
        cropModal: $('#cropModal'),
        cropCanvas: $('#cropCanvas'),
        cropCanvasWrapper: $('#cropCanvasWrapper'),
        cropApply: $('#cropApply'),
        cropCancel: $('#cropCancel'),
        cropRatioLabel: $('#cropRatioLabel'),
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
            const dataUrl = e.target.result;
            const img = new Image();
            img.onload = () => {
                // Store original and open crop modal
                state.cropOriginalImage = dataUrl;
                state.cropOriginalEl = img;
                openCropModal(img, dataUrl);
            };
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    }

    function applyImage(dataUrl) {
        const img = new Image();
        img.onload = () => {
            state.image = dataUrl;
            state.imageEl = img;
            elements.previewImg.src = dataUrl;
            elements.uploadPreview.style.display = 'block';
            elements.uploadContent.style.display = 'none';
            elements.thumbnailImg.src = dataUrl;
            elements.gridPlaceholder.style.display = 'none';
            buildGrid();
        };
        img.src = dataUrl;
    }

    function removeImage() {
        state.image = null;
        state.imageEl = null;
        state.cropOriginalImage = null;
        state.cropOriginalEl = null;
        elements.previewImg.src = '';
        elements.uploadPreview.style.display = 'none';
        elements.uploadContent.style.display = 'block';
        elements.thumbnailImg.src = '';
        elements.gridPlaceholder.style.display = 'flex';
        clearGrid();
    }

    function clearGrid() {
        const tiles = elements.captchaGrid.querySelectorAll('.grid-tile');
        tiles.forEach(tile => tile.remove());
        state.selectedTiles.clear();
    }

    // ============================
    // ===== CROP MODAL LOGIC =====
    // ============================

    let crop = {
        // Displayed image coords on canvas
        imgX: 0, imgY: 0, imgW: 0, imgH: 0,
        // Crop box in canvas coords
        boxX: 0, boxY: 0, boxW: 0, boxH: 0,
        // Interaction
        dragging: false,
        resizing: false,
        resizeHandle: null,
        dragStartX: 0, dragStartY: 0,
        boxStartX: 0, boxStartY: 0,
        boxStartW: 0, boxStartH: 0,
    };

    function getAspectRatioValue() {
        const parts = state.aspectRatio.split('/');
        return parseFloat(parts[0]) / parseFloat(parts[1]);
    }

    function openCropModal(img, dataUrl) {
        elements.cropModal.classList.add('active');
        const ratio = getAspectRatioValue();
        const ratioLabel = state.aspectRatio.replace('/', ':');
        elements.cropRatioLabel.textContent = ratioLabel;

        const canvas = elements.cropCanvas;
        const ctx = canvas.getContext('2d');

        // Size the canvas to fit within the wrapper
        const wrapperRect = elements.cropCanvasWrapper.getBoundingClientRect();
        const maxW = wrapperRect.width - 40;
        const maxH = wrapperRect.height - 40 || 450;

        // Scale image to fit
        let dispW, dispH;
        const imgRatio = img.naturalWidth / img.naturalHeight;
        if (imgRatio > maxW / maxH) {
            dispW = Math.min(img.naturalWidth, maxW);
            dispH = dispW / imgRatio;
        } else {
            dispH = Math.min(img.naturalHeight, maxH);
            dispW = dispH * imgRatio;
        }

        canvas.width = dispW;
        canvas.height = dispH;

        crop.imgX = 0;
        crop.imgY = 0;
        crop.imgW = dispW;
        crop.imgH = dispH;

        // Initialize crop box centered, fitting the aspect ratio
        let boxW, boxH;
        if (ratio > dispW / dispH) {
            // Crop box is wider than image proportionally
            boxW = dispW * 0.85;
            boxH = boxW / ratio;
        } else {
            boxH = dispH * 0.85;
            boxW = boxH * ratio;
        }

        crop.boxX = (dispW - boxW) / 2;
        crop.boxY = (dispH - boxH) / 2;
        crop.boxW = boxW;
        crop.boxH = boxH;

        drawCrop(ctx, img, dispW, dispH);
    }

    function drawCrop(ctx, img, cw, ch) {
        ctx.clearRect(0, 0, cw, ch);

        // Draw image
        ctx.drawImage(img, 0, 0, cw, ch);

        // Dim outside crop area
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        // Top
        ctx.fillRect(0, 0, cw, crop.boxY);
        // Bottom
        ctx.fillRect(0, crop.boxY + crop.boxH, cw, ch - crop.boxY - crop.boxH);
        // Left
        ctx.fillRect(0, crop.boxY, crop.boxX, crop.boxH);
        // Right
        ctx.fillRect(crop.boxX + crop.boxW, crop.boxY, cw - crop.boxX - crop.boxW, crop.boxH);

        // Crop box border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(crop.boxX, crop.boxY, crop.boxW, crop.boxH);

        // Grid lines (rule of thirds)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        const thirdW = crop.boxW / 3;
        const thirdH = crop.boxH / 3;
        for (let i = 1; i < 3; i++) {
            // Vertical
            ctx.beginPath();
            ctx.moveTo(crop.boxX + thirdW * i, crop.boxY);
            ctx.lineTo(crop.boxX + thirdW * i, crop.boxY + crop.boxH);
            ctx.stroke();
            // Horizontal
            ctx.beginPath();
            ctx.moveTo(crop.boxX, crop.boxY + thirdH * i);
            ctx.lineTo(crop.boxX + crop.boxW, crop.boxY + thirdH * i);
            ctx.stroke();
        }

        // Corner handles
        const handleSize = 12;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#4285F4';
        ctx.lineWidth = 2;
        const corners = [
            [crop.boxX, crop.boxY],
            [crop.boxX + crop.boxW, crop.boxY],
            [crop.boxX, crop.boxY + crop.boxH],
            [crop.boxX + crop.boxW, crop.boxY + crop.boxH],
        ];
        corners.forEach(([cx, cy]) => {
            ctx.fillRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
            ctx.strokeRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
        });
    }

    function getCanvasCoords(e) {
        const canvas = elements.cropCanvas;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY,
        };
    }

    function getResizeHandle(mx, my) {
        const handleSize = 16;
        const corners = {
            'tl': [crop.boxX, crop.boxY],
            'tr': [crop.boxX + crop.boxW, crop.boxY],
            'bl': [crop.boxX, crop.boxY + crop.boxH],
            'br': [crop.boxX + crop.boxW, crop.boxY + crop.boxH],
        };
        for (const [key, [cx, cy]] of Object.entries(corners)) {
            if (Math.abs(mx - cx) < handleSize && Math.abs(my - cy) < handleSize) {
                return key;
            }
        }
        return null;
    }

    function isInsideCropBox(mx, my) {
        return mx >= crop.boxX && mx <= crop.boxX + crop.boxW &&
               my >= crop.boxY && my <= crop.boxY + crop.boxH;
    }

    function clampCropBox() {
        // Keep crop box within canvas bounds
        crop.boxX = Math.max(0, Math.min(crop.boxX, crop.imgW - crop.boxW));
        crop.boxY = Math.max(0, Math.min(crop.boxY, crop.imgH - crop.boxH));
    }

    function initCropInteractions() {
        const canvas = elements.cropCanvas;

        canvas.addEventListener('mousedown', (e) => {
            const { x, y } = getCanvasCoords(e);
            const handle = getResizeHandle(x, y);

            if (handle) {
                crop.resizing = true;
                crop.resizeHandle = handle;
                crop.dragStartX = x;
                crop.dragStartY = y;
                crop.boxStartX = crop.boxX;
                crop.boxStartY = crop.boxY;
                crop.boxStartW = crop.boxW;
                crop.boxStartH = crop.boxH;
            } else if (isInsideCropBox(x, y)) {
                crop.dragging = true;
                crop.dragStartX = x;
                crop.dragStartY = y;
                crop.boxStartX = crop.boxX;
                crop.boxStartY = crop.boxY;
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            const { x, y } = getCanvasCoords(e);
            const ratio = getAspectRatioValue();

            if (crop.dragging) {
                crop.boxX = crop.boxStartX + (x - crop.dragStartX);
                crop.boxY = crop.boxStartY + (y - crop.dragStartY);
                clampCropBox();
                drawCrop(canvas.getContext('2d'), state.cropOriginalEl, canvas.width, canvas.height);

            } else if (crop.resizing) {
                const dx = x - crop.dragStartX;
                const dy = y - crop.dragStartY;
                const handle = crop.resizeHandle;
                let newW = crop.boxStartW;
                let newH = crop.boxStartH;
                let newX = crop.boxStartX;
                let newY = crop.boxStartY;

                if (handle === 'br') {
                    newW = Math.max(40, crop.boxStartW + dx);
                    newH = newW / ratio;
                } else if (handle === 'bl') {
                    newW = Math.max(40, crop.boxStartW - dx);
                    newH = newW / ratio;
                    newX = crop.boxStartX + crop.boxStartW - newW;
                } else if (handle === 'tr') {
                    newW = Math.max(40, crop.boxStartW + dx);
                    newH = newW / ratio;
                    newY = crop.boxStartY + crop.boxStartH - newH;
                } else if (handle === 'tl') {
                    newW = Math.max(40, crop.boxStartW - dx);
                    newH = newW / ratio;
                    newX = crop.boxStartX + crop.boxStartW - newW;
                    newY = crop.boxStartY + crop.boxStartH - newH;
                }

                // Clamp within bounds
                if (newX >= 0 && newY >= 0 &&
                    newX + newW <= crop.imgW && newY + newH <= crop.imgH &&
                    newW >= 40 && newH >= 40) {
                    crop.boxX = newX;
                    crop.boxY = newY;
                    crop.boxW = newW;
                    crop.boxH = newH;
                }

                drawCrop(canvas.getContext('2d'), state.cropOriginalEl, canvas.width, canvas.height);

            } else {
                // Update cursor
                const handle = getResizeHandle(x, y);
                if (handle === 'tl' || handle === 'br') {
                    canvas.style.cursor = 'nwse-resize';
                } else if (handle === 'tr' || handle === 'bl') {
                    canvas.style.cursor = 'nesw-resize';
                } else if (isInsideCropBox(x, y)) {
                    canvas.style.cursor = 'move';
                } else {
                    canvas.style.cursor = 'crosshair';
                }
            }
        });

        const stopInteraction = () => {
            crop.dragging = false;
            crop.resizing = false;
            crop.resizeHandle = null;
        };

        canvas.addEventListener('mouseup', stopInteraction);
        canvas.addEventListener('mouseleave', stopInteraction);
    }

    function applyCrop() {
        const img = state.cropOriginalEl;
        if (!img) return;

        const canvas = elements.cropCanvas;

        // Convert canvas crop coords back to original image coords
        const scaleX = img.naturalWidth / canvas.width;
        const scaleY = img.naturalHeight / canvas.height;

        const srcX = crop.boxX * scaleX;
        const srcY = crop.boxY * scaleY;
        const srcW = crop.boxW * scaleX;
        const srcH = crop.boxH * scaleY;

        // Create cropped image
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = srcW;
        cropCanvas.height = srcH;
        const ctx = cropCanvas.getContext('2d');
        ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, srcW, srcH);

        const croppedDataUrl = cropCanvas.toDataURL('image/png');

        // Close modal and apply
        closeCropModal();
        applyImage(croppedDataUrl);
    }

    function closeCropModal() {
        elements.cropModal.classList.remove('active');
    }

    // ===== Grid =====
    function buildGrid() {
        clearGrid();
        if (!state.image || !state.imageEl) return;

        const size = state.gridSize;
        const gap = state.gridGap;

        elements.captchaGrid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        elements.captchaGrid.style.gridTemplateRows = `repeat(${size}, 1fr)`;
        elements.captchaGrid.style.gap = `${gap}px`;
        elements.captchaGrid.style.padding = `${gap}px`;

        // Force reflow
        void elements.captchaGrid.offsetWidth;

        const img = state.imageEl;
        const gridW = elements.captchaGrid.offsetWidth;
        const gridH = elements.captchaGrid.offsetHeight;

        if (gridW <= 0 || gridH <= 0) {
            requestAnimationFrame(() => buildGrid());
            return;
        }

        const contentW = gridW - (gap * 2);
        const contentH = gridH - (gap * 2);
        const tileW = (contentW - gap * (size - 1)) / size;
        const tileH = (contentH - gap * (size - 1)) / size;

        // Cover-fit image over content area
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const contentRatio = contentW / contentH;

        let renderW, renderH;
        if (imgRatio > contentRatio) {
            renderH = contentH;
            renderW = contentH * imgRatio;
        } else {
            renderW = contentW;
            renderH = contentW / imgRatio;
        }

        const cropX = (renderW - contentW) / 2;
        const cropY = (renderH - contentH) / 2;

        for (let row = 0; row < size; row++) {
            for (let col = 0; col < size; col++) {
                const tile = document.createElement('div');
                tile.className = 'grid-tile';
                tile.dataset.row = row;
                tile.dataset.col = col;

                tile.style.backgroundImage = `url(${state.image})`;
                tile.style.backgroundSize = `${renderW}px ${renderH}px`;

                const tileX = col * (tileW + gap);
                const tileY = row * (tileH + gap);

                tile.style.backgroundPosition = `${-(tileX + cropX)}px ${-(tileY + cropY)}px`;

                tile.addEventListener('click', () => toggleTile(tile, row, col));
                elements.captchaGrid.appendChild(tile);
            }
        }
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
        elements.captchaVerifyBtn.style.background = color;
        updateSelectionColor(color);
    }

    function updateSelectionColor(color) {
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
        buildGrid();
    }

    // ===== Aspect Ratio =====
    function updateAspectRatio(ratio) {
        state.aspectRatio = ratio;
        elements.captchaGrid.style.aspectRatio = ratio;
        $$('.ratio-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.ratio === ratio);
        });

        // If we have original image, re-open crop with new ratio
        if (state.cropOriginalEl) {
            openCropModal(state.cropOriginalEl, state.cropOriginalImage);
        } else {
            requestAnimationFrame(() => buildGrid());
        }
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

    // ===== Save Image =====
    async function saveImage(format) {
        try {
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

        // Aspect Ratio
        $$('.ratio-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                updateAspectRatio(btn.dataset.ratio);
            });
        });

        // Crop modal buttons
        elements.cropApply.addEventListener('click', applyCrop);
        elements.cropCancel.addEventListener('click', () => {
            closeCropModal();
            // If no image was applied yet, do nothing
        });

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
            // Escape to close crop modal
            if (e.key === 'Escape' && elements.cropModal.classList.contains('active')) {
                closeCropModal();
            }
        });

        // Global paste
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
        initCropInteractions();

        elements.captchaGrid.style.gridTemplateColumns = `repeat(${state.gridSize}, 1fr)`;
        elements.captchaGrid.style.gridTemplateRows = `repeat(${state.gridSize}, 1fr)`;
        elements.captchaGrid.style.gap = `${state.gridGap}px`;
        elements.captchaGrid.style.padding = `${state.gridGap}px`;
        elements.captchaGrid.style.aspectRatio = state.aspectRatio;
    }

    // Start
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
