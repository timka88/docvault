// Pure browser file import (.txt, .md, .docx via native DecompressionStream),
// base64 encoding for server/IndexedDB attachments, and styled A4 PDF print sheet.

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  const DS = (window as unknown as { DecompressionStream?: new (fmt: string) => TransformStream }).DecompressionStream;
  if (!DS) throw new Error('DECOMPRESSION_UNSUPPORTED');
  const stream = new Blob([compressed as unknown as BlobPart]).stream().pipeThrough(new DS('deflate-raw'));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

// Lightweight ZIP central-directory parser to read word/document.xml inside .docx
async function extractDocxInBrowser(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);

  // Locate End of Central Directory (0x06054b50)
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Invalid .docx archive');

  const cdOffset = view.getUint32(eocd + 16, true);
  const cdEntries = view.getUint16(eocd + 10, true);
  const decoder = new TextDecoder('utf-8');

  let ptr = cdOffset;
  for (let n = 0; n < cdEntries; n++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localOffset = view.getUint32(ptr + 42, true);
    const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));

    if (name === 'word/document.xml') {
      const lNameLen = view.getUint16(localOffset + 26, true);
      const lExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      const xmlBytes = method === 0 ? slice : method === 8 ? await inflateRaw(slice) : null;
      if (!xmlBytes) throw new Error('Unsupported ZIP compression method');
      const xmlText = decoder.decode(xmlBytes);
      const xmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
      const pNodes = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));
      const paras = pNodes.map((p) =>
        Array.from(p.getElementsByTagNameNS('*', 't'))
          .map((t) => t.textContent || '')
          .join(''),
      );
      return paras.join('\n').trim();
    }
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('word/document.xml not found');
}

export async function extractFileInBrowser(file: File): Promise<{ title: string; body: string }> {
  const name = file.name || 'document';
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.')).toLowerCase() : '';
  const title = name.replace(/\.[^.]+$/, '').trim() || 'Document';

  if (ext === '.txt' || ext === '.md' || ext === '.csv' || ext === '.json' || ext === '.log') {
    return { title, body: (await file.text()).trim() };
  }
  if (ext === '.docx') {
    const body = await extractDocxInBrowser(file);
    return { title, body };
  }
  throw new Error(`UNSUPPORTED_BROWSER:${ext}`);
}

const escHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

export function printStyledPdf(title: string, meta: Array<[string, string]>, body: string): void {
  let sheet = document.getElementById('print-sheet');
  if (!sheet) {
    sheet = document.createElement('section');
    sheet.id = 'print-sheet';
    document.body.appendChild(sheet);
  }
  const metaHtml = meta.length
    ? `<div class="ps-meta">${meta
        .map(([k, v]) => `<div><span>${escHtml(k)}</span><strong>${escHtml(v)}</strong></div>`)
        .join('')}</div>`
    : '';
  sheet.innerHTML = `
    <div class="ps-head">
      <div class="ps-brand">DocVault</div>
      <h1>${escHtml(title)}</h1>
    </div>
    ${metaHtml}
    <div class="ps-body">${escHtml(body)}</div>
  `;
  window.print();
}
