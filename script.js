// DOM Elements
const input = document.getElementById('input');
const output = document.getElementById('output');
const charsetSelect = document.getElementById('charset');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const errorEl = document.getElementById('error');
const inputCount = document.getElementById('inputCount');
const outputCount = document.getElementById('outputCount');
const modeRadios = document.querySelectorAll('input[name="mode"]');

// Convert string to Uint8Array based on charset
function stringToUint8Array(str, charset) {
  if (charset === 'utf-8') {
    return new TextEncoder().encode(str);
  } else if (charset === 'utf-16') {
    return new TextEncoder('utf-16le').encode(str);
  } else {
    // For ASCII and ISO-8859-1, treat each char as one byte
    const bytes = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      bytes[i] = str.charCodeAt(i) & 0xFF;
    }
    return bytes;
  }
}

// Convert Uint8Array to string based on charset
function uint8ArrayToString(bytes, charset) {
  if (charset === 'utf-8' || charset === 'iso-8859-1') {
    return new TextDecoder(charset).decode(bytes);
  } else if (charset === 'utf-16') {
    return new TextDecoder('utf-16le').decode(bytes);
  }
  // Fallback
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return str;
}

// Encode text to Base64 with proper UTF-8 support
function encodeToBase64(text, charset) {
  if (charset === 'utf-8') {
    // Use encodeURIComponent trick for reliable UTF-8 encoding across all browsers
    const utf8Escaped = encodeURIComponent(text)
      .replace(/%([0-9A-F]{2})/g, function(match, p1) {
        return String.fromCharCode(parseInt(p1, 16));
      });
    return btoa(utf8Escaped);
  } else if (charset === 'utf-16') {
    // UTF-16LE encoding: each character as 2 bytes (little endian)
    let binary = '';
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      binary += String.fromCharCode(code & 0xFF);          // low byte
      binary += String.fromCharCode((code >> 8) & 0xFF);  // high byte
    }
    return btoa(binary);
  } else {
    // ASCII / ISO-8859-1: single byte per char, must be <= 255
    let binary = '';
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (code > 255) {
        throw new Error(`Character '${text[i]}' (code ${code}) cannot be encoded in ${charset}`);
      }
      binary += String.fromCharCode(code);
    }
    return btoa(binary);
  }
}

// Decode Base64 to text
function decodeFromBase64(base64, charset) {
  const binary = atob(base64);

  if (charset === 'utf-8') {
    // Convert binary string to percent-escaped UTF-8, then decodeURIComponent
    let percentEscaped = '';
    for (let i = 0; i < binary.length; i++) {
      percentEscaped += '%' + ('00' + binary.charCodeAt(i).toString(16)).slice(-2);
    }
    return decodeURIComponent(percentEscaped);
  } else if (charset === 'utf-16') {
    // UTF-16LE decoding: read pairs of bytes as 16-bit code units
    let result = '';
    for (let i = 0; i < binary.length; i += 2) {
      const low = binary.charCodeAt(i);
      const high = binary.charCodeAt(i + 1) || 0;
      result += String.fromCharCode(low | (high << 8));
    }
    return result;
  } else {
    // ASCII / ISO-8859-1: each byte directly becomes a character
    return binary;
  }
}

// Get current mode from radio buttons
function getSelectedMode() {
  return document.querySelector('input[name="mode"]:checked').value;
}

// Main conversion function
function convert() {
  const text = input.value;
  const charset = charsetSelect.value;
  const mode = getSelectedMode();

  if (!text) {
    output.value = '';
    updateCounts();
    hideError();
    return;
  }

  try {
    let result;
    if (mode === 'decode') {
      result = decodeFromBase64(text, charset);
    } else {
      result = encodeToBase64(text, charset);
    }
    output.value = result;
    hideError();
  } catch (e) {
    showError(mode === 'decode'
      ? 'Invalid Base64 input'
      : 'Failed to encode. Check for invalid characters.');
    output.value = '';
  }

  updateCounts();
}

// Update character counts
function updateCounts() {
  inputCount.textContent = `${input.value.length} character${input.value.length !== 1 ? 's' : ''}`;
  outputCount.textContent = `${output.value.length} character${output.value.length !== 1 ? 's' : ''}`;
}

// Copy to clipboard
async function copyToClipboard() {
  if (!output.value) {
    return;
  }

  try {
    await navigator.clipboard.writeText(output.value);
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    copyBtn.classList.add('btn-success');
    setTimeout(() => {
      copyBtn.textContent = originalText;
      copyBtn.classList.remove('btn-success');
    }, 1500);
  } catch (err) {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = output.value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      const originalText = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      copyBtn.classList.add('btn-success');
      setTimeout(() => {
        copyBtn.textContent = originalText;
        copyBtn.classList.remove('btn-success');
      }, 1500);
    } catch (e) {
      showError('Failed to copy to clipboard');
    }
    document.body.removeChild(textarea);
  }
}

// Clear all fields
function clearAll() {
  input.value = '';
  output.value = '';
  updateCounts();
  hideError();
}

// Show error message
function showError(msg) {
  errorEl.textContent = msg;
  errorEl.classList.remove('hidden');
}

// Hide error message
function hideError() {
  errorEl.classList.add('hidden');
}

// Event Listeners
input.addEventListener('input', convert);
charsetSelect.addEventListener('change', convert);
modeRadios.forEach(radio => {
  radio.addEventListener('change', convert);
});
copyBtn.addEventListener('click', copyToClipboard);
clearBtn.addEventListener('click', clearAll);

// Initial setup
updateCounts();
