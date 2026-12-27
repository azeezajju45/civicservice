/**
 * Generates real binary JPEG bytes with authentic EXIF APP1 GPS IFD tags.
 * Useful both for automated unit tests and as an optional desktop demo test helper
 * when testing EXIF GPS extraction & multi-photo conflict handling without a phone camera.
 */
function decimalToDms(decimal: number): [number, number, number] {
  const abs = Math.abs(decimal);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = Math.round((minFloat - min) * 60 * 100);
  return [deg, min, sec]; // seconds scaled by 100 (denominator 100)
}

function buildExifApp1Segment(lat: number, lng: number, cameraModel = 'CivicTestCam'): Uint8Array {
  // Build big-endian TIFF structure starting after "Exif\0\0"
  // IFD0: 2 entries -> Make (0x010F), GPSInfoIFDPointer (0x8825)
  const buf = new ArrayBuffer(256);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);

  let offset = 0;
  // APP1 Marker 0xFFE1
  view.setUint16(offset, 0xffe1, false);
  offset += 2;
  const lengthPos = offset;
  offset += 2; // placeholder for APP1 segment length

  // "Exif\0\0"
  bytes.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], offset);
  offset += 6;

  const tiffStart = offset;
  // TIFF header: "MM" (big endian), 0x002A, offset to IFD0 = 8
  bytes[offset++] = 0x4d;
  bytes[offset++] = 0x4d;
  view.setUint16(offset, 0x002a, false);
  offset += 2;
  view.setUint32(offset, 8, false);
  offset += 4;

  // IFD0 at tiffStart + 8
  const ifd0Offset = offset;
  view.setUint16(ifd0Offset, 2, false); // 2 entries
  offset += 2;

  const modelBytes = new TextEncoder().encode(cameraModel + '\0');
  const modelDataOffsetInTiff = 8 + 2 + 2 * 12 + 4; // after IFD0
  const gpsIfdOffsetInTiff = modelDataOffsetInTiff + modelBytes.length + (modelBytes.length % 2);

  // Entry 1: Model (0x0110), ASCII (2), count, offset
  view.setUint16(offset, 0x0110, false);
  view.setUint16(offset + 2, 2, false);
  view.setUint32(offset + 4, modelBytes.length, false);
  view.setUint32(offset + 8, modelDataOffsetInTiff, false);
  offset += 12;

  // Entry 2: GPSInfoIFDPointer (0x8825), LONG (4), count 1, offset
  view.setUint16(offset, 0x8825, false);
  view.setUint16(offset + 2, 4, false);
  view.setUint32(offset + 4, 1, false);
  view.setUint32(offset + 8, gpsIfdOffsetInTiff, false);
  offset += 12;

  // Next IFD = 0
  view.setUint32(offset, 0, false);
  offset += 4;

  // Write model ASCII string
  bytes.set(modelBytes, tiffStart + modelDataOffsetInTiff);

  // GPS IFD at tiffStart + gpsIfdOffsetInTiff
  let gpsCursor = tiffStart + gpsIfdOffsetInTiff;
  view.setUint16(gpsCursor, 4, false); // 4 entries: LatRef, Lat, LngRef, Lng
  gpsCursor += 2;

  const gpsDataOffsetInTiff = gpsIfdOffsetInTiff + 2 + 4 * 12 + 4;
  const latDataOffset = gpsDataOffsetInTiff;
  const lngDataOffset = latDataOffset + 24; // 3 rationals * 8 bytes

  // 1: GPSLatitudeRef (0x0001), ASCII (2), count 2, inline 'N\0' or 'S\0'
  view.setUint16(gpsCursor, 0x0001, false);
  view.setUint16(gpsCursor + 2, 2, false);
  view.setUint32(gpsCursor + 4, 2, false);
  bytes[gpsCursor + 8] = (lat >= 0 ? 'N' : 'S').charCodeAt(0);
  bytes[gpsCursor + 9] = 0;
  gpsCursor += 12;

  // 2: GPSLatitude (0x0002), RATIONAL (5), count 3, offset
  view.setUint16(gpsCursor, 0x0002, false);
  view.setUint16(gpsCursor + 2, 5, false);
  view.setUint32(gpsCursor + 4, 3, false);
  view.setUint32(gpsCursor + 8, latDataOffset, false);
  gpsCursor += 12;

  // 3: GPSLongitudeRef (0x0003), ASCII (2), count 2, inline 'E\0' or 'W\0'
  view.setUint16(gpsCursor, 0x0003, false);
  view.setUint16(gpsCursor + 2, 2, false);
  view.setUint32(gpsCursor + 4, 2, false);
  bytes[gpsCursor + 8] = (lng >= 0 ? 'E' : 'W').charCodeAt(0);
  bytes[gpsCursor + 9] = 0;
  gpsCursor += 12;

  // 4: GPSLongitude (0x0004), RATIONAL (5), count 3, offset
  view.setUint16(gpsCursor, 0x0004, false);
  view.setUint16(gpsCursor + 2, 5, false);
  view.setUint32(gpsCursor + 4, 3, false);
  view.setUint32(gpsCursor + 8, lngDataOffset, false);
  gpsCursor += 12;

  // Next IFD = 0
  view.setUint32(gpsCursor, 0, false);

  const [latD, latM, latS100] = decimalToDms(lat);
  const [lngD, lngM, lngS100] = decimalToDms(lng);

  // Write RATIONALs (numerator, denominator)
  const writeDmsRationals = (startOffset: number, d: number, m: number, s100: number) => {
    view.setUint32(startOffset, d, false);
    view.setUint32(startOffset + 4, 1, false);
    view.setUint32(startOffset + 8, m, false);
    view.setUint32(startOffset + 12, 1, false);
    view.setUint32(startOffset + 16, s100, false);
    view.setUint32(startOffset + 20, 100, false);
  };

  writeDmsRationals(tiffStart + latDataOffset, latD, latM, latS100);
  writeDmsRationals(tiffStart + lngDataOffset, lngD, lngM, lngS100);

  const endOffset = tiffStart + lngDataOffset + 24;
  // APP1 length excludes 2-byte marker 0xFFE1
  view.setUint16(lengthPos, endOffset - 2, false);

  return bytes.slice(0, endOffset);
}

