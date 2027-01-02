import { Product } from './types';

// Peças escolhidas com carinho para a coleção: reconhecimento de Trancoso, contraste de silhuetas
// e cores, com ordem consolidada pelo consenso das quatro avaliações visuais de IA.
// É uma heurística editorial, não medição de atenção nem dado de conversão.
export const ATTENTION_PRODUCT_ORDER = [
  'casinha-luminaria',
  'estatueta-iemanja',
  'divino-ornamentado',
  'nossa-senhora-aparecida',
  'casinha-colorida-nova',
  'esfera-decorativa',
  'igrejinha-luminaria-trancoso',
  'presepio-em-ceramica',
  'iemanja-manto-azul',
  'igreja-quadrado-gg',
  'miniatura-quadrado-trancoso',
  'mobile-trancoso',
  'sagrada-familia',
  'congadeira',
  'casal-pretos-velhos',
  'igreja-quadrado-m',
  'igreja-quadrado-p',
  'rabo-de-baleia',
  'divino-espirito-santo',
  'ima-igrejinha-trancoso',
  'cruzeiro-do-quadrado',
  'cachimbo',
  'colares-de-contas',
  'colar-igreja-quadrado',
  'rosario-trancoso',
  'terco-em-ceramica',
] as const;

const attentionRank = new Map<string, number>(ATTENTION_PRODUCT_ORDER.map((id, index) => [id, index]));

export function sortProductsByAttention<T extends Product>(products: T[]): T[] {
  return [...products].sort((a, b) => {
    const rankA = attentionRank.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const rankB = attentionRank.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    return rankA - rankB;
  });
}

/**
 * Fotos escolhidas com carinho para a vitrine.
 * A primeira imagem de cada lista é a capa aprovada para a vitrine.
 *
 * Os nomes históricos de alguns arquivos não descrevem a peça fotografada.
 * A foto da Igrejinha P continua sendo a imagem histórica aprovada, enquanto
 * a luminária menor agora utiliza a nova foto frontal enviada pela proprietária.
 */
const ATTENTION_IMAGE_ORDER: Record<string, string[]> = {
  'cachimbo': [
    '/produtos/catalogo/cachimbo-perspectiva.jpg',
    '/produtos/catalogo/cachimbo-perfil.jpg',
  ],
  'sagrada-familia': [
    '/produtos/catalogo/sagrada-familia-capa.jpg',
    '/produtos/catalogo/sagrada-familia-dourada.jpg',
  ],
  'rabo-de-baleia': [
    '/produtos/catalogo/rabo-de-baleia-g.jpg',
    '/produtos/catalogo/rabo-de-baleia-m.jpg',
    '/produtos/catalogo/rabo-de-baleia-p.jpg',
  ],
  'igreja-quadrado-p': [
    '/produtos/catalogo/igreja-quadrado-p-capa.jpg',
        '/produtos/catalogo/igreja-quadrado-p-2.jpg',
    '/produtos/igrejinha-luminaria-trancoso.jpg',
  ],
  'igrejinha-luminaria-trancoso': [
    '/produtos/catalogo/igrejinha-luminaria-frontal-960-lossless.webp',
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
    '/produtos/catalogo/miniatura-quadrado-trancoso-6.avif',
    '/produtos/catalogo/miniatura-quadrado-trancoso-7.avif',
    '/produtos/catalogo/miniatura-quadrado-trancoso-5.jpg',
  ],
  'estatueta-iemanja': [
    '/produtos/catalogo/estatueta-iemanja-1.jpg',
    '/produtos/catalogo/estatueta-iemanja-2.jpg',
    '/produtos/catalogo/estatueta-iemanja-3.jpg',
    '/produtos/catalogo/estatueta-iemanja-4.jpg',
  ],
  'nossa-senhora-grande': [
    '/produtos/catalogo/nossa-senhora-grande-1.jpg',
    '/produtos/catalogo/nossa-senhora-grande-2.jpg',
  ],
  'casal-pretos-velhos': [
    '/produtos/catalogo/casal-pretos-velhos-1.jpg',
    '/produtos/catalogo/casal-pretos-velhos-2.jpg',
    '/produtos/atualizadas-20261013/casal-pretos-velhos-3.jpg',
  ],
  'divino-espirito-santo': [
    '/produtos/divino-espirito-santo.jpg',
    '/produtos/catalogo/divino-espirito-santo-2.jpg',
  ],
  'esfera-decorativa': [
    '/produtos/esfera-decorativa.jpg',
    '/produtos/catalogo/esfera-decorativa-2.jpg',
  ],
  'colar-igreja-quadrado': [
    '/produtos/catalogo/colar-igreja-quadrado-frente.jpg',
    '/produtos/colar-igreja-quadrado.jpg',
  ],
  'ima-igrejinha-trancoso': [
    '/produtos/catalogo/ima-igrejinha-trancoso-frente.jpg',
    '/produtos/catalogo/ima-igrejinha-trancoso-conjunto.jpg',
  ],
};

export function getAttentionOrderedImages(product: Product): string[] {
  const images = (product.images ?? []).filter(Boolean);
  if (!images.length) return [];

  const preferred = ATTENTION_IMAGE_ORDER[product.id] ?? [];
  if (!preferred.length) return images;

  const available = new Set(images);
  const ordered = preferred.filter((image) => available.has(image));
  const orderedSet = new Set(ordered);
  return [...ordered, ...images.filter((image) => !orderedSet.has(image))];
}

