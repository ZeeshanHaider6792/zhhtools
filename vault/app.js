/**
 * SECRET MEDIA VAULT — app.js
 * ============================================================
 * 100% client-side encrypted media storage.
 * No data is ever sent to a server.
 *
 * Stack:
 *   - Dexie.js   → IndexedDB wrapper (stores encrypted blobs)
 *   - CryptoJS   → AES-256 encryption / SHA-256 PIN hashing
 *   - JSZip      → Client-side source code backup as .zip
 *   - Tailwind   → Utility CSS (CDN)
 *
 * Architecture:
 *   1. User visits  → sees stealth Calculator screen
 *   2. Enters 4-digit PIN + presses "="
 *       a. No PIN stored yet  → PIN Setup flow (confirm PIN)
 *       b. PIN matches hash   → Vault unlocks, files decrypt on demand
 *       c. PIN wrong          → "Incorrect PIN" flash, calc resets
 *   3. Files are AES-encrypted before writing to IndexedDB
 *   4. Files are decrypted in memory (never written to disk)
 *   5. Blob URLs (createObjectURL) are revoked after use
 * ============================================================
 */

'use strict';

/* ============================================================
   § 1. DATABASE SETUP (Dexie / IndexedDB)
   ============================================================ */

/**
 * Dexie schema:
 *   files — primary store for encrypted media records.
 *   Index columns: id (auto-increment), name, mimeType, addedAt.
 *   The `encryptedData` column is NOT indexed (large string).
 */
const db = new Dexie('SecretVaultDB');

db.version(1).stores({
  files: '++id, name, mimeType, size, addedAt'
  // Note: encryptedData is stored but not indexed for performance
});

/* ============================================================
   § 2. APP STATE
   ============================================================ */

const state = {
  /** PIN kept in memory for the session. NEVER persisted as-is. */
  pin: null,

  /** Current gallery tab: 'images' | 'videos' */
  activeTab: 'images',

  /**
   * Ordered list of decrypted file records currently shown
   * in the lightbox. Each entry is { id, name, mimeType }.
   */
  lightboxFiles: [],

  /** Index into lightboxFiles for the currently shown item */
  lightboxIndex: 0,

  /**
   * Object URL created for the currently open lightbox item.
   * Revoked when the lightbox closes or navigates away.
   */
  currentObjectUrl: null,
};

/* ============================================================
   § 3. CONSTANTS & HELPERS
   ============================================================ */

/** localStorage key for the SHA-256 hashed PIN */
const PIN_HASH_KEY = 'vault_pin_hash';

/** Accepted MIME types and their display categories */
const ACCEPTED_TYPES = {
  'image/png':  'images',
  'image/jpeg': 'images',
  'image/webp': 'images',
  'video/mp4':  'videos',
};

/** Human-readable file size */
function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

/**
 * Convert an ArrayBuffer to a Base64-encoded string.
 * Needed because CryptoJS operates on strings/WordArrays.
 */
function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Convert a Base64 string back to a Uint8Array.
 * Used during decryption to reconstruct the original binary.
 */