/**
 * Creates a valid JPEG File with real embedded EXIF GPS tags (or a clean visual SVG-rendered JPEG canvas + injected APP1 segment).
 */
export async function createGeotaggedSampleJpegFile(options: {
  fileName: string;
  lat: number;
  lng: number;
  label: string;
}): Promise<File> {
  let baseJpegBytes: Uint8Array;

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#e7dfd0';
      ctx.fillRect(0, 0, 640, 420);
      ctx.fillStyle = '#2d3a34';
      ctx.fillRect(0, 250, 640, 170);
      ctx.fillStyle = '#0f5132';
      ctx.fillRect(24, 24, 592, 56);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('RAICHUR CIVIC FIELD SAMPLE PHOTO', 42, 58);
      ctx.fillStyle = '#17211d';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(options.label, 42, 125);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = '15px monospace';
      ctx.fillText(
        `Embedded EXIF GPS: ${options.lat.toFixed(5)}° N, ${options.lng.toFixed(5)}° E`,
        42,
        160
      );
      ctx.fillStyle = '#c6922c';
      ctx.beginPath();
      ctx.arc(320, 315, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#17211d';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Simulated Site Marker', 246, 376);

      const blob: Blob | null = await new Promise((res) =>
        canvas.toBlob((b) => res(b), 'image/jpeg', 0.88)
      );
      baseJpegBytes = blob
        ? new Uint8Array(await blob.arrayBuffer())
        : minimalValidJpegBytes();
    } else {
      baseJpegBytes = minimalValidJpegBytes();
    }
  } else {
    baseJpegBytes = minimalValidJpegBytes();
  }

  // Inject EXIF APP1 right after SOI (0xFF 0xD8)
  const app1 = buildExifApp1Segment(options.lat, options.lng, 'RaichurFieldCam-v1');
  const combined = new Uint8Array(2 + app1.length + (baseJpegBytes.length - 2));
  combined[0] = 0xff;
  combined[1] = 0xd8;
  combined.set(app1, 2);
  combined.set(baseJpegBytes.slice(2), 2 + app1.length);

  return new File([combined], options.fileName, { type: 'image/jpeg' });
}

function minimalValidJpegBytes(): Uint8Array {
  // Minimal SOI + EOI JPEG frame for non-DOM unit tests
  return new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
}
