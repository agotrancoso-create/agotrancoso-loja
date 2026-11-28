import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const CATALOG_FILE = path.join(ROOT, 'data', 'products.json');
const FEED_ROUTE_FILE = path.join(ROOT, 'app', 'google-merchant.xml', 'route.ts');
const SITEMAP_FILE = path.join(ROOT, 'app', 'sitemap.ts');

// Cachimbo is deliberately excluded from Shopping because this catalog item
// is treated as a smoking-pipe product by the existing feed policy. It remains
// available on the store itself.
const SHOPPING_EXCLUSIONS = new Set(['cachimbo']);
const MIN_IMAGE_SIDE = 500;

function fail(message) {
  throw new Error(`[merchant-audit] ${message}`);
}

function isPositiveNumber(value) {
  return Number.isFinite(value) && value > 0;
}

function addOffer(offers, product, parentId = undefined, option = undefined) {
  const id = product.id;
  offers.push({
    id,
    product,
    groupId: parentId,
    size: option?.size,
    color: option?.color,
  });
}

const catalog = JSON.parse(await fs.readFile(CATALOG_FILE, 'utf8'));
const products = Array.isArray(catalog.products) ? catalog.products : [];
if (!products.length) fail('catálogo sem produtos.');

const ids = new Set();
const offerIds = new Set();
const offers = [];
const imagePaths = new Set();
const warnings = [];
const issues = [];

for (const parent of products) {
  if (!parent?.id || typeof parent.id !== 'string') {
    issues.push('produto sem ID válido.');
    continue;
  }
  if (ids.has(parent.id)) issues.push(`ID de produto duplicado: ${parent.id}`);
  ids.add(parent.id);

  const options = [
    ...(parent.variants ?? []).map((variant) => ({
      id: `${parent.id}-${String(variant.name).toLowerCase()}`,
      size: variant.name,
      option: variant,
    })),
    ...(parent.finishes ?? []).map((finish) => ({
      id: `${parent.id}-${finish.id}`,
      color: finish.color,
      option: finish,
    })),
  ];

  if (!options.length) {
    addOffer(offers, parent);
  } else {
    for (const entry of options) {
      const option = entry.option;
      const image = option.image;
      const product = {
        ...parent,
        id: entry.id,
        name: parent.id === 'rabo-de-baleia'
          ? `Rabo de Baleia ${option.name} (${option.heightCm} cm)`
          : `Sagrada Família em Cerâmica — ${option.name}`,
        price: option.price,
        promotionalPrice: null,
        stock: option.stock,
        available: Number(option.stock) > 0,
        displayOnly: false,
        variants: undefined,
        finishes: undefined,
        images: image ? [image] : parent.images,
        description: parent.id === 'rabo-de-baleia'
          ? `Escultura decorativa de cerâmica em forma de cauda de baleia, tamanho ${option.name}, com ${option.heightCm} cm de altura.`
          : `Sagrada Família em cerâmica no acabamento ${String(option.name).toLowerCase()}, com José, Maria e o Menino Jesus.${option.id === 'colorida' ? ' A alça no verso permite pendurar a peça na parede.' : ''}`,
      };
      addOffer(offers, product, parent.id, entry);
    }
  }

  if (!parent.name?.trim()) issues.push(`${parent.id}: nome vazio.`);
  if (!parent.description?.trim()) issues.push(`${parent.id}: descrição vazia.`);
  if (!Number.isFinite(parent.price) || parent.price < 0 || (!parent.displayOnly && parent.price === 0)) {
    issues.push(`${parent.id}: preço inválido.`);
  }
  if (parent.promotionalPrice != null &&
      (!isPositiveNumber(parent.promotionalPrice) || parent.promotionalPrice >= parent.price)) {
    issues.push(`${parent.id}: preço promocional inválido.`);
  }
  if (typeof parent.available !== 'boolean') issues.push(`${parent.id}: disponibilidade não é booleana.`);
  if (!parent.category?.trim()) issues.push(`${parent.id}: categoria ausente.`);
  if (parent.description?.trim().length < 200) warnings.push(`${parent.id}: descrição com menos de 200 caracteres (recomendação do Google para páginas de produto mais completas).`);

  for (const image of parent.images ?? []) {
    if (image && image !== '/images/placeholder.svg') imagePaths.add(image);
  }
  for (const option of [...(parent.variants ?? []), ...(parent.finishes ?? [])]) {
    if (!isPositiveNumber(option.price)) issues.push(`${parent.id}: preço inválido em uma variação.`);
    if (option.stock != null && (!Number.isInteger(option.stock) || option.stock < 0)) {
      issues.push(`${parent.id}: estoque inválido em uma variação.`);
    }
    if (option.image) imagePaths.add(option.image);
    else issues.push(`${parent.id}: variação ${option.name ?? option.id} sem imagem própria.`);
  }
}