function base64ToUint8Array(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/* ============================================================
   § 4. PIN MANAGEMENT
   ============================================================ */

/** Check if a PIN has been set by the user */
function isPinSet() {
  return !!localStorage.getItem(PIN_HASH_KEY);
}

/** Return the stored SHA-256 hash string, or null if not set */
function getStoredPinHash() {
  return localStorage.getItem(PIN_HASH_KEY);
}

/**
 * Hash a plain-text PIN using SHA-256 (via CryptoJS).
 * Returns a hex string.
 */
function hashPin(pin) {
  return CryptoJS.SHA256(pin).toString(CryptoJS.enc.Hex);
}

/** Persist the hashed PIN to localStorage */
function savePin(pin) {
  localStorage.setItem(PIN_HASH_KEY, hashPin(pin));
}

/**
 * Verify an entered PIN against the stored hash.
 * Returns true if they match.
 */
function verifyPin(enteredPin) {
  return hashPin(enteredPin) === getStoredPinHash();
}

/** Clear the stored PIN hash (used during vault wipe) */
function clearStoredPin() {
  localStorage.removeItem(PIN_HASH_KEY);
}

/* ============================================================
   § 5. ENCRYPTION & DECRYPTION
   ============================================================ */

/**
 * Encrypt a file's binary data using AES-256 (CryptoJS).
 *
 * Process:
 *   ArrayBuffer → Base64 string → CryptoJS AES encrypt (using PIN)
 *   → returns an encrypted string (CryptoJS format with embedded salt + IV)
 *
 * @param {ArrayBuffer} arrayBuffer - Raw file bytes
 * @param {string} pin              - The user's 4-digit PIN (encryption key)
 * @returns {string}                 CryptoJS AES ciphertext string
 */
function encryptFile(arrayBuffer, pin) {
  const base64 = arrayBufferToBase64(arrayBuffer);
  const encrypted = CryptoJS.AES.encrypt(base64, pin);
  return encrypted.toString(); // compact CryptoJS string
}

/**
 * Decrypt an encrypted file string back to its original binary.
 *
 * Process:
 *   CryptoJS AES decrypt (using PIN) → Base64 string → Uint8Array
 *
 * @param {string} encryptedStr  - The CryptoJS AES ciphertext string
 * @param {string} pin           - The user's 4-digit PIN
 * @param {string} mimeType      - MIME type for the resulting Blob
 * @returns {Blob|null}          Decrypted Blob, or null on failure
 */
function decryptFile(encryptedStr, pin, mimeType) {
  try {
    const decrypted = CryptoJS.AES.decrypt(encryptedStr, pin);
    const base64 = decrypted.toString(CryptoJS.enc.Utf8);

    // If the decryption fails (wrong PIN), toString returns an empty string
    if (!base64) return null;

    const uint8Array = base64ToUint8Array(base64);
    return new Blob([uint8Array], { type: mimeType });
  } catch (err) {
    console.warn('[Vault] Decryption failed:', err.message);
    return null;
  }
}

/* ============================================================
   § 6. CALCULATOR LOGIC (Stealth Lock Screen)
   ============================================================ */

/** Calculator state machine */
const calc = {
  displayValue: '0',     // What the display shows
  secondaryValue: '',    // The upper "expression" line
  prevValue: null,       // Operand before the operator
  operator: null,        // Pending operator: '+' | '-' | '*' | '/'
  waitingForOperand: false, // Next digit press resets display
  rawEntry: '',          // Raw digit sequence since last operator/clear
                         //   — used to detect 4-digit PIN entry
};

const displayEl    = document.getElementById('calc-display');
const displaySecEl = document.getElementById('calc-display-secondary');
const hintEl       = document.getElementById('calc-hint');

/** Update the calculator's on-screen display */
function updateCalcDisplay() {
  displayEl.textContent = calc.displayValue;
  displaySecEl.textContent = calc.secondaryValue || '\u00a0';
}

/** Reset calculator to blank state */
function calcClear() {
  calc.displayValue = '0';
  calc.secondaryValue = '';
  calc.prevValue = null;
  calc.operator = null;
  calc.waitingForOperand = false;
  calc.rawEntry = '';
  updateCalcDisplay();
  hintEl.classList.add('hidden');
}

/** Briefly flash an error on the calculator display */
function calcShowError(msg = 'Error') {
  calc.displayValue = msg;
  updateCalcDisplay();
  setTimeout(() => calcClear(), 1400);
}

/** Handle a digit button press on the calculator */
function calcHandleDigit(digit) {
  hintEl.classList.add('hidden');

  if (calc.waitingForOperand) {
    calc.displayValue = digit;
    calc.rawEntry = digit;
    calc.waitingForOperand = false;
  } else {
    calc.displayValue = calc.displayValue === '0' ? digit : calc.displayValue + digit;
    calc.rawEntry += digit;
  }

  // Enforce max display length
  if (calc.rawEntry.length > 12) {
    calc.rawEntry = calc.rawEntry.slice(-12);
  }

  updateCalcDisplay();
}

/** Handle an operator button press */
function calcHandleOperator(op) {
  const current = parseFloat(calc.displayValue);

  if (calc.operator && !calc.waitingForOperand) {
    // Chain calculation
    const result = calcPerform(calc.prevValue, current, calc.operator);
    calc.displayValue = String(result);
    calc.secondaryValue = `${result} ${op}`;
    calc.prevValue = result;
  } else {
    calc.prevValue = current;
    calc.secondaryValue = `${current} ${op}`;
  }

  calc.operator = op;
  calc.waitingForOperand = true;
  calc.rawEntry = ''; // Reset raw digit entry after operator
  updateCalcDisplay();
}

/** Handle decimal point */
function calcHandleDecimal() {
  if (calc.waitingForOperand) {
    calc.displayValue = '0.';
    calc.waitingForOperand = false;
    calc.rawEntry = '';
    updateCalcDisplay();
    return;
  }
  if (!calc.displayValue.includes('.')) {
    calc.displayValue += '.';
    updateCalcDisplay();
  }
}

/** Perform the arithmetic calculation */
function calcPerform(a, b, op) {
  switch (op) {
    case '+': return roundResult(a + b);
    case '-': return roundResult(a - b);
    case '*': return roundResult(a * b);
    case '/': return b !== 0 ? roundResult(a / b) : 'Error';
    default:  return b;
  }
}

/** Avoid floating-point drift (e.g. 0.1+0.2 = 0.3 not 0.30000000004) */
function roundResult(n) {
  return Math.round(n * 1e10) / 1e10;
}

/**
 * Handle the "=" button press.
 *
 * STEALTH TRICK:
 *   If rawEntry is exactly 4 digits (no operator in use), we treat
 *   this as a vault unlock attempt instead of a calculation.
 *   Otherwise, normal arithmetic is performed.
 */
function calcHandleEquals() {
  const currentRaw = calc.rawEntry;

  // ── Vault PIN check ──
  // Only trigger if the raw entry is exactly 4 digits and no
  // arithmetic operator is pending (pure digit entry like "1234=")
  if (/^\d{4}$/.test(currentRaw) && calc.operator === null) {
    handlePinAttempt(currentRaw);
    return;
  }

  // ── Normal calculation ──
  if (!calc.operator || calc.prevValue === null) return;

  const current = parseFloat(calc.displayValue);
  const result = calcPerform(calc.prevValue, current, calc.operator);

  calc.secondaryValue = '';
  calc.displayValue = String(result);
  calc.operator = null;
  calc.prevValue = null;
  calc.waitingForOperand = true;
  calc.rawEntry = '';
  updateCalcDisplay();
}

/** Toggle sign +/- */
function calcHandleSign() {
  const val = parseFloat(calc.displayValue);
  calc.displayValue = String(-val);
  updateCalcDisplay();
}

/** Attach event listeners to all calculator buttons */
function initCalculatorButtons() {
  document.querySelectorAll('.calc-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;

      switch (action) {
        case 'digit':    calcHandleDigit(btn.dataset.digit); break;
        case 'operator': calcHandleOperator(btn.dataset.op);  break;
        case 'decimal':  calcHandleDecimal();                 break;
        case 'equals':   calcHandleEquals();                  break;
        case 'clear':    calcClear();                         break;
        case 'sign':     calcHandleSign();                    break;
      }
    });
  });
}

