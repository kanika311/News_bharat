"use client";

/**
 * Compress any image file (regardless of original MB size) on the client
 * so it stays well under Vercel's 4.5MB serverless body limit.
 */
export async function compressImageToFile(
  file,
  { maxDim = 1600, targetMaxBytes = 2.5 * 1024 * 1024 } = {}
) {
  if (!file || typeof window === "undefined") return file;
  const mime = (file.type || "").toLowerCase();
  if (mime.includes("svg") || mime.includes("gif")) return file;
  if (!mime.startsWith("image/") && !/\.(jpe?g|png|webp|bmp|heic|heif|avif)$/i.test(file.name || "")) {
    return file;
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = async () => {
      try {
        const tryEncode = (dim, quality, format) =>
          new Promise((resBlob) => {
            let width = img.naturalWidth || img.width;
            let height = img.naturalHeight || img.height;
            if (!width || !height) {
              resBlob(null);
              return;
            }
            if (width > dim || height > dim) {
              if (width > height) {
                height = Math.max(1, Math.round((height * dim) / width));
                width = dim;
              } else {
                width = Math.max(1, Math.round((width * dim) / height));
                height = dim;
              }
            }
            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              resBlob(null);
              return;
            }
            ctx.drawImage(img, 0, 0, width, height);
            canvas.toBlob((blob) => resBlob(blob), format, quality);
          });

        const attempts = [
          [maxDim, 0.84, "image/webp"],
          [maxDim, 0.72, "image/webp"],
          [Math.min(maxDim, 1200), 0.65, "image/webp"],
          [Math.min(maxDim, 960), 0.58, "image/jpeg"],
        ];

        let bestBlob = null;
        for (const [dim, quality, format] of attempts) {
          const blob = await tryEncode(dim, quality, format);
          if (blob) {
            bestBlob = blob;
            if (blob.size <= targetMaxBytes) {
              break;
            }
          }
        }

        URL.revokeObjectURL(url);

        if (bestBlob && (bestBlob.size < file.size || file.size > targetMaxBytes)) {
          const ext = bestBlob.type === "image/jpeg" ? ".jpg" : ".webp";
          const baseName = (file.name || "photo").replace(/\.[^.]+$/, "");
          resolve(
            new File([bestBlob], `${baseName}${ext}`, {
              type: bestBlob.type || "image/webp",
              lastModified: Date.now(),
            })
          );
          return;
        }
        resolve(file);
      } catch {
        URL.revokeObjectURL(url);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };

    img.src = url;
  });
}

/**
 * Fallback: convert image file to a compressed WebP/JPEG data URL without reading huge raw base64 first.
 */
export async function compressImageToDataUrl(file, { maxDim = 1200, quality = 0.82 } = {}) {
  const compressed = await compressImageToFile(file, {
    maxDim,
    targetMaxBytes: 1.5 * 1024 * 1024,
  });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result || "");
    reader.onerror = () => reject(new Error("Failed to read compressed image"));
    reader.readAsDataURL(compressed);
  });
}

/**
 * Compress any photo client-side first, then upload to /api/media/upload.
 * Falls back to compressed data URL if server upload fails.
 */
export async function uploadImageWithCompression(rawFile, apiFetch) {
  const compressed = await compressImageToFile(rawFile);

  try {
    const formData = new FormData();
    formData.append("file", compressed);

    const res = await apiFetch("/api/media/upload", {
      method: "POST",
      body: formData,
      timeout: 45000,
    });

    if (res?.success && res?.url) {
      return res.url;
    }
    throw new Error(res?.message || "Image upload failed");
  } catch (err) {
    // Fallback to compressed data URL so user is never blocked
    const dataUrl = await compressImageToDataUrl(compressed);
    if (dataUrl) return dataUrl;
    throw err;
  }
}

/**
 * Upload a video file via direct Cloudinary signed upload (bypasses Vercel 4.5MB / timeout limits)
 * with live progress callback, or fallback to /api/media/upload when within limits.
 */
