export const width = 1080;
export const height = 600;
export const initialCrop = { x: 0.5, y: 0.5, zoom: 1 };

export function drawInvitation(canvas, image, crop, variant, title, date) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * crop.zoom;
  const sw = width / scale, sh = height / scale;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, (image.naturalWidth - sw) * crop.x,
    (image.naturalHeight - sh) * crop.y, sw, sh, 0, 0, width, height);

  const center = variant === 1;
  const right = variant === 2;
  if (center) {
    ctx.fillStyle = "rgba(255,250,241,.94)";
    ctx.fillRect(72, height - 193, width - 144, 149);
  } else {
    const gradient = ctx.createLinearGradient(0, height * .29, 0, height);
    gradient.addColorStop(0, "rgba(15,33,23,0)");
    gradient.addColorStop(1, "rgba(15,33,23,.84)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.textAlign = center ? "center" : right ? "right" : "left";
  ctx.fillStyle = center ? "#354438" : "#fff";
  const x = center ? width / 2 : right ? width - 54 : 54;
  ctx.font = 'italic 72px "Instrument Serif", Georgia, serif';
  ctx.fillText(title, x, height - (center ? 110 : 90), width - (center ? 190 : 108));
  ctx.font = '32px "DM Sans", sans-serif';
  ctx.fillText(date, x, height - (center ? 68 : 43), width - 160);
}
