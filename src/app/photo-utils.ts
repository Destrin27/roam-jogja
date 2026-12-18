const PHOTO_MAX_BYTES = 250_000;
const COVER_MAX_BYTES = 89_000;
const PHOTO_MAX_WIDTH = 1000;
const COVER_MAX_WIDTH = 800;

export function compressPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    return Promise.reject(new Error('File yang dipilih bukan gambar.'));
  }
  return compressBlob(file, PHOTO_MAX_WIDTH, PHOTO_MAX_BYTES);
}

export function compressCoverPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    return Promise.reject(new Error('File yang dipilih bukan gambar.'));
  }
  return compressBlob(file, COVER_MAX_WIDTH, COVER_MAX_BYTES);
}

async function compressBlob(blob: Blob, maxWidth: number, maxBytes: number): Promise<string> {
  const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, maxWidth / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas foto tidak dapat dibuat.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    let quality = 0.7;
    while (quality >= 0.01) {
      const compressed = await toJpegBlob(canvas, quality);
      if (compressed.size < maxBytes) {
        const dataUrl = await blobToDataUrl(compressed);
        if (dataUrl.length < 400000) return dataUrl;
      }
      quality = quality > 0.1
        ? Number((quality - 0.1).toFixed(2))
        : Math.max(0.01, Number((quality / 2).toFixed(3)));
    }

    throw new Error('Foto tidak dapat dikompres di bawah batas ukuran.');
  } finally {
    bitmap.close();
  }
}

function toJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Foto gagal dikompres.'));
    }, 'image/jpeg', quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Foto hasil kompresi tidak dapat dibaca.'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Foto hasil kompresi tidak dapat dibaca.'));
    reader.readAsDataURL(blob);
  });
}
