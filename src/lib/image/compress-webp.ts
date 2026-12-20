/**
 * Mengompresi gambar di sisi client menjadi WebP (< 300 KB) menggunakan HTMLCanvasElement.
 * Memiliki graceful fallback jika format atau canvas tidak didukung browser.
 */
export async function compressImageToWebp(
  file: File,
  options?: { maxBytes?: number; maxDimension?: number }
): Promise<{ blob: Blob; fileName: string; mimeType: string }> {
  const maxBytes = options?.maxBytes ?? 300 * 1024;
  const maxDimension = options?.maxDimension ?? 1000;

  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, atau WebP).');
  }

  const imageBitmap = await loadHtmlImage(file);
  let targetWidth = imageBitmap.width;
  let targetHeight = imageBitmap.height;

  if (targetWidth > maxDimension || targetHeight > maxDimension) {
    const ratio = Math.min(maxDimension / targetWidth, maxDimension / targetHeight);
    targetWidth = Math.max(1, Math.round(targetWidth * ratio));
    targetHeight = Math.max(1, Math.round(targetHeight * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar.');
  }

  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);

  const qualities = [0.82, 0.72, 0.6, 0.48, 0.36];
  let resultBlob: Blob | null = null;

  for (const q of qualities) {
    const candidate = await canvasToBlob(canvas, 'image/webp', q);
    if (candidate) {
      resultBlob = candidate;
      if (candidate.size <= maxBytes) {
        break;
      }
    }
  }

  // Jika masih > maxBytes, perkecil dimensi 75% lalu kompresi ulang
  if (resultBlob && resultBlob.size > maxBytes) {
    const smallerCanvas = document.createElement('canvas');
    smallerCanvas.width = Math.max(1, Math.round(targetWidth * 0.75));
    smallerCanvas.height = Math.max(1, Math.round(targetHeight * 0.75));
    const smallCtx = smallerCanvas.getContext('2d');
    if (smallCtx) {
      smallCtx.drawImage(canvas, 0, 0, smallerCanvas.width, smallerCanvas.height);
      const smallerBlob = await canvasToBlob(smallerCanvas, 'image/webp', 0.55);
      if (smallerBlob) {
        resultBlob = smallerBlob;
      }
    }
  }

  const uniqueSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  if (!resultBlob) {
    if (file.size <= 512 * 1024) {
      return {
        blob: file,
        fileName: `${Date.now()}-${uniqueSuffix}.jpg`,
        mimeType: file.type || 'image/jpeg',
      };
    }
    throw new Error('Gagal mengompresi foto bukti. Coba pilih foto berukuran lebih kecil.');
  }

  return {
    blob: resultBlob,
    fileName: `${Date.now()}-${uniqueSuffix}.webp`,
    mimeType: resultBlob.type || 'image/webp',
  };
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca file gambar.'));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}
