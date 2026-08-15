/* ============================================================
   Hindi → English Translator — Application Logic
   Uses MyMemory Translation API (free, no key required)
   ============================================================ */

(() => {
    'use strict';

    // ── DOM Elements ──────────────────────────────────────────
    const inputArea     = document.getElementById('hindi-input');
    const outputArea    = document.getElementById('english-output');
    const charCount     = document.getElementById('char-count');
    const btnTranslate  = document.getElementById('btn-translate');
    const btnClear      = document.getElementById('btn-clear');
    const btnPaste      = document.getElementById('btn-paste');
    const btnCopy       = document.getElementById('btn-copy');
    const copyFeedback  = document.getElementById('copy-feedback');
    const toast         = document.getElementById('toast');
    const toastMessage  = document.getElementById('toast-message');
    const btnLoader     = document.getElementById('btn-loader');

    // ── State ─────────────────────────────────────────────────
    let isTranslating = false;
    let currentTranslation = '';
    let debounceTimer = null;

    // ── API Configuration ─────────────────────────────────────
    const API_URL = 'https://api.mymemory.translated.net/get';

    // ── Translation Function ──────────────────────────────────
    async function translateText(text) {
        if (!text.trim()) return '';

        const params = new URLSearchParams({
            q: text.trim(),
            langpair: 'hi|en'
        });

        const response = await fetch(`${API_URL}?${params.toString()}`);

        if (!response.ok) {
            throw new Error(`Translation failed (HTTP ${response.status})`);
        }

        const data = await response.json();

        if (data.responseStatus !== 200) {
            throw new Error(data.responseDetails || 'Translation failed');
        }

        return data.responseData.translatedText;
    }

    // ── UI Helpers ────────────────────────────────────────────
    function setLoading(loading) {
        isTranslating = loading;
        btnTranslate.disabled = loading;
        btnTranslate.classList.toggle('loading', loading);
    }

    function setOutput(text, isError = false) {
        outputArea.classList.remove('error', 'success');

        if (isError) {
            outputArea.innerHTML = `<span style="color: #f87171">${escapeHtml(text)}</span>`;
            outputArea.classList.add('error');
            currentTranslation = '';
            btnCopy.disabled = true;
        } else if (!text) {
            outputArea.innerHTML = '<span class="placeholder-text">Translation will appear here...</span>';
            currentTranslation = '';
            btnCopy.disabled = true;
        } else {
            outputArea.textContent = text;
            outputArea.classList.add('success');
            currentTranslation = text;
            btnCopy.disabled = false;
        }
    }

    function updateCharCount() {
        const len = inputArea.value.length;
        charCount.textContent = `${len} / 1000`;
        charCount.classList.toggle('near-limit', len > 900);
    }

    function showToast(message, duration = 2500) {
        toastMessage.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), duration);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ── Event: Translate ──────────────────────────────────────
    async function handleTranslate() {
        const text = inputArea.value.trim();

        if (!text) {
            inputArea.focus();
            inputArea.classList.add('shake');
            setTimeout(() => inputArea.classList.remove('shake'), 500);
            return;
        }

        setLoading(true);

        try {
            const result = await translateText(text);
            setOutput(result);
        } catch (err) {
            console.error('Translation error:', err);
            setOutput(
                err.message === 'Failed to fetch'
                    ? 'Network error. Please check your internet connection and try again.'
                    : `Error: ${err.message}`,
                true
            );
        } finally {
            setLoading(false);
        }
    }

    btnTranslate.addEventListener('click', handleTranslate);

    // ── Event: Keyboard Shortcut (Ctrl+Enter) ─────────────────
    inputArea.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            handleTranslate();
        }
    });

    // ── Event: Character Count ────────────────────────────────
    inputArea.addEventListener('input', () => {
        updateCharCount();
    });

    // ── Event: Clear ──────────────────────────────────────────
    btnClear.addEventListener('click', () => {
        inputArea.value = '';
        updateCharCount();
        setOutput('');
        inputArea.focus();
    });

    // ── Event: Paste ──────────────────────────────────────────
    btnPaste.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            inputArea.value = text.substring(0, 1000);
            updateCharCount();
            inputArea.focus();
            showToast('Pasted from clipboard');
        } catch {
            // Fallback: focus the textarea so user can Ctrl+V
            inputArea.focus();
            showToast('Press Ctrl+V to paste');
        }
    });

    // ── Event: Copy ───────────────────────────────────────────
    btnCopy.addEventListener('click', async () => {
        if (!currentTranslation) return;

        try {
            await navigator.clipboard.writeText(currentTranslation);
            copyFeedback.classList.add('show');
            showToast('Copied to clipboard');
            setTimeout(() => copyFeedback.classList.remove('show'), 1800);
        } catch {
            // Fallback
            const textArea = document.createElement('textarea');
            textArea.value = currentTranslation;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            copyFeedback.classList.add('show');
            showToast('Copied to clipboard');
            setTimeout(() => copyFeedback.classList.remove('show'), 1800);
        }
    });

    // ── Init ──────────────────────────────────────────────────
    updateCharCount();

    // Add shake animation CSS dynamically
    const shakeStyle = document.createElement('style');
    shakeStyle.textContent = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20% { transform: translateX(-6px); }
            40% { transform: translateX(6px); }
            60% { transform: translateX(-4px); }
            80% { transform: translateX(4px); }
        }
        .shake { animation: shake 0.4s var(--ease-out); }
    `;
    document.head.appendChild(shakeStyle);

})();