/* ============================================================
   § 7. PIN ATTEMPT HANDLER
   ============================================================ */

/**
 * Called when the user presses "=" after entering exactly 4 digits
 * on the calculator. Routes to:
 *   - PIN setup flow (first time)
 *   - Vault unlock (PIN matches stored hash)
 *   - Error flash (PIN doesn't match)
 *
 * @param {string} enteredPin - The 4-digit string just entered
 */
function handlePinAttempt(enteredPin) {
  if (!isPinSet()) {
    // No PIN stored yet — start setup confirmation flow
    startPinSetup(enteredPin);
  } else if (verifyPin(enteredPin)) {
    // Correct PIN — unlock vault
    state.pin = enteredPin;
    openVault();
  } else {
    // Incorrect PIN — show hint and reset calculator
    hintEl.classList.remove('hidden');
    calc.displayValue = 'Incorrect';
    updateCalcDisplay();
    setTimeout(() => calcClear(), 1500);
  }
}

/* ============================================================
   § 8. PIN SETUP FLOW
   ============================================================ */

/** Temporary state for the PIN confirmation screen */
const setupState = {
  chosenPin: '',
  confirmEntry: '',
};

const screenSetup       = document.getElementById('screen-setup');
const setupChosenPinEl  = document.getElementById('setup-chosen-pin');
const setupErrorEl      = document.getElementById('setup-error');
const setupDots         = document.querySelectorAll('#setup-dots .pin-dot');

/** Show the PIN setup/confirmation screen */
function startPinSetup(chosenPin) {
  setupState.chosenPin = chosenPin;
  setupState.confirmEntry = '';
  setupChosenPinEl.textContent = chosenPin;
  setupErrorEl.classList.add('hidden');
  updateSetupDots();
  showScreen(screenSetup);
}

/** Render the PIN dot indicators during confirm entry */
function updateSetupDots() {
  setupDots.forEach((dot, i) => {
    dot.classList.toggle('filled', i < setupState.confirmEntry.length);
  });
}

/** Append a digit to the confirm-PIN entry */
function setupAddDigit(digit) {
  if (setupState.confirmEntry.length >= 4) return;
  setupState.confirmEntry += digit;
  updateSetupDots();

  // Auto-confirm when 4 digits are entered
  if (setupState.confirmEntry.length === 4) {
    setTimeout(finalizeSetup, 250);
  }
}

/** Remove last digit from confirm entry */
function setupRemoveDigit() {
  setupState.confirmEntry = setupState.confirmEntry.slice(0, -1);
  updateSetupDots();
}

/** Check if confirmation matches and, if so, persist the PIN */
function finalizeSetup() {
  if (setupState.confirmEntry !== setupState.chosenPin) {
    setupErrorEl.classList.remove('hidden');
    // Reset confirm entry so user can retry
    setupState.confirmEntry = '';
    updateSetupDots();
    return;
  }

  // ── PINs match — save hashed PIN and unlock ──
  savePin(setupState.chosenPin);
  state.pin = setupState.chosenPin;
  showToast('PIN set! Vault unlocked.', 'success');
  openVault();
}

/** Init setup screen button listeners */
function initSetupButtons() {
  document.querySelectorAll('.setup-pin-btn').forEach(btn => {
    const digit = btn.dataset.d;
    if (digit !== undefined) {
      btn.addEventListener('click', () => setupAddDigit(digit));
    }
  });

  document.getElementById('setup-backspace')?.addEventListener('click', setupRemoveDigit);

  document.getElementById('btn-cancel-setup')?.addEventListener('click', () => {
    showScreen(document.getElementById('screen-calculator'));
    calcClear();
  });
}

/* ============================================================
   § 9. SCREEN NAVIGATION
   ============================================================ */

const screenCalculator = document.getElementById('screen-calculator');
const screenVault      = document.getElementById('screen-vault');

/**
 * Show a given screen and hide all others.
 *
 * KEY FIX: We rely purely on our custom CSS classes:
 *   .screen        { display: none !important }   ← hides even with Tailwind flex/block
 *   .screen-active { display: flex !important }   ← shows the target
 *
 * We do NOT set inline styles (which lose to !important in class rules)
 * and we do NOT use Tailwind's `hidden` class on screen elements.
 */
function showScreen(targetScreen) {
  // Hide every screen
  document.querySelectorAll('.screen, .screen-active').forEach(s => {
    s.classList.remove('screen-active');
    s.classList.add('screen');
  });

  // Show the target screen
  targetScreen.classList.remove('screen');
  targetScreen.classList.add('screen-active');

  // Re-trigger fade-in animation
  targetScreen.style.animation = 'none';
  requestAnimationFrame(() => {
    targetScreen.style.animation = '';
  });
}