export function getAttentionCoverImage(product: Product): string {
  return getAttentionOrderedImages(product)[0] ?? '/images/placeholder.svg';
}

const RELATED_PRODUCTS: Record<string, string[]> = {
  'sagrada-familia': ['presepio-em-ceramica', 'nossa-senhora-aparecida', 'divino-espirito-santo', 'terco-em-ceramica'],
  'rabo-de-baleia': ['esfera-decorativa', 'casinha-luminaria', 'mobile-trancoso', 'miniatura-quadrado-trancoso'],
  'igreja-quadrado-p': ['miniatura-quadrado-trancoso', 'igrejinha-luminaria-trancoso', 'colar-igreja-quadrado', 'ima-igrejinha-trancoso'],
  'igreja-quadrado-m': ['miniatura-quadrado-trancoso', 'igrejinha-luminaria-trancoso', 'colar-igreja-quadrado', 'ima-igrejinha-trancoso'],
  'igreja-quadrado-gg': ['igrejinha-luminaria-trancoso', 'miniatura-quadrado-trancoso', 'mobile-trancoso', 'casinha-luminaria'],
  'igrejinha-luminaria-trancoso': ['miniatura-quadrado-trancoso', 'igreja-quadrado-p', 'casinha-luminaria', 'colar-igreja-quadrado'],
  'miniatura-quadrado-trancoso': ['igreja-quadrado-p', 'igrejinha-luminaria-trancoso', 'cruzeiro-do-quadrado', 'colar-igreja-quadrado'],
  'casinha-luminaria': ['igrejinha-luminaria-trancoso', 'miniatura-quadrado-trancoso', 'esfera-decorativa', 'mobile-trancoso'],
  'colar-igreja-quadrado': ['miniatura-quadrado-trancoso', 'igreja-quadrado-p', 'ima-igrejinha-trancoso', 'igrejinha-luminaria-trancoso'],
  'ima-igrejinha-trancoso': ['miniatura-quadrado-trancoso', 'igreja-quadrado-p', 'colar-igreja-quadrado', 'cruzeiro-do-quadrado'],
  'mobile-trancoso': ['miniatura-quadrado-trancoso', 'casinha-luminaria', 'igreja-quadrado-m', 'esfera-decorativa'],
  'estatueta-iemanja': ['nossa-senhora-aparecida', 'divino-espirito-santo', 'terco-em-ceramica', 'rosario-trancoso'],
  'nossa-senhora-grande': ['terco-em-ceramica', 'divino-espirito-santo', 'nossa-senhora-aparecida', 'rosario-trancoso'],
  'presepio-em-ceramica': ['nossa-senhora-aparecida', 'divino-espirito-santo', 'terco-em-ceramica', 'nossa-senhora-grande'],
  'casal-pretos-velhos': ['estatueta-iemanja', 'divino-espirito-santo', 'nossa-senhora-aparecida', 'terco-em-ceramica'],
  'nossa-senhora-aparecida': ['terco-em-ceramica', 'divino-espirito-santo', 'nossa-senhora-grande', 'rosario-trancoso'],
  'divino-espirito-santo': ['terco-em-ceramica', 'nossa-senhora-aparecida', 'rosario-trancoso', 'nossa-senhora-grande'],
  'rosario-trancoso': ['terco-em-ceramica', 'divino-espirito-santo', 'nossa-senhora-aparecida', 'igreja-quadrado-p'],
  'terco-em-ceramica': ['rosario-trancoso', 'nossa-senhora-aparecida', 'divino-espirito-santo', 'nossa-senhora-grande'],
  'cruzeiro-do-quadrado': ['miniatura-quadrado-trancoso', 'igreja-quadrado-p', 'colar-igreja-quadrado', 'ima-igrejinha-trancoso'],
  'esfera-decorativa': ['casinha-luminaria', 'mobile-trancoso', 'miniatura-quadrado-trancoso', 'igreja-quadrado-p'],
};

export function getRelatedProductIds(productId: string): string[] {
  return RELATED_PRODUCTS[productId] ?? [];
}
// Ordem final definida pela Dandara em 31/12/2026: todas as igrejinhas
// e casinhas no topo da página de produtos.
(ATTENTION_PRODUCT_ORDER as unknown as string[]).splice(
  0,
  ATTENTION_PRODUCT_ORDER.length,
  'igrejinha-luminaria-trancoso',
  'casinha-luminaria',
  'igreja-quadrado-p',
  'igreja-quadrado-m',
  'igreja-quadrado-gg',
  'miniatura-quadrado-trancoso',
  'ima-igrejinha-trancoso',
  'casinha-colorida-nova',
  'colar-igreja-quadrado',
  'estatueta-iemanja',
  'presepio-em-ceramica',
  'sagrada-familia',
  'nossa-senhora-aparecida',
  'rabo-de-baleia',
  'iemanja-manto-azul',
  'cruzeiro-do-quadrado',
  'casal-pretos-velhos',
  'divino-espirito-santo',
  'esfera-decorativa',
  'terco-em-ceramica',
  'cachimbo',
  'colares-de-contas',
  'congadeira',
  'divino-ornamentado',
  'mobile-trancoso',
  'rosario-trancoso',
  'nossa-senhora-grande',
);
// O mapa de posições é criado na carga do módulo, antes da ordem
// acima; reconstrói para a nova ordem valer na ordenação.
attentionRank.clear();
ATTENTION_PRODUCT_ORDER.forEach((id, index) => attentionRank.set(id, index));
