import mobileTemplate from "@/assets/engagement-mobile.webp.asset.json";
import desktopTemplate from "@/assets/engagement-desktop.webp.asset.json";
import type { EngagementNames } from "@/lib/engagement";

export type EngagementVariant = "mobile" | "desktop";

/** Name area measured on the supplied artwork; everything else comes from the template image. */
const LAYOUT = {
  mobile: { src: mobileTemplate.url, width: 942, height: 1920, right: 742, left: 200, nameBase: 706, lastBase: 763, nameSize: 89, lastSize: 37 },
  desktop: { src: desktopTemplate.url, width: 1883, height: 1920, right: 1691, left: 1170, nameBase: 603, lastBase: 657, nameSize: 87, lastSize: 36 },
} as const;
const FONT = '"Noto Sans Hebrew", "Heebo", Arial, sans-serif';
const HEART = { width: 76, height: 72, gap: 26, color: "#da8ab5" };

const templates = new Map<EngagementVariant, Promise<HTMLImageElement>>();
function template(variant: EngagementVariant) {
  let pending = templates.get(variant);
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => { templates.delete(variant); reject(new Error("תבנית המודעה לא נטענה")); };
      image.src = LAYOUT[variant].src;
    });
    templates.set(variant, pending);
  }
  return pending;
}

function heart(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  const top = cy - h / 2;
  ctx.beginPath();
  ctx.moveTo(cx, top + h * 0.27);
  ctx.bezierCurveTo(cx - w * 0.1, top - h * 0.05, cx - w / 2, top - h * 0.02, cx - w / 2, top + h * 0.32);
  ctx.bezierCurveTo(cx - w / 2, top + h * 0.6, cx - w * 0.2, top + h * 0.8, cx, top + h);
  ctx.bezierCurveTo(cx + w * 0.2, top + h * 0.8, cx + w / 2, top + h * 0.6, cx + w / 2, top + h * 0.32);
  ctx.bezierCurveTo(cx + w / 2, top - h * 0.02, cx + w * 0.1, top - h * 0.05, cx, top + h * 0.27);
  ctx.fill();
}

export async function drawEngagement(canvas: HTMLCanvasElement, variant: EngagementVariant, names: EngagementNames) {
  const layout = LAYOUT[variant];
  const [image] = await Promise.all([
    template(variant),
    document.fonts.load(`300 ${layout.nameSize}px "Noto Sans Hebrew"`, "אבגדהוזחטיכלמנסעפצקרשתךםןףץ").catch(() => undefined),
  ]);
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("לא ניתן לצייר את המודעה");
  ctx.drawImage(image, 0, 0, layout.width, layout.height);
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";

  const bride = names.bride_first_name.trim();
  const groom = names.groom_first_name.trim();
  const available = layout.right - layout.left;
  const font = (size: number) => `300 ${size}px ${FONT}`;
  ctx.font = font(layout.nameSize);
  const natural = ctx.measureText(bride).width + ctx.measureText(groom).width;
  const room = available - HEART.width - HEART.gap * 2;
  const scale = natural > room ? room / natural : 1;
  const size = layout.nameSize * scale;
  ctx.font = font(size);
  const brideWidth = ctx.measureText(bride).width;
  const groomWidth = ctx.measureText(groom).width;
  const base = layout.nameBase - (layout.nameSize - size) * 0.2;
  ctx.textAlign = "right";
  ctx.fillText(bride, layout.right, base);
  ctx.textAlign = "left";
  ctx.fillText(groom, layout.left, base);

  ctx.fillStyle = HEART.color;
  heart(ctx, (layout.right - brideWidth + layout.left + groomWidth) / 2, layout.nameBase - 22, HEART.width, HEART.height);

  ctx.fillStyle = "#ffffff";
  const last = (text: string, x: number, align: CanvasTextAlign) => {
    const value = text.trim();
    if (!value) return;
    ctx.font = font(layout.lastSize);
    const limit = available / 2 - 12;
    const width = ctx.measureText(value).width;
    if (width > limit) ctx.font = font(layout.lastSize * (limit / width));
    ctx.textAlign = align;
    ctx.fillText(value, x, layout.lastBase);
  };
  last(names.bride_last_name, layout.right + 3, "right");
  last(names.groom_last_name, layout.left - 5, "left");
}

/** Site images must stay light: WebP, well under the 500KB ceiling. */
export async function engagementImage(variant: EngagementVariant, names: EngagementNames): Promise<Blob> {
  const canvas = document.createElement("canvas");
  await drawEngagement(canvas, variant, names);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.9));
  if (!blob) throw new Error("יצירת תמונת המודעה נכשלה");
  if (blob.size > 500000) throw new Error("תמונת המודעה גדולה מדי");
  return blob;
}
