/** Sama dengan laundry: hanya data URI gambar, supaya tidak ada sumber luar yang ikut dimuat di PDF. */
export const LOGO_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
export const LOGO_MAX_BYTES = 200 * 1024;
/** Base64 ±4/3 ukuran file, ditambah prefiks data URI. */
export const LOGO_MAX_CHARS = Math.ceil((LOGO_MAX_BYTES * 4) / 3) + 100;
