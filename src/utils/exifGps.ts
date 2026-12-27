import exifr from 'exifr';
import { ExifGpsReading, PhotoAttachment } from '../types/civic';

function readBlobAsArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob buffer'));
    reader.readAsArrayBuffer(blob);
  });
}

/**
 * Step 1 (CRITICAL): Extract embedded GPS coordinates and camera EXIF metadata
 * from the raw, untouched File/Blob BEFORE any resizing or canvas compression.
 * Canvas re-encoding strips EXIF APP1 segments, so this must always run first.
 */
export async function extractExifGpsBeforeCompression(
  file: Blob
): Promise<ExifGpsReading | null> {
  try {
    const buffer = await readBlobAsArrayBuffer(file);
    const parsed = await exifr.parse(buffer, {
      gps: true,
      tiff: true,
      exif: true,
    });

    let lat = typeof parsed?.latitude === 'number' ? parsed.latitude : undefined;
    let lng = typeof parsed?.longitude === 'number' ? parsed.longitude : undefined;

    if (lat === undefined || lng === undefined) {
      const gpsOnly = await exifr.gps(buffer).catch(() => null);
      if (gpsOnly && typeof gpsOnly.latitude === 'number' && typeof gpsOnly.longitude === 'number') {
        lat = gpsOnly.latitude;
        lng = gpsOnly.longitude;
      }
    }

    if (
      lat === undefined ||
      lng === undefined ||
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180 ||
      (lat === 0 && lng === 0)
    ) {
      return null;
    }

    const make = typeof parsed?.Make === 'string' ? parsed.Make.trim() : '';
    const model = typeof parsed?.Model === 'string' ? parsed.Model.trim() : '';
    const cameraModel = [make, model].filter(Boolean).join(' ') || undefined;

    const rawDate = parsed?.DateTimeOriginal ?? parsed?.CreateDate;
    const capturedAt =
      rawDate instanceof Date && !Number.isNaN(rawDate.getTime())
        ? rawDate.toISOString()
        : typeof rawDate === 'string'
        ? rawDate
        : undefined;

    const altitude =
      typeof parsed?.GPSAltitude === 'number' && Number.isFinite(parsed.GPSAltitude)
        ? Math.round(parsed.GPSAltitude)
        : undefined;

    return {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      altitude,
      capturedAt,
      cameraModel,
    };
  } catch {
    return null;
  }
}

/**
 * Step 2: Compress and resize image for low-bandwidth mobile submission.
 * Returns a lightweight JPEG data URL while preserving original byte stats.
 */
export async function compressImageForLowBandwidth(
  file: File,
  maxDimension = 1280,
  quality = 0.72
): Promise<{ dataUrl: string; compressedSizeBytes: number; mimeType: string }> {
  const originalDataUrl = await readBlobAsDataUrl(file);

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return {
      dataUrl: originalDataUrl,
      compressedSizeBytes: file.size,
      mimeType: file.type || 'image/jpeg',
    };
  }

  const probeCanvas = document.createElement('canvas');
  if (!probeCanvas.getContext('2d')) {
    return {
      dataUrl: originalDataUrl,
      compressedSizeBytes: file.size,
      mimeType: file.type || 'image/jpeg',
    };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finishFallback = () => {
      if (settled) return;
      settled = true;
      resolve({
        dataUrl: originalDataUrl,
        compressedSizeBytes: file.size,
        mimeType: file.type || 'image/jpeg',
      });
    };
    const timer = setTimeout(finishFallback, 3000);

    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      if (settled) return;
      try {
        const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finishFallback();
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressedUrl = canvas.toDataURL('image/jpeg', quality);
        const base64Len = compressedUrl.split(',')[1]?.length ?? 0;
        const approxBytes = Math.round((base64Len * 3) / 4);
        settled = true;
        if (approxBytes > 0 && approxBytes < file.size) {
          resolve({
            dataUrl: compressedUrl,
            compressedSizeBytes: approxBytes,
            mimeType: 'image/jpeg',
          });
        } else {
          resolve({
            dataUrl: originalDataUrl,
            compressedSizeBytes: file.size,
            mimeType: file.type || 'image/jpeg',
          });
        }
      } catch {
        finishFallback();
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      finishFallback();
    };
    img.src = originalDataUrl;
  });
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read image file'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Processes an uploaded photo strictly in order:
 * 1) Read EXIF GPS from the raw original bytes.
 * 2) Resize & compress for low-bandwidth mobile upload.
 */
export async function processUploadedPhoto(file: File): Promise<PhotoAttachment> {
  const exifGps = await extractExifGpsBeforeCompression(file);
  const compressed = await compressImageForLowBandwidth(file);
  return {
    id: `photo-${crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`,
    fileName: file.name,
    originalSizeBytes: file.size,
    compressedSizeBytes: compressed.compressedSizeBytes,
    dataUrl: compressed.dataUrl,
    mimeType: compressed.mimeType,
    exifGps,
    exifReadBeforeCompression: true,
  };
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export type PhotoCoordinateAnalysis =
  | { status: 'none' }
  | {
      status: 'single_or_consistent';
      lat: number;
      lng: number;
      primaryPhotoId: string;
      primaryFileName: string;
      photoCountWithGps: number;
    }
  | {
      status: 'conflict';
      maxSpreadMeters: number;
      candidates: Array<{
        photoId: string;
        fileName: string;
        lat: number;
        lng: number;
        dataUrl: string;
      }>;
    };

const GPS_CONFLICT_THRESHOLD_METERS = 75;

/**
 * Evaluates EXIF coordinates across all attached photos and flags conflicts
 * when two photos are more than 75 meters apart.
 */
export function analyzePhotoCoordinates(photos: PhotoAttachment[]): PhotoCoordinateAnalysis {
  const withGps = photos.filter((p) => p.exifGps !== null);
  if (withGps.length === 0) {
    return { status: 'none' };
  }

  let maxDist = 0;
  for (let i = 0; i < withGps.length; i++) {
    for (let j = i + 1; j < withGps.length; j++) {
      const a = withGps[i].exifGps!;
      const b = withGps[j].exifGps!;
      const dist = haversineDistanceMeters(a.lat, a.lng, b.lat, b.lng);
      if (dist > maxDist) maxDist = dist;
    }
  }

  if (maxDist > GPS_CONFLICT_THRESHOLD_METERS) {
    return {
      status: 'conflict',
      maxSpreadMeters: Math.round(maxDist),
      candidates: withGps.map((p) => ({
        photoId: p.id,
        fileName: p.fileName,
        lat: p.exifGps!.lat,
        lng: p.exifGps!.lng,
        dataUrl: p.dataUrl,
      })),
    };
  }

  const first = withGps[0];
  return {
    status: 'single_or_consistent',
    lat: first.exifGps!.lat,
    lng: first.exifGps!.lng,
    primaryPhotoId: first.id,
    primaryFileName: first.fileName,
    photoCountWithGps: withGps.length,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
