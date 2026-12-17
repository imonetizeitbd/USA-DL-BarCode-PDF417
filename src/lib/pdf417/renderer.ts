import { toCanvas, toSVG, type RenderOptions } from "bwip-js/browser";

export type PDF417Options = RenderOptions & { eclevel: number };

export function getPDF417Options(
  payload: string,
  scale = 2,
  eclevel = 5,
): PDF417Options {
  return {
    bcid: "pdf417",
    text: payload,
    scale,
    eclevel: Math.max(3, Math.min(8, Math.round(eclevel))),
    paddingwidth: 8,
    paddingheight: 8,
    backgroundcolor: "FFFFFF",
  };
}

export function generatePDF417SVG(
  payload: string,
  scale = 2,
  eclevel = 5,
): string {
  return toSVG(getPDF417Options(payload, scale, eclevel));
}

async function drawSVGFallback(canvas: HTMLCanvasElement, svg: string): Promise<void> {
  const viewBox = svg.match(/viewBox=["']([^"']+)["']/)?.[1].split(/\s+/).map(Number);
  if (!viewBox || viewBox.length !== 4 || !viewBox.every(Number.isFinite)) {
    throw new Error("The PDF417 SVG fallback has no usable viewBox.");
  }
  const width = Math.ceil(viewBox[2]);
  const height = Math.ceil(viewBox[3]);
  const image = new Image();
  const loaded = new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Unable to rasterize the PDF417 SVG fallback."));
  });
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await loaded;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D rendering is unavailable.");
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
}

export async function renderPDF417Canvas(
  canvas: HTMLCanvasElement,
  payload: string,
  scale = 2,
  eclevel = 5,
): Promise<"canvas" | "svg-fallback"> {
  const options = getPDF417Options(payload, scale, eclevel);
  try {
    toCanvas(canvas, options);
    return "canvas";
  } catch (canvasError) {
    try {
      await drawSVGFallback(canvas, toSVG(options));
      return "svg-fallback";
    } catch {
      throw canvasError instanceof Error ? canvasError : new Error(String(canvasError));
    }
  }
}