/* ============================================================
   § 10. VAULT OPEN / LOCK
   ============================================================ */

/** Open the vault dashboard and load the gallery */
function openVault() {
  showScreen(screenVault);
  calcClear();
  renderGallery();
}

/** Lock the vault: clear PIN from memory and return to calculator */
function lockVault() {
  // Revoke any open object URLs to free memory
  revokeCurrentObjectUrl();

  // Clear PIN from memory — CRITICAL for security
  state.pin = null;

  // Close any open modals
  closeAllModals();

  // Return to calculator
  showScreen(screenCalculator);
  calcClear();
  showToast('Vault locked', 'info');
}

/* ============================================================
   § 11. GALLERY RENDERING
   ============================================================ */

const galleryLoading = document.getElementById('gallery-loading');
const galleryEmpty   = document.getElementById('gallery-empty');
const galleryGrid    = document.getElementById('gallery-grid');
const emptyLabel     = document.getElementById('empty-label');

/**
 * Load and render the gallery for the active tab.
 * Files are queried from IndexedDB and thumbnails are
 * decrypted on demand (lazy decryption).
 */
async function renderGallery() {
  // Show loading state
  galleryLoading.classList.remove('hidden');
  galleryEmpty.classList.add('hidden');
  galleryGrid.classList.add('hidden');
  galleryGrid.innerHTML = '';

  try {
    // Determine MIME types for the active tab
    const targetCategory = state.activeTab; // 'images' | 'videos'
    const validMimes = Object.entries(ACCEPTED_TYPES)
      .filter(([, cat]) => cat === targetCategory)
      .map(([mime]) => mime);

    // Fetch all records matching the active tab's MIME types
    const records = await db.files
      .where('mimeType')
      .anyOf(validMimes)
      .reverse() // newest first
      .toArray();

    galleryLoading.classList.add('hidden');

    if (records.length === 0) {
      emptyLabel.textContent = targetCategory === 'images' ? 'No images yet' : 'No videos yet';
      galleryEmpty.classList.remove('hidden');
      return;
    }

    // Build gallery cards
    galleryGrid.classList.remove('hidden');

    // Save current visible files for lightbox navigation
    state.lightboxFiles = records.map(r => ({
      id: r.id,
      name: r.name,
      mimeType: r.mimeType,
    }));

    // Render each card (thumbnail decryption is async)
    records.forEach((record, index) => {
      const card = createGalleryCard(record, index);
      galleryGrid.appendChild(card);
      // Decrypt and render the thumbnail asynchronously
      populateThumbnail(card, record);
    });

  } catch (err) {
    galleryLoading.classList.add('hidden');
    console.error('[Vault] Gallery render error:', err);
    showToast('Failed to load gallery', 'error');
  }
}

/**
 * Create a DOM card element for a gallery record.
 * The thumbnail is populated separately by populateThumbnail().
 */
function createGalleryCard(record, index) {
  const card = document.createElement('div');
  card.className = 'gallery-card gallery-card-loading';
  card.dataset.id = record.id;
  card.dataset.index = index;

  const isVideo = record.mimeType === 'video/mp4';

  card.innerHTML = `
    <div class="w-full h-full flex items-center justify-center">
      <div class="spinner-sm"></div>
    </div>
    ${isVideo ? '<div class="gallery-video-badge">MP4</div>' : ''}
    <div class="gallery-overlay">
      <button class="gallery-delete-btn" title="Delete" data-id="${record.id}">
        <svg class="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
        </svg>
      </button>
    </div>
  `;

  // Open lightbox on card click (but not on the delete button)
  card.addEventListener('click', (e) => {
    if (e.target.closest('.gallery-delete-btn')) return;
    state.lightboxIndex = index;
    openLightbox(index);
  });

  // Delete button
  card.querySelector('.gallery-delete-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteFile(record.id, card);
  });

  return card;
}

/**
 * Decrypt and render a gallery card's thumbnail.
 * For images: decrypts to Blob → img src.
 * For videos: decrypts to Blob → video thumbnail via canvas.
 */
async function populateThumbnail(card, record) {
  try {
    const blob = decryptFile(record.encryptedData, state.pin, record.mimeType);

    if (!blob) {
      card.innerHTML = '<p class="text-xs text-red-400 text-center p-2">Decrypt error</p>';
      return;
    }

    const url = URL.createObjectURL(blob);
    card.classList.remove('gallery-card-loading');

    if (record.mimeType === 'video/mp4') {
      // Generate a video thumbnail via a hidden video element + canvas
      renderVideoThumbnail(card, url, record);
    } else {
      // Image thumbnail
      const img = document.createElement('img');
      img.className = 'gallery-thumb';
      img.alt = record.name;
      img.src = url;
      img.onload = () => URL.revokeObjectURL(url); // revoke after render
      card.innerHTML = '';
      card.appendChild(img);
      rebuildCardOverlay(card, record);
    }
  } catch (err) {
    console.warn('[Vault] Thumbnail error:', err);
    card.innerHTML = '<p class="text-xs text-red-400 text-center p-2">Error</p>';
  }
}