export async function uploadVideoFile(file, apiFetch, onProgress) {
  if (!file) throw new Error("No video file selected");

  if (onProgress) onProgress(5);

  const sigRes = await apiFetch("/api/media/signature", { timeout: 15000 }).catch(() => null);

  if (sigRes?.directUpload && sigRes.cloudName && sigRes.apiKey && sigRes.signature) {
    const uploadedUrl = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `https://api.cloudinary.com/v1_1/${sigRes.cloudName}/video/upload`);
      xhr.timeout = 300000; // 5 minutes

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0 && onProgress) {
          const pct = Math.min(98, Math.max(5, Math.round((ev.loaded / ev.total) * 100)));
          onProgress(pct);
        }
      };

      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText || "{}");
          if (xhr.status >= 200 && xhr.status < 300 && json.secure_url) {
            resolve(json.secure_url);
          } else {
            reject(new Error(json?.error?.message || `Video upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error(`Video upload failed (${xhr.status})`));
        }
      };

      xhr.onerror = () => reject(new Error("नेटवर्क त्रुटि: वीडियो अपलोड नहीं हो सका।"));
      xhr.ontimeout = () =>
        reject(new Error("वीडियो अपलोड में समय समाप्त हो गया। कृपया छोटा वीडियो या YouTube लिंक उपयोग करें।"));

      const cldForm = new FormData();
      cldForm.append("file", file);
      cldForm.append("api_key", sigRes.apiKey);
      cldForm.append("timestamp", String(sigRes.timestamp));
      cldForm.append("signature", sigRes.signature);
      cldForm.append("folder", sigRes.folder || "swar-media");
      xhr.send(cldForm);
    });

    // Register in Media Library (non-blocking)
    apiFetch("/api/media/register", {
      method: "POST",
      body: {
        url: uploadedUrl,
        filename: file.name,
        originalName: file.name,
        mimetype: file.type || "video/mp4",
        size: file.size,
        type: "video",
      },
    }).catch(() => {});

    if (onProgress) onProgress(100);
    return uploadedUrl;
  }

  // Fallback to backend: single upload if <= 3MB, or automatic chunked upload for any larger size (no limit!)
  if (file.size <= 3 * 1024 * 1024) {
    if (onProgress) onProgress(30);
    const formData = new FormData();
    formData.append("video", file);

    const res = await apiFetch("/api/media/upload", {
      method: "POST",
      body: formData,
      timeout: 180000,
    });

    if (res?.success && res?.url) {
      if (onProgress) onProgress(100);
      return res.url;
    }

    throw new Error(res?.message || "वीडियो अपलोड विफल रहा।");
  }

  // Chunked upload (2.5MB per chunk) so any size video uploads cleanly without Vercel 4.5MB limit
  const CHUNK_SIZE = 2.5 * 1024 * 1024;
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(file.size, start + CHUNK_SIZE);
    const chunkBlob = file.slice(start, end);

    const chunkForm = new FormData();
    chunkForm.append("uploadId", uploadId);
    chunkForm.append("chunkIndex", String(i));
    chunkForm.append("chunk", chunkBlob, `chunk-${i}`);

    const chunkRes = await apiFetch("/api/media/upload-chunk", {
      method: "POST",
      body: chunkForm,
      timeout: 60000,
    });

    if (!chunkRes?.success) {
      throw new Error(chunkRes?.message || "वीडियो अपलोड करने में समस्या आई।");
    }

    if (onProgress) {
      const pct = Math.min(92, Math.max(8, Math.round(((i + 1) / totalChunks) * 90)));
      onProgress(pct);
    }
  }

  if (onProgress) onProgress(95);
  const completeRes = await apiFetch("/api/media/upload-complete", {
    method: "POST",
    body: {
      uploadId,
      filename: file.name || "video.mp4",
      mimetype: file.type || "video/mp4",
      totalChunks,
    },
    timeout: 120000,
  });

  if (completeRes?.success && completeRes?.url) {
    if (onProgress) onProgress(100);
    return completeRes.url;
  }

  throw new Error(completeRes?.message || "वीडियो अपलोड विफल रहा।");
}
