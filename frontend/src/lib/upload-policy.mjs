// Keep multipart overhead below the default 4.5 MB function request limit.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES + 64 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Verify the declared raster format against its binary signature.
 * @param {Uint8Array} bytes
 * @param {string} type
 */
export function matchesImageType(bytes, type) {
  /** @param {number[]} signature @param {number} [offset] */
  const matches = (signature, offset = 0) =>
    bytes.length >= offset + signature.length &&
    signature.every((value, index) => bytes[offset + index] === value);

  switch (type) {
    case 'image/jpeg':
      return matches([0xff, 0xd8, 0xff]);
    case 'image/png':
      return matches([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/gif':
      return matches([0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
        matches([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
    case 'image/webp':
      return matches([0x52, 0x49, 0x46, 0x46]) && matches([0x57, 0x45, 0x42, 0x50], 8);
    default:
      return false;
  }
}