/**
 * Render the first frame of a video as a static thumbnail using canvas.
 * Revokes the object URL after capture to free memory.
 */
function renderVideoThumbnail(card, videoUrl, record) {
  const video = document.createElement('video');
  video.src = videoUrl;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';

  video.addEventListener('loadedmetadata', () => {
    // Seek to 10% of the video for a representative frame
    video.currentTime = Math.min(video.duration * 0.1, 5);
  });

  video.addEventListener('seeked', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');

    // Draw centred and cropped square thumbnail
    const ratio = video.videoWidth / video.videoHeight;
    let sx = 0, sy = 0, sw = video.videoWidth, sh = video.videoHeight;
    if (ratio > 1) {
      sx = (video.videoWidth - video.videoHeight) / 2;
      sw = video.videoHeight;
    } else {
      sy = (video.videoHeight - video.videoWidth) / 2;
      sh = video.videoWidth;
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, 300, 300);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
    URL.revokeObjectURL(videoUrl); // free the blob URL

    const img = document.createElement('img');
    img.className = 'gallery-thumb';
    img.src = dataUrl;
    img.alt = record.name;

    card.innerHTML = '';
    card.appendChild(img);
    card.insertAdjacentHTML('beforeend', '<div class="gallery-video-badge">MP4</div>');
    rebuildCardOverlay(card, record);
  });

  video.addEventListener('error', () => {
    URL.revokeObjectURL(videoUrl);
    card.innerHTML = '<p class="text-xs text-white/30 text-center p-2">Preview unavailable</p>';
    rebuildCardOverlay(card, record);
  });
}

/** Re-append the delete overlay HTML after thumbnail population */
function rebuildCardOverlay(card, record) {
  card.insertAdjacentHTML('beforeend', `
    <div class="gallery-overlay">
      <button class="gallery-delete-btn" title="Delete" data-id="${record.id}">
        <svg class="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
        </svg>
      </button>
    </div>
  `);

  card.querySelector('.gallery-delete-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteFile(record.id, card);
  });
}

/* ============================================================
   § 12. FILE DELETION
   ============================================================ */

/**
 * Delete a file from IndexedDB.
 * Animates the card out before removing it from the DOM.
 *
 * @param {number} id   - Dexie auto-increment record id
 * @param {Element} card - The gallery card DOM element
 */
async function deleteFile(id, card) {
  try {
    await db.files.delete(id);

    // Animate removal
    card.style.transition = 'opacity 0.25s, transform 0.25s';
    card.style.opacity = '0';
    card.style.transform = 'scale(0.8)';
    setTimeout(() => {
      card.remove();
      // If the grid is now empty, show empty state
      if (galleryGrid.children.length === 0) {
        galleryGrid.classList.add('hidden');
        galleryEmpty.classList.remove('hidden');
      }
    }, 300);

    // Remove from lightbox file list
    state.lightboxFiles = state.lightboxFiles.filter(f => f.id !== id);

    showToast('File deleted', 'success');
  } catch (err) {
    console.error('[Vault] Delete error:', err);
    showToast('Delete failed', 'error');
  }
}

/* ============================================================
   § 13. FILE UPLOAD & ENCRYPTION
   ============================================================ */

const modalUpload   = document.getElementById('modal-upload');
const dropZone      = document.getElementById('drop-zone');
const fileInput     = document.getElementById('file-input');
const progressList  = document.getElementById('upload-progress-list');
const uploadError   = document.getElementById('upload-error');

/** Open the upload modal */
function openUploadModal() {
  progressList.innerHTML = '';
  uploadError.classList.add('hidden');
  modalUpload.classList.remove('hidden');
}

/** Close the upload modal */
function closeUploadModal() {
  modalUpload.classList.add('hidden');
}

/** Trigger the hidden file input */
dropZone.addEventListener('click', () => fileInput.click());

/** Handle files selected via the browser dialog */
fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) processFiles(Array.from(fileInput.files));
  fileInput.value = ''; // reset so same file can be re-selected
});

/** Drag-and-drop event handlers */
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-active');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-active'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-active');
  const files = Array.from(e.dataTransfer.files);
  processFiles(files);
});

/**
 * Process an array of File objects:
 * 1. Validate MIME type
 * 2. Read as ArrayBuffer
 * 3. Encrypt with CryptoJS AES
 * 4. Store in IndexedDB via Dexie
 *
 * @param {File[]} files
 */
async function processFiles(files) {
  uploadError.classList.add('hidden');

  for (const file of files) {
    // ── Validate file type ──
    if (!ACCEPTED_TYPES[file.type]) {
      addProgressItem(file.name, 'Invalid type', 'error');
      continue;
    }

    const item = addProgressItem(file.name, 'Encrypting…', 'pending');

    try {
      // ── Read file as ArrayBuffer ──
      const arrayBuffer = await readFileAsArrayBuffer(file);

      // ── Encrypt ──
      // Note: for large files (>50 MB) this may take a few seconds.
      const encryptedData = encryptFile(arrayBuffer, state.pin);

      // ── Store in IndexedDB ──
      await db.files.add({
        name:          file.name,
        mimeType:      file.type,
        size:          file.size,
        addedAt:       Date.now(),
        encryptedData: encryptedData, // CryptoJS AES ciphertext string
      });

      setProgressItem(item, 'Saved ✓', 'done');
    } catch (err) {
      // Handle storage quota exceeded
      if (err.name === 'QuotaExceededError' || (err.name === 'DOMException' && err.code === 22)) {
        setProgressItem(item, 'Storage full!', 'error');
        showToast('Storage quota exceeded. Free up browser data.', 'error');
      } else {
        setProgressItem(item, 'Error', 'error');
        console.error('[Vault] Upload error:', err);
      }
    }
  }

  // Refresh gallery after all uploads
  renderGallery();
}

