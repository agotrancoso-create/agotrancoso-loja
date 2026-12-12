import { getCatalogOffers } from '@/lib/products';
import { ATTENTION_PRODUCT_ORDER } from '@/lib/merchandising';
import { SITE_DOMAIN } from '@/lib/config';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const dynamic = 'force-static';

const csv = (value: string | number) => '"' + String(value).replace(/"/g, '""') + '"';
const url = (path: string) => new URL(path, SITE_DOMAIN).href;

// O prebuild já conserva a imagem original, byte a byte, em /public/zoom.
// Usamos essa cópia SEM processamento para o feed Meta. Se uma foto nova
// ainda não tiver master, utilizamos o arquivo existente sem quebrar o feed.
function unmodifiedImageUrl(path: string): string {
  const originalPath = '/zoom' + path;
  const originalFile = join(process.cwd(), 'public', 'zoom', path.startsWith('/') ? path.slice(1) : path);
  return url(existsSync(originalFile) ? originalPath : path);
}

// A ordem de merchandising define a sequência do feed e a imagem hero recomendada.
// As fotos adicionais continuam disponíveis na galeria da oferta; nenhuma é removida.
const metaPhotoOrder: Record<string, readonly string[]> = {
  'igreja-quadrado-p': [
    '/produtos/catalogo/igreja-quadrado-p-2.jpg',
    '/produtos/igrejinha-luminaria-trancoso.jpg',
  ],
  'casinha-luminaria': [
    '/produtos/catalogo/casinha-luminaria-1.jpg',
    '/produtos/casinha-luminaria.jpg',
    '/produtos/catalogo/casinha-luminaria-2.jpg',
    '/produtos/catalogo/casinha-luminaria-3.jpg',
    '/produtos/catalogo/casinha-luminaria-4.jpg',
  ],
  'miniatura-quadrado-trancoso': [
    '/produtos/catalogo/miniatura-quadrado-trancoso-4.jpg',
    '/produtos/catalogo/miniatura-quadrado-trancoso-2.jpg',
    '/produtos/catalogo/miniatura-quadrado-trancoso-5.jpg',
  ],
  'estatueta-iemanja': [
    '/produtos/catalogo/estatueta-iemanja-1.jpg',
    '/produtos/catalogo/estatueta-iemanja-4.jpg',
    '/produtos/catalogo/estatueta-iemanja-2.jpg',
    '/produtos/catalogo/estatueta-iemanja-3.jpg',
  ],
  'casal-pretos-velhos': [
    '/produtos/catalogo/casal-pretos-velhos-1.jpg',
    '/produtos/atualizadas-20261013/casal-pretos-velhos-3.jpg',
    '/produtos/catalogo/casal-pretos-velhos-2.jpg',
  ],
  'divino-espirito-santo': [
    '/produtos/divino-espirito-santo.jpg',
    '/produtos/catalogo/divino-espirito-santo-2.jpg',
  ],
};

// A Meta exige JPEG ou PNG para a imagem principal e aceita até 20 adicionais.
// Não tentamos converter AVIF/WebP, redimensionar, recortar ou recriar originais.
const META_IMAGE_EXTENSIONS = /\.(?:jpe?g|png)(?:\?|$)/i;
const META_JPEG_HERO: Record<string, string> = {
  'igreja-quadrado-gg': '/pinterest/pins-v2/21-igreja-quadrado-gg.jpg',
  'igrejinha-luminaria-trancoso': '/pinterest/pins-v2/02-igrejinha-luminaria-trancoso.jpg',
};
const MAX_ADDITIONAL_IMAGES = 20;
const MAX_ADDITIONAL_CHARS = 2000;

function imagesForMeta(product: { id: string; images: string[] }): string[] {
  const eligible = Array.from(new Set(
    (product.images ?? [])
      .filter((path): path is string =>
        typeof path === 'string' &&
        path.startsWith('/produtos/') &&
        !path.includes('..') &&
        !path.includes('placeholder') &&
        META_IMAGE_EXTENSIONS.test(path)
      )
  ));

  // Cada preferência é usada somente quando a foto existe na galeria original.
  // As demais seguem na ordem atual, inclusive novas fotos adicionadas ao site.
  const preferred = metaPhotoOrder[product.id] ?? [];
  const fallbackHero = META_JPEG_HERO[product.id];
  const ordered = [
    ...(fallbackHero ? [fallbackHero] : []),
    ...preferred.filter(path => eligible.includes(path)),
    ...eligible,
  ];
  return Array.from(new Set(ordered)).map(unmodifiedImageUrl);
}

export function GET() {
  const headers = [
    'id', 'title', 'description', 'availability', 'condition', 'price',
    'link', 'image_link', 'brand', 'item_group_id', 'size', 'color',
    'sale_price', 'custom_label_0', 'additional_image_link',
  ];
  const attentionRank = new Map<string, number>();
  ATTENTION_PRODUCT_ORDER.forEach((id, index) => attentionRank.set(id, index));
  const rows = getCatalogOffers()
    .sort((a, b) => (attentionRank.get(a.groupId ?? a.product.id) ?? Number.MAX_SAFE_INTEGER) -
      (attentionRank.get(b.groupId ?? b.product.id) ?? Number.MAX_SAFE_INTEGER))
    .flatMap(({ product: p, groupId, size, color }) => {
    // getCatalogOffers() já isola cada tamanho/acabamento em um ID próprio;
    // jamais combinamos imagens entre opções, ainda que pertençam ao mesmo grupo.
    const images = imagesForMeta(p);
    const image = images[0];
    if (p.id === 'cachimbo' || p.displayOnly || !image || !Number.isFinite(p.price) || p.price <= 0) return [];

    const additional: string[] = [];
    for (const candidate of images.slice(1)) {
      if (additional.length >= MAX_ADDITIONAL_IMAGES) break;
      if ([...additional, candidate].join(',').length > MAX_ADDITIONAL_CHARS) continue;
      additional.push(candidate);
    }

    const available = p.available && (p.stock == null || p.stock > 0);
    const sale = p.promotionalPrice != null && p.promotionalPrice > 0 && p.promotionalPrice < p.price
      ? p.promotionalPrice.toFixed(2) + ' BRL' : '';

    return [[
      p.id, p.name, p.description, available ? 'in stock' : 'out of stock',
      'new', p.price.toFixed(2) + ' BRL',
      url('/produtos/' + encodeURIComponent(p.id)),
      image, 'Agô Trancoso', groupId ?? '', size ?? '', color ?? '',
      sale, 'ago-site-automatico', additional.join(','),
    ]];
    });

  return new Response(
    [headers, ...rows].map(row => row.map(csv).join(',')).join('\r\n') + '\r\n',
    { headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    } },
  );
}