const feedRoute = await fs.readFile(FEED_ROUTE_FILE, 'utf8');
const sitemapSource = await fs.readFile(SITEMAP_FILE, 'utf8');
for (const attribute of ['id', 'title', 'description', 'link', 'image_link', 'availability', 'condition', 'price']) {
  if (!feedRoute.includes(`<g:${attribute}>`)) issues.push(`feed sem atributo obrigatório: g:${attribute}`);
}
if (!feedRoute.includes('getCatalogOffers()')) issues.push('feed não consome getCatalogOffers().');
if (!feedRoute.includes("product.id !== 'cachimbo'")) issues.push('a exclusão de cachimbo do feed mudou; revise a política antes de alterar.');
if (!sitemapSource.includes('getCatalogPageIds()')) issues.push('sitemap não consome todos os IDs de páginas do catálogo.');

for (const offer of offers) {
  if (offerIds.has(offer.id)) issues.push(`ID de oferta duplicado: ${offer.id}`);
  offerIds.add(offer.id);
  if (!offer.product.name?.trim()) issues.push(`${offer.id}: oferta sem título.`);
  if (!offer.product.description?.trim()) issues.push(`${offer.id}: oferta sem descrição.`);
  if (!isPositiveNumber(offer.product.price)) issues.push(`${offer.id}: oferta sem preço válido.`);
  if (offer.product.name.length > 150) issues.push(`${offer.id}: título excede 150 caracteres.`);
  if (!Array.isArray(offer.product.images) || !offer.product.images.length) issues.push(`${offer.id}: oferta sem imagem.`);
}

const eligibleOffers = offers.filter(({ product }) => !SHOPPING_EXCLUSIONS.has(product.id));
const eligibleIds = new Set(eligibleOffers.map(({ id }) => id));
for (const excluded of SHOPPING_EXCLUSIONS) {
  if (!products.some((product) => product.id === excluded)) {
    warnings.push(`exclusão configurada para ${excluded}, mas o produto não existe mais no catálogo.`);
  }
}
if (eligibleIds.size !== eligibleOffers.length) issues.push('existem IDs duplicados entre ofertas elegíveis.');

let checkedImages = 0;
for (const image of imagePaths) {
  if (typeof image !== 'string' || !image.startsWith('/produtos/') || image.includes('..')) {
    issues.push(`caminho de imagem inválido: ${String(image)}`);
    continue;
  }
  const file = path.join(PUBLIC_DIR, image.replace(/^\/+/, ''));
  try {
    const metadata = await sharp(file).metadata();
    if (!metadata.width || !metadata.height) {
      issues.push(`imagem sem dimensões legíveis: ${image}`);
    } else if (Math.min(metadata.width, metadata.height) < MIN_IMAGE_SIDE) {
      issues.push(`imagem abaixo de ${MIN_IMAGE_SIDE}px: ${image} (${metadata.width}x${metadata.height})`);
    }
    checkedImages += 1;
  } catch {
    issues.push(`imagem ausente ou ilegível: ${image}`);
  }
}

const variantOffers = offers.filter(({ groupId }) => Boolean(groupId)).length;
console.log(`[merchant-audit] ${products.length} produtos-base; ${offers.length} ofertas geradas; ${eligibleOffers.length} ofertas elegíveis no feed; ${variantOffers} ofertas de variação; ${checkedImages} imagens verificadas.`);
console.log(`[merchant-audit] ${SHOPPING_EXCLUSIONS.size} exclusão(ões) de política configurada(s): ${[...SHOPPING_EXCLUSIONS].join(', ')}.`);
for (const warning of warnings) console.warn(`[merchant-audit] AVISO: ${warning}`);

if (issues.length) {
  console.error('[merchant-audit] Problemas encontrados:');
  for (const issue of issues) console.error(`- ${issue}`);
  fail(`${issues.length} problema(s) encontrado(s).`);
}
console.log('[merchant-audit] OK: cobertura, IDs, preços, atributos do feed, sitemap e imagens aprovados.');
