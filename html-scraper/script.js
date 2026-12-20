/**
 * HTML SCRAPPER BY ZHH
 * Final Production Version
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- CLOUDFLARE WORKER & PUBLIC PROXY FALLBACKS ---
    const PROXY_PROVIDERS = [
        (url) => `https://html-scrapper.zhhtools.workers.dev/?url=${encodeURIComponent(url)}`,
        (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
        (url) => `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`
    ];

    // --- DOM ELEMENTS ---
    const urlInput = document.getElementById('urlInput');
    const btnScrape = document.getElementById('btnScrape');
    const btnClearInput = document.getElementById('btnClearInput');
    const btnSpinner = btnScrape.querySelector('.btn-spinner');
    const btnText = btnScrape.querySelector('.btn-text');
    
    const statusDot = document.getElementById('statusDot');
    const statusLabel = document.getElementById('statusLabel');
    
    const errorPanel = document.getElementById('errorPanel');
    const errorTitle = document.getElementById('errorTitle');
    const errorMessage = document.getElementById('errorMessage');
    const btnCloseError = document.getElementById('btnCloseError');
    
    const workspaceSection = document.getElementById('workspaceSection');
    const codeViewer = document.getElementById('codeViewer');
    const lineNumbers = document.getElementById('lineNumbers');
    const codeScroller = document.getElementById('codeScroller');
    
    const statStatus = document.getElementById('statStatus');
    const statLines = document.getElementById('statLines');
    const statChars = document.getElementById('statChars');
    const statTime = document.getElementById('statTime');
    
    const btnCopy = document.getElementById('btnCopy');
    const btnDownload = document.getElementById('btnDownload');
    const btnClear = document.getElementById('btnClear');
    const btnScrapeAgain = document.getElementById('btnScrapeAgain');

    let currentRawHtml = '';
    let isScraping = false;

    // --- EVENT LISTENERS ---
    btnScrape.addEventListener('click', handleScrape);
    urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleScrape();
    });
    
    btnClearInput.addEventListener('click', () => {
        urlInput.value = '';
        urlInput.focus();
    });

    btnCloseError.addEventListener('click', hideError);

    btnCopy.addEventListener('click', copyCodeToClipboard);
    btnDownload.addEventListener('click', downloadHtmlFile);
    btnClear.addEventListener('click', resetAll);
    btnScrapeAgain.addEventListener('click', () => {
        urlInput.focus();
        urlInput.select();
    });

    codeScroller.addEventListener('scroll', () => {
        lineNumbers.scrollTop = codeScroller.scrollTop;
    });

    // --- CORE SCRAPING LOGIC ---
    async function handleScrape() {
        if (isScraping) return;
        
        hideError();
        const rawUrl = urlInput.value.trim();
        
        if (!rawUrl) {
            showError('INVALID URL', 'Please enter a valid public webpage URL.');
            return;
        }

        let formattedUrl = rawUrl;
        if (!/^https?:\/\//i.test(formattedUrl)) {
            formattedUrl = 'https://' + formattedUrl;
            urlInput.value = formattedUrl;
        }

        try {
            new URL(formattedUrl);
        } catch (_) {
            showError('INVALID URL', 'Please enter a valid public webpage URL.');
            return;
        }

        setLoadingState(true, 'CONNECTING...');
        const startTime = performance.now();

        let htmlResult = null;
        let fetchErrorType = null;

        for (let i = 0; i < PROXY_PROVIDERS.length; i++) {
            try {
                if (i === 0) updateStatusText('FETCHING HTML...');
                else updateStatusText(`RETRYING (PROXY ${i + 1})...`);

                const proxyUrl = PROXY_PROVIDERS[i](formattedUrl);
                const response = await fetch(proxyUrl);

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                if (proxyUrl.includes('allorigins.win')) {
                    const data = await response.json();
                    if (data && data.contents) {
                        htmlResult = data.contents;
                    }
                } else {
                    htmlResult = await response.text();
                }

                if (htmlResult && htmlResult.trim().length > 0) {
                    break;
                }
            } catch (err) {
                console.warn(`Proxy ${i + 1} failed:`, err);
                fetchErrorType = err.message;
            }
        }

        const endTime = performance.now();
        const fetchDuration = Math.round(endTime - startTime);

        setLoadingState(false);

        if (htmlResult && htmlResult.trim().length > 0) {
            currentRawHtml = htmlResult;
            displayResults(htmlResult, fetchDuration);
            showToast('✓ HTML SCRAPED SUCCESSFULLY');
        } else {
            handleScrapeError(fetchErrorType);
        }
    }

    function handleScrapeError(errorMsg) {
        setStatusDotState('error');
        updateStatusText('FAILED');

        if (errorMsg && errorMsg.includes('CORS')) {
            showError('CORS BLOCKED', 'This webpage does not allow browser-based requests.');
        } else if (errorMsg && errorMsg.includes('404')) {
            showError('FETCH FAILED', 'The webpage could not be found (404 Error).');
        } else if (errorMsg && errorMsg.includes('403')) {
            showError('BLOCKED WEBSITE', 'Access denied by destination server (403 Forbidden).');
        } else {
            showError('FETCH FAILED', 'The webpage could not be retrieved. Check URL or site privacy.');
        }
    }

    function displayResults(html, duration) {
        const lines = html.split('\n');
        const lineCount = lines.length;
        const charCount = html.length;

        statStatus.textContent = 'SUCCESS';
        statStatus.className = 'stat-value val-success';
        statLines.textContent = lineCount.toLocaleString();
        statChars.textContent = charCount.toLocaleString();
        statTime.textContent = `${duration}ms`;

        let numbersHtml = '';
        for (let i = 1; i <= lineCount; i++) {
            numbersHtml += i + '\n';
        }
        lineNumbers.textContent = numbersHtml;

        codeViewer.innerHTML = highlightHTML(html);

        workspaceSection.classList.remove('hidden');
        workspaceSection.scrollIntoView({ behavior: 'smooth' });
        
        setStatusDotState('ready');
        updateStatusText('READY');
    }

    function highlightHTML(code) {
        let escaped = code
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        escaped = escaped.replace(/(&lt;!DOCTYPE[^&]*&gt;)/gi, '<span class="token-doctype">$1</span>');
        escaped = escaped.replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="token-comment">$1</span>');

        escaped = escaped.replace(/(&lt;\/?)([a-zA-Z0-9\-]+)([\s\S]*?)(\/?&gt;)/g, (match, open, tagName, attrs, close) => {
            let highlightedAttrs = attrs.replace(/([a-zA-Z0-9\-]+)(=)(["'][^"']*["']|[^\s>]+)/g,
                '<span class="token-attr">$1</span><span class="token-punct">$2</span><span class="token-val">$3</span>'
            );
            return `<span class="token-punct">${open}</span><span class="token-tag">${tagName}</span>${highlightedAttrs}<span class="token-punct">${close}</span>`;
        });

        return escaped;
    }

    async function copyCodeToClipboard() {
        if (!currentRawHtml) return;

        try {
            await navigator.clipboard.writeText(currentRawHtml);
            showToast('✓ HTML COPIED');
        } catch (err) {
            const textArea = document.createElement('textarea');
            textArea.value = currentRawHtml;
            document.body.appendChild(textArea);
            textArea.select();
            try {
                document.execCommand('copy');
                showToast('✓ HTML COPIED');
            } catch (fallbackErr) {
                showToast('Unable to copy automatically', true);
            }
            document.body.removeChild(textArea);
        }
    }

    function downloadHtmlFile() {
        if (!currentRawHtml) return;

        const FILENAME = 'html-scrapped-by-zhh.html';
        const blob = new Blob([currentRawHtml], { type: 'text/html;charset=utf-8' });
        const link = document.createElement('a');
        
        link.href = URL.createObjectURL(blob);
        link.download = FILENAME;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        URL.revokeObjectURL(link.href);
        showToast('✓ DOWNLOAD STARTED');
    }

    function resetAll() {
        urlInput.value = '';
        currentRawHtml = '';
        codeViewer.innerHTML = '';
        lineNumbers.textContent = '1';
        workspaceSection.classList.add('hidden');
        hideError();
        setStatusDotState('ready');
        updateStatusText('READY');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function setLoadingState(loading, message = 'FETCHING...') {
        isScraping = loading;
        btnScrape.disabled = loading;
        
        if (loading) {
            btnSpinner.classList.remove('hidden');
            btnText.textContent = 'SCRAPING...';
            setStatusDotState('busy');
            updateStatusText(message);
        } else {
            btnSpinner.classList.add('hidden');
            btnText.textContent = 'SCRAPE HTML';
        }
    }

    function setStatusDotState(state) {
        statusDot.className = 'status-indicator-dot';
        if (state === 'busy') statusDot.classList.add('busy');
        if (state === 'error') statusDot.classList.add('error');
    }

    function updateStatusTest(text) {
        statusLabel.textContent = text;
    }

    function updateStatusText(text) {
        statusLabel.textContent = text;
    }

    function showError(title, msg) {
        errorTitle.textContent = title;
        errorMessage.textContent = msg;
        errorPanel.classList.remove('hidden');
    }

    function hideError() {
        errorPanel.classList.add('hidden');
    }

    function showToast(msg, isError = false) {
        const toastContainer = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${isError ? 'toast-error' : ''}`;
        toast.textContent = msg;

        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
});