/**
 * Read a File as an ArrayBuffer (Promise wrapper around FileReader).
 * @param {File} file
 * @returns {Promise<ArrayBuffer>}
 */
function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('FileReader error'));
    reader.readAsArrayBuffer(file);
  });
}

/** Add a new item to the upload progress list */
function addProgressItem(name, status, type) {
  const item = document.createElement('div');
  item.className = 'upload-item';
  item.innerHTML = `
    <div class="spinner-sm flex-shrink-0" ${type !== 'pending' ? 'style="display:none"' : ''}></div>
    <span class="upload-item-name" title="${name}">${name}</span>
    <span class="upload-item-status ${type}">${status}</span>
  `;
  progressList.appendChild(item);
  return item;
}

/** Update an existing progress list item */
function setProgressItem(item, status, type) {
  const spinner = item.querySelector('.spinner-sm');
  if (spinner) spinner.style.display = 'none';
  const statusEl = item.querySelector('.upload-item-status');
  if (statusEl) {
    statusEl.textContent = status;
    statusEl.className = `upload-item-status ${type}`;
  }
}

/* ============================================================
   § 14. LIGHTBOX (Full-size Image / Video Viewer)
   ============================================================ */

const modalLightbox   = document.getElementById('modal-lightbox');
const lightboxImg     = document.getElementById('lightbox-img');
const lightboxVideo   = document.getElementById('lightbox-video');
const lightboxSpinner = document.getElementById('lightbox-spinner');
const lightboxFilename= document.getElementById('lightbox-filename');
const lightboxCounter = document.getElementById('lightbox-counter');

/** Revoke current object URL to free memory */
function revokeCurrentObjectUrl() {
  if (state.currentObjectUrl) {
    URL.revokeObjectURL(state.currentObjectUrl);
    state.currentObjectUrl = null;
  }
}

/**
 * Open the lightbox at a given gallery index.
 * Decrypts the file from IndexedDB on demand.
 *
 * @param {number} index - Index into state.lightboxFiles
 */
async function openLightbox(index) {
  if (index < 0 || index >= state.lightboxFiles.length) return;

  state.lightboxIndex = index;
  const fileRef = state.lightboxFiles[index];

  // Show spinner, hide media
  lightboxSpinner.classList.remove('hidden');
  lightboxImg.classList.add('hidden');
  lightboxVideo.classList.add('hidden');

  // Stop any playing video
  lightboxVideo.pause();
  lightboxVideo.src = '';
  lightboxImg.src = '';

  // Revoke previous URL
  revokeCurrentObjectUrl();

  modalLightbox.classList.remove('hidden');
  lightboxFilename.textContent = fileRef.name;
  lightboxCounter.textContent  = `${index + 1} / ${state.lightboxFiles.length}`;

  try {
    // Fetch the encrypted record from IndexedDB
    const record = await db.files.get(fileRef.id);
    if (!record) throw new Error('Record not found');

    // Decrypt to Blob
    const blob = decryptFile(record.encryptedData, state.pin, record.mimeType);
    if (!blob) throw new Error('Decryption failed — PIN mismatch?');

    // Create object URL (revoked when lightbox closes or navigates)
    const url = URL.createObjectURL(blob);
    state.currentObjectUrl = url;

    lightboxSpinner.classList.add('hidden');

    if (record.mimeType === 'video/mp4') {
      lightboxVideo.src = url;
      lightboxVideo.classList.remove('hidden');
    } else {
      lightboxImg.src = url;
      lightboxImg.alt = record.name;
      lightboxImg.classList.remove('hidden');
    }
  } catch (err) {
    lightboxSpinner.classList.add('hidden');
    console.error('[Vault] Lightbox error:', err);
    showToast('Could not open file', 'error');
    closeLightbox();
  }
}

/** Close the lightbox and clean up */
function closeLightbox() {
  modalLightbox.classList.add('hidden');
  lightboxVideo.pause();
  lightboxVideo.src = '';
  lightboxImg.src = '';
  revokeCurrentObjectUrl();
}

/** Navigate to the next file in the lightbox */
function lightboxNext() {
  const next = (state.lightboxIndex + 1) % state.lightboxFiles.length;
  openLightbox(next);
}

/** Navigate to the previous file in the lightbox */
function lightboxPrev() {
  const prev = (state.lightboxIndex - 1 + state.lightboxFiles.length) % state.lightboxFiles.length;
  openLightbox(prev);
}

/** Keyboard navigation for lightbox */
function initLightboxKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (modalLightbox.classList.contains('hidden')) return;
    if (e.key === 'ArrowRight') lightboxNext();
    if (e.key === 'ArrowLeft')  lightboxPrev();
    if (e.key === 'Escape')     closeLightbox();
  });
}

/* ============================================================
   § 15. SETTINGS MODAL
   ============================================================ */

const modalSettings = document.getElementById('modal-settings');
const storageInfoEl = document.getElementById('storage-info');

