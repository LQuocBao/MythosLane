/**
 * Compresses an uploaded File or Base64 data URL into a lightweight WebP/JPEG data URL.
 * - Supports both landscape and portrait images without distortion.
 * - Iteratively reduces quality until the output is under targetKB (default 200KB).
 * - Falls back to JPEG if WebP is not supported.
 */
export async function compressImage(
  source: File | string,
  maxWidth = 1600,
  maxHeight = 1600,
  quality = 0.85,
  targetKB = 200
): Promise<string> {
  return new Promise((resolve) => {
    // If plain URL (not base64 data URL), return directly
    if (typeof source === 'string' && !source.startsWith('data:image')) {
      resolve(source);
      return;
    }

    if (typeof window === 'undefined') {
      resolve(typeof source === 'string' ? source : '');
      return;
    }

    const img = new window.Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      // Scale down proportionally (preserve aspect ratio for both portrait & landscape)
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(typeof source === 'string' ? source : '');
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      // Check if browser supports WebP output
      const supportsWebP = canvas.toDataURL('image/webp', 0.9).startsWith('data:image/webp');
      const mimeType = supportsWebP ? 'image/webp' : 'image/jpeg';

      // Iteratively reduce quality until file size is below targetKB
      const targetBytes = targetKB * 1024;
      let q = quality;
      let dataUrl = canvas.toDataURL(mimeType, q);

      // Calculate approximate byte size of base64 data URL
      const getBytes = (url: string) => Math.round((url.length - (url.indexOf(',') + 1)) * 3 / 4);

      // Reduce quality in steps if still too large
      while (getBytes(dataUrl) > targetBytes && q > 0.3) {
        q = Math.round((q - 0.08) * 100) / 100;
        dataUrl = canvas.toDataURL(mimeType, q);
      }

      // Last resort: halve dimensions
      if (getBytes(dataUrl) > targetBytes * 1.5) {
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = Math.round(width * 0.6);
        smallCanvas.height = Math.round(height * 0.6);
        const smallCtx = smallCanvas.getContext('2d');
        if (smallCtx) {
          smallCtx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
          dataUrl = smallCanvas.toDataURL(mimeType, 0.7);
        }
      }

      resolve(dataUrl);
    };

    img.onerror = () => {
      resolve(typeof source === 'string' ? source : '');
    };

    if (typeof source === 'string') {
      img.src = source;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          img.src = e.target.result as string;
        } else {
          resolve('');
        }
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(source);
    }
  });
}

/**
 * Uploads a compressed Base64 image data URL to /api/upload (disk storage on VPS)
 * and returns the lightweight public path (e.g. "/uploads/story-123.webp").
 * Falls back to the original data URL if running on a read-only serverless filesystem.
 */
export async function uploadCompressedImage(
  dataUrl: string,
  prefix = "img"
): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith("data:image")) {
    return dataUrl;
  }

  try {
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataUrl, prefix }),
    });
    const data = await res.json();
    if (data?.success && typeof data.url === "string") {
      return data.url;
    }
  } catch (err) {
    console.warn("Image upload failed, falling back to compressed data URL:", err);
  }

  return dataUrl;
}
