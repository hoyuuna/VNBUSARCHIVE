/* Web Worker for non-blocking RAW image decoding (dcraw + UTIF) */
let libsLoaded = false;

function ensureLibs() {
    if (!libsLoaded) {
        importScripts('/vendor/dcraw.min.js', '/vendor/UTIF.js');
        libsLoaded = true;
    }
}

self.onmessage = function (e) {
    const { id, type, buffer } = e.data || {};
    try {
        ensureLibs();
        const buf = new Uint8Array(buffer);

        if (type === 'decode_raw') {
            if (!self.dcraw || !self.UTIF) {
                throw new Error('Thiếu thư viện giải mã RAW.');
            }
            const tiffBuffer = self.dcraw(buf, { exportAsTiff: true });
            const tiffData = tiffBuffer.buffer || tiffBuffer;
            const ifds = self.UTIF.decode(tiffData);
            if (!ifds || !ifds[0]) {
                throw new Error('Không thể đọc định dạng TIFF sau giải mã RAW.');
            }
            self.UTIF.decodeImage(tiffData, ifds[0]);
            const rgba = self.UTIF.toRGBA8(ifds[0]);
            const outBuf = rgba.buffer.slice(rgba.byteOffset, rgba.byteOffset + rgba.byteLength);
            self.postMessage(
                { id, ok: true, width: ifds[0].width, height: ifds[0].height, buffer: outBuf },
                [outBuf]
            );
            return;
        }

        if (type === 'extract_thumb') {
            if (!self.dcraw) {
                throw new Error('Thiếu thư viện dcraw.');
            }
            const thumb = self.dcraw(buf, { extractThumbnail: true });
            if (!thumb || !(thumb.byteLength > 0 || thumb.length > 0)) {
                throw new Error('Không tìm thấy thumbnail nhúng trong file RAW.');
            }
            const u8 = thumb instanceof Uint8Array ? thumb : new Uint8Array(thumb);
            const outBuf = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
            self.postMessage({ id, ok: true, buffer: outBuf }, [outBuf]);
            return;
        }

        throw new Error('Unsupported worker task: ' + type);
    } catch (err) {
        self.postMessage({ id, ok: false, error: err && err.message ? err.message : String(err) });
    }
};