/** Open the settings modal and refresh storage info */
async function openSettingsModal() {
  modalSettings.classList.remove('hidden');
  updateStorageInfo();
}

/** Close the settings modal */
function closeSettingsModal() {
  modalSettings.classList.add('hidden');
}

/** Display storage usage via StorageManager API */
async function updateStorageInfo() {
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      const used  = formatSize(estimate.usage  || 0);
      const quota = formatSize(estimate.quota   || 0);
      const pct   = estimate.quota
        ? ((estimate.usage / estimate.quota) * 100).toFixed(1)
        : '?';
      storageInfoEl.textContent = `${used} used of ${quota} (${pct}%) — IndexedDB`;
    } catch {
      storageInfoEl.textContent = 'Storage estimate unavailable in this browser.';
    }
  } else {
    storageInfoEl.textContent = 'StorageManager API not supported.';
  }
}

/* ============================================================
   § 16. SOURCE CODE BACKUP (JSZip)
   ============================================================ */

const downloadBtnText = document.getElementById('download-btn-text');

/**
 * Bundle index.html, style.css, and app.js into a .zip file
 * and trigger a browser download — entirely client-side.
 *
 * Uses JSZip to create the archive and `URL.createObjectURL`
 * to trigger the download without any server.
 */
async function downloadSourceCode() {
  downloadBtnText.textContent = 'Bundling…';

  try {
    const zip = new JSZip();

    // Fetch each source file from the same origin
    const [htmlRes, cssRes, jsRes] = await Promise.all([
      fetch('/index.html'),
      fetch('/style.css'),
      fetch('/app.js'),
    ]);

    if (!htmlRes.ok || !cssRes.ok || !jsRes.ok) {
      throw new Error('One or more source files could not be fetched.');
    }

    const [htmlText, cssText, jsText] = await Promise.all([
      htmlRes.text(),
      cssRes.text(),
      jsRes.text(),
    ]);

    zip.file('index.html', htmlText);
    zip.file('style.css',  cssText);
    zip.file('app.js',     jsText);

    // Add a simple README
    zip.file('README.txt', [
      'SECRET MEDIA VAULT — Source Backup',
      '====================================',
      'To use:',
      '  1. Upload index.html, style.css, and app.js to any static host',
      '     (Netlify, Vercel, GitHub Pages, or just open index.html locally).',
      '  2. Your PIN and encrypted files stay in THIS browser\'s IndexedDB.',
      '     They will NOT transfer to a new device/browser automatically.',
      '',
      'WARNING: Clearing browser data deletes your vault permanently.',
    ].join('\n'));

    const blob = await zip.generateAsync({ type: 'blob' });
    const url  = URL.createObjectURL(blob);

    // Trigger download
    const a = document.createElement('a');
    a.href = url;
    a.download = 'secret-vault-source.zip';
    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast('Source downloaded!', 'success');
  } catch (err) {
    console.error('[Vault] Source download error:', err);
    showToast('Download failed: ' + err.message, 'error');
  } finally {
    downloadBtnText.textContent = 'Download .zip';
  }
}

/* ============================================================
   § 17. VAULT WIPE
   ============================================================ */

const modalConfirmWipe = document.getElementById('modal-confirm-wipe');

/** Show wipe confirmation dialog */
function openWipeConfirm() {
  closeSettingsModal();
  modalConfirmWipe.classList.remove('hidden');
}

/** Cancel wipe */
function cancelWipe() {
  modalConfirmWipe.classList.add('hidden');
}

/**
 * Permanently delete all encrypted files, clear the stored
 * PIN hash, and return the user to the calculator screen.
 */
async function confirmWipe() {
  try {
    // Delete all records from IndexedDB
    await db.files.clear();

    // Clear PIN hash from localStorage
    clearStoredPin();

    // Clear in-memory PIN
    state.pin = null;

    // Close all modals and return to lock screen
    closeAllModals();
    showScreen(screenCalculator);
    calcClear();
    showToast('Vault wiped. All data deleted.', 'info');
  } catch (err) {
    console.error('[Vault] Wipe error:', err);
    showToast('Wipe failed', 'error');
  }
}

/* ============================================================
   § 18. MODAL UTILITIES
   ============================================================ */

/** Close all open modals */
function closeAllModals() {
  [modalUpload, modalSettings, modalLightbox, modalConfirmWipe].forEach(m => {
    m.classList.add('hidden');
  });
  revokeCurrentObjectUrl();
}

/* ============================================================
   § 19. TOAST NOTIFICATIONS
   ============================================================ */

const toastContainer = document.getElementById('toast-container');

/**
 * Show a brief toast notification.
 * @param {string} message - Text to display
 * @param {'success'|'error'|'info'} type - Visual style
 * @param {number} duration - Auto-dismiss delay in ms (default 2500)
 */
function showToast(message, type = 'info', duration = 2500) {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icon = {
    success: '✓',
    error:   '✕',
    info:    'ℹ',
  }[type] || 'ℹ';

  toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 280);
  }, duration);
}

/* ============================================================
   § 20. TAB SWITCHING
   ============================================================ */

const tabImages = document.getElementById('tab-images');
const tabVideos = document.getElementById('tab-videos');

