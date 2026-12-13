// Tinted copies of images, made once and reused.
//
// p5 0.6's tint() re-tints the WHOLE image pixel by pixel (getImageData) on
// every image() call. With 40 fish, 3 sharks and the scoreboard tinted every
// frame, that was most of each frame's time. Here each image/colour pair is
// tinted once, then drawn like any other image.
//
// Same maths as p5's tint: each channel is multiplied by value / 255, with
// values clamped to 0..255 as p5 does. Alpha is left alone: pass it to the
// drawing code as globalAlpha instead, which costs nothing.

const cache = new WeakMap(); // source canvas -> Map(key -> tinted canvas)

// img: a p5.Image (or canvas). rgb: [r, g, b]. size (optional): { width, height }
// to also scale the copy to the size it's drawn at (cheaper for big images).
export function getTinted(img, [r, g, b], size) {
    const source = img.canvas || img;
    const width = Math.round(size ? size.width : source.width);
    const height = Math.round(size ? size.height : source.height);
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    r = clamp(r);
    g = clamp(g);
    b = clamp(b);
    const key = `${r},${g},${b},${width}x${height}`;

    let byKey = cache.get(source);
    if (!byKey) {
        byKey = new Map();
        cache.set(source, byKey);
    }
    let tinted = byKey.get(key);
    if (tinted) return tinted;

    tinted = document.createElement('canvas');
    tinted.width = width;
    tinted.height = height;
    const ctx = tinted.getContext('2d');
    ctx.drawImage(source, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const mr = r / 255,
        mg = g / 255,
        mb = b / 255;
    for (let i = 0; i < data.length; i += 4) {
        data[i] *= mr;
        data[i + 1] *= mg;
        data[i + 2] *= mb;
    }
    ctx.putImageData(imageData, 0, 0);
    byKey.set(key, tinted);
    return tinted;
}
