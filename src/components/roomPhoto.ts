/** Render the room shell and sorted furniture without editor controls. */
export async function renderRoomPhoto(host: HTMLElement): Promise<Blob> {
  const shell = host.querySelector('svg');
  const sprites = host.querySelector('[data-testid="free-room-sprites"]');
  const width = Math.round(host.clientWidth);
  const height = Math.round(host.clientHeight);
  if (!shell || !sprites || !width || !height) throw new Error('Room is not ready');
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable');
  context.scale(2, 2);
  const background = context.createRadialGradient(width / 2, height * 0.45, 0, width / 2, height * 0.45, Math.max(width, height));
  background.addColorStop(0, '#faf4ea');
  background.addColorStop(1, '#e3d5c1');
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  const svgUrl = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(shell)], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = svgUrl;
    await image.decode();
    context.drawImage(image, 0, 0, width, height);
    for (const sprite of sprites.querySelectorAll('img')) {
      await sprite.decode();
      context.filter = sprite.style.filter || 'none';
      context.drawImage(sprite, parseFloat(sprite.style.left), parseFloat(sprite.style.top),
        parseFloat(sprite.style.width), parseFloat(sprite.style.height));
    }
    context.filter = 'none';
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error('Image export failed')), 'image/png'
    ));
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