function switchTab(tab) {
  state.activeTab = tab;

  if (tab === 'images') {
    tabImages.classList.add('vault-tab-active');
    tabVideos.classList.remove('vault-tab-active');
  } else {
    tabVideos.classList.add('vault-tab-active');
    tabImages.classList.remove('vault-tab-active');
  }

  renderGallery();
}

/* ============================================================
   § 21. EVENT LISTENERS
   ============================================================ */

function initEventListeners() {
  // ── Calculator buttons ──────────────────────────────────
  initCalculatorButtons();

  // ── PIN Setup screen ────────────────────────────────────
  initSetupButtons();

  // ── Vault nav ───────────────────────────────────────────
  document.getElementById('btn-lock')?.addEventListener('click', lockVault);
  document.getElementById('btn-open-upload')?.addEventListener('click', openUploadModal);
  document.getElementById('btn-open-settings')?.addEventListener('click', openSettingsModal);

  // ── Tabs ────────────────────────────────────────────────
  tabImages.addEventListener('click', () => switchTab('images'));
  tabVideos.addEventListener('click', () => switchTab('videos'));

  // ── Empty state upload shortcut ──────────────────────────
  document.getElementById('btn-empty-upload')?.addEventListener('click', openUploadModal);

  // ── Upload modal ─────────────────────────────────────────
  document.getElementById('btn-close-upload')?.addEventListener('click', closeUploadModal);

  // ── Lightbox ─────────────────────────────────────────────
  document.getElementById('btn-close-lightbox')?.addEventListener('click', closeLightbox);
  document.getElementById('lightbox-backdrop')?.addEventListener('click', closeLightbox);
  document.getElementById('lightbox-next')?.addEventListener('click', lightboxNext);
  document.getElementById('lightbox-prev')?.addEventListener('click', lightboxPrev);
  initLightboxKeyboard();

  // ── Settings modal ───────────────────────────────────────
  document.getElementById('btn-close-settings')?.addEventListener('click', closeSettingsModal);
  document.getElementById('btn-download-source')?.addEventListener('click', downloadSourceCode);
  document.getElementById('btn-wipe-vault')?.addEventListener('click', openWipeConfirm);

  // ── Wipe confirmation ─────────────────────────────────────
  document.getElementById('btn-cancel-wipe')?.addEventListener('click', cancelWipe);
  document.getElementById('btn-confirm-wipe')?.addEventListener('click', confirmWipe);

  // ── Swipe gestures for lightbox (mobile) ──────────────────
  let touchStartX = 0;
  modalLightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  modalLightbox.addEventListener('touchend', (e) => {
    const delta = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(delta) > 50) {
      delta < 0 ? lightboxNext() : lightboxPrev();
    }
  }, { passive: true });
}

/* ============================================================
   § 22. LOADING SCREEN
   ============================================================ */

/**
 * Run the intro loading animation, then call `onComplete` when done.
 * Shows a fake progress bar that fills over ~2 seconds.
 */
function runLoadingScreen(onComplete) {
  const loadingEl   = document.getElementById('loading-screen');
  const loadingBar  = document.getElementById('loading-bar');
  const loadingText = document.getElementById('loading-status');

  const steps = [
    { pct: 30, text: 'Checking IndexedDB…',      delay: 300  },
    { pct: 60, text: 'Loading encryption keys…', delay: 700  },
    { pct: 85, text: 'Verifying vault…',         delay: 1100 },
    { pct: 100, text: 'Ready.',                  delay: 1600 },
  ];

  steps.forEach(({ pct, text, delay }) => {
    setTimeout(() => {
      loadingBar.style.width = pct + '%';
      loadingText.textContent = text;
    }, delay);
  });

  // Fade out and remove loading screen after 2.2s
  setTimeout(() => {
    loadingEl.classList.add('loading-screen-out');
    setTimeout(() => {
      loadingEl.style.display = 'none';
      onComplete();
    }, 600); // matches CSS animation duration
  }, 2100);
}

/* ============================================================
   § 23. WHATSAPP POPUP
   ============================================================ */

/**
 * Show the WhatsApp channel join popup.
 * Calls `onDismiss` when the user closes it.
 */
function showWhatsAppPopup(onDismiss) {
  const modal = document.getElementById('modal-whatsapp');
  modal.classList.remove('hidden');

  // Dismiss button
  document.getElementById('wa-dismiss-btn').addEventListener('click', () => {
    modal.classList.add('hidden');
    onDismiss();
  });

  // Also dismiss when clicking the join button (they've seen it)
  modal.querySelector('.wa-join-btn')?.addEventListener('click', () => {
    setTimeout(() => {
      modal.classList.add('hidden');
      onDismiss();
    }, 400);
  });
}

/* ============================================================
   § 24. INIT (Bootstrap)
   ============================================================ */

/**
 * Bootstrap the application.
 * Sequence: Loading screen → WhatsApp popup → Calculator (lock screen).
 * The vault is only accessible after correct PIN entry.
 */
function init() {
  // Attach all event listeners first (so UI is ready when screens appear)
  initEventListeners();

  // 1. Run loading animation
  runLoadingScreen(() => {
    // 2. After loading, show WhatsApp popup
    showWhatsAppPopup(() => {
      // 3. After popup dismissed, show the calculator (lock screen)
      showScreen(screenCalculator);
      updateCalcDisplay();
    });
  });
}

// Start the app once the DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
