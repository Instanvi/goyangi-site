const STYLE_PROPS = [
  "display",
  "flexDirection",
  "alignItems",
  "justifyContent",
  "gap",
  "width",
  "maxWidth",
  "margin",
  "marginTop",
  "marginBottom",
  "padding",
  "paddingTop",
  "paddingBottom",
  "paddingLeft",
  "paddingRight",
  "border",
  "borderTop",
  "borderBottom",
  "borderStyle",
  "borderColor",
  "borderWidth",
  "background",
  "backgroundColor",
  "color",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "letterSpacing",
  "lineHeight",
  "textAlign",
  "textTransform",
  "whiteSpace",
  "wordBreak",
  "boxSizing",
] as const;

function inlineTree(source: Element, target: Element) {
  if (source instanceof HTMLElement && target instanceof HTMLElement) {
    const computed = getComputedStyle(source);
    for (const prop of STYLE_PROPS) {
      target.style[prop] = computed[prop];
    }
  }

  if (source instanceof SVGElement && target instanceof SVGElement) {
    target.setAttribute("width", source.getAttribute("width") ?? "");
    target.setAttribute("height", source.getAttribute("height") ?? "");
  }

  const sourceChildren = Array.from(source.children);
  const targetChildren = Array.from(target.children);
  sourceChildren.forEach((child, index) => {
    const match = targetChildren[index];
    if (match) inlineTree(child, match);
  });
}

async function embedImages(source: HTMLElement, clone: HTMLElement) {
  const sourceImages = Array.from(source.querySelectorAll("img"));
  const cloneImages = Array.from(clone.querySelectorAll("img"));

  await Promise.all(
    sourceImages.map(async (img, index) => {
      const target = cloneImages[index];
      if (!target) return;
      try {
        const response = await fetch(img.currentSrc || img.src);
        const blob = await response.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
        target.src = dataUrl;
      } catch {
        target.remove();
      }
    })
  );
}

export async function receiptElementToPng(element: HTMLElement): Promise<Blob> {
  const width = Math.ceil(element.scrollWidth);
  const height = Math.ceil(element.scrollHeight);
  const clone = element.cloneNode(true) as HTMLElement;
  inlineTree(element, clone);
  await embedImages(element, clone);
  clone.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
  clone.style.margin = "0";
  clone.style.boxShadow = "none";

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(clone)}</foreignObject>
</svg>`;

  const image = new Image();
  image.decoding = "sync";
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();

  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Could not draw the receipt");
  }
  context.scale(scale, scale);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) {
    throw new Error("Could not create the receipt image");
  }
  return blob;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export async function shareReceiptOnWhatsApp(options: {
  element: HTMLElement;
  filename: string;
  title: string;
  text: string;
}): Promise<"shared" | "downloaded"> {
  const blob = await receiptElementToPng(options.element);
  const file = new File([blob], options.filename, { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      files: [file],
      title: options.title,
      text: options.text,
    });
    return "shared";
  }

  downloadBlob(blob, options.filename);
  window.open(
    `https://wa.me/?text=${encodeURIComponent(options.text)}`,
    "_blank",
    "noopener,noreferrer"
  );
  return "downloaded";
}
