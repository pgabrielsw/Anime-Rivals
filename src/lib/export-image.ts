/** Browser-only helpers to turn a DOM node into a PNG and hand it to the user. */

export async function captureNode(node: HTMLElement): Promise<Blob> {
  // html2canvas-pro understands oklch(), which the theme uses everywhere.
  const { default: html2canvas } = await import("html2canvas-pro");
  await document.fonts?.ready;
  await Promise.all(
    Array.from(node.querySelectorAll("img")).map((img) =>
      img.complete && img.naturalWidth > 0
        ? Promise.resolve()
        : img.decode().catch(() => undefined),
    ),
  );
  const canvas = await html2canvas(node, {
    backgroundColor: null,
    scale: 1,
    useCORS: true,
    logging: false,
  });
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Falha ao gerar a imagem"))),
      "image/png",
    ),
  );
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** On phones, open the share sheet (lets iOS "Save Image"); elsewhere download. */
export async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  const touch = matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
    }
  }
  downloadBlob(blob, filename);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers/iframes without clipboard permission.
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export async function fireConfetti() {
  const { default: confetti } = await import("canvas-confetti");
  // canvas-confetti needs hex colors: logo red, crimson, coral, gold and white from the theme.
  const colors = ["#d9252b", "#ff3b45", "#ff8f80", "#ffd54a", "#ffffff"];
  const base = { colors, zIndex: 100, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 160, spread: 100, startVelocity: 45, origin: { y: 0.6 } });
  const end = Date.now() + 1400;
  const frame = () => {
    confetti({ ...base, particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } });
    confetti({ ...base, particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}
