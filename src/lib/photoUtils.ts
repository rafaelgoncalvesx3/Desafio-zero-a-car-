const MAX_DIMENSION = 720;
const MAX_DATA_URL_LENGTH = 235000;

export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Escolha um arquivo de imagem válido (JPG, PNG ou WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('A foto é muito grande. Escolha uma imagem menor que 15 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    let { width, height } = img;
    if (width <= 0 || height <= 0) {
      throw new Error('Não foi possível ler as dimensões da foto.');
    }

    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Seu navegador não suporta processar a imagem.');
    }

    const attempts = [
      { scale: 1, quality: 0.72 },
      { scale: 1, quality: 0.56 },
      { scale: 0.8, quality: 0.5 },
      { scale: 0.65, quality: 0.45 },
    ];

    for (const attempt of attempts) {
      const w = Math.max(1, Math.round(width * attempt.scale));
      const h = Math.max(1, Math.round(height * attempt.scale));
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }

    throw new Error('Não foi possível reduzir a foto o suficiente. Tente outra imagem.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao abrir a foto selecionada.'));
    img.src = src;
  });
}
