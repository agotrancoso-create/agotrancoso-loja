import { getCatalogOffers } from '@/lib/products';
import { getAttentionOrderedImages } from '@/lib/merchandising';
import { SITE_DOMAIN } from '@/lib/config';
import { getPieceMeasurements, getParcelMeasurements } from '@/lib/catalog-measurements';
import { englishProductCopy, englishProductType } from '@/lib/product-english';
import { getGoogleMerchantInternationalShipping } from '@/lib/google-shopping-international';

export const dynamic = 'force-static';
export const revalidate = 3600;

const GOOGLE_PRODUCT_CATEGORY_BY_ID: Record<string, number> = {
  'colar-igreja-quadrado': 196,
  'ima-igrejinha-trancoso': 5876,
  'igrejinha-luminaria-trancoso': 4636,
  'casinha-luminaria': 4636,
  'presepio-em-ceramica': 6531,
  'rosario-trancoso': 3923,
  'terco-em-ceramica': 3923,
  'mobile-trancoso': 696,
  'esfera-decorativa': 696,
};

const IGREJA_VARIANTS: Record<string, { size: string; itemGroupId: string }> = {
  'igreja-quadrado-p': { size: 'P', itemGroupId: 'igreja-quadrado-trancoso' },
  'igreja-quadrado-m': { size: 'M', itemGroupId: 'igreja-quadrado-trancoso' },
};

function escapeXml(value: string | number | null | undefined) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function absoluteUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_DOMAIN}${path.startsWith('/') ? path : `/${path}`}`;
}

function googleProductCategory(product: { id: string; category: string }) {
  const direct = GOOGLE_PRODUCT_CATEGORY_BY_ID[product.id];
  if (direct) return direct;
  if (product.category === 'fe-devocao') return 97;
  return 5609;
}

function englishDimensions(value: string) {
  return value
    .replace(/Comprimento:/g, 'Length:')
    .replace(/Largura:/g, 'Width:')
    .replace(/Altura com a cruz da igrejinha do meio:/g, 'Height including the center church cross:')
    .replace(/Altura:/g, 'Height:')
    .replace(/Peso:/g, 'Weight:');
}

function englishColor(value: string) {
  return value
    .replace(/Terracota/g, 'Terracotta')
    .replace(/Branco/g, 'White')
    .replace(/Preto/g, 'Black')
    .replace(/Dourado/g, 'Gold')
    .replace(/Dourada/g, 'Gold')
    .replace(/Colorida/g, 'Multicolor');
}

function measurementTags(id: string) {
  const item = getPieceMeasurements(id);
  const box = getParcelMeasurements(id);
  const fields: [string, number | undefined, 'cm' | 'g'][] = [
    ['product_length', item?.lengthCm, 'cm'], ['product_width', item?.widthCm, 'cm'],
    ['product_height', item?.heightCm, 'cm'], ['product_weight', item?.netWeightG, 'g'],
    ['shipping_length', box?.lengthCm, 'cm'], ['shipping_width', box?.widthCm, 'cm'],
    ['shipping_height', box?.heightCm, 'cm'], ['shipping_weight', box?.grossWeightG, 'g'],
  ];
  return fields.filter(([, value]) => value != null)
    .map(([tag, value, unit]) => `<g:${tag}>${value} ${unit}</g:${tag}>`).join('\n          ');
}

function shippingTags(shipping: Awaited<ReturnType<typeof getGoogleMerchantInternationalShipping>>) {
  return shipping.map((option) => `<g:shipping>
            <g:country>${option.country}</g:country>
            <g:service>${escapeXml(option.service)}</g:service>
            <g:price>${option.price.toFixed(2)} BRL</g:price>
          </g:shipping>`).join('\n          ');
}

export async function GET() {
  const offers = getCatalogOffers().filter(({ product }) => product.id !== 'cachimbo' && product.price > 0);

  const builtItems = await Promise.all(offers.map(async ({ product, groupId, size, color }) => {
    const shipping = await getGoogleMerchantInternationalShipping(product.id);

    // Itens grandes que ainda exigem cotação manual não entram no feed
    // internacional até terem embalagem/peso suficientes para compra online.
    if (!shipping.length) return null;

    const hasSale = product.promotionalPrice != null && product.promotionalPrice < product.price;
    const curatedImages = getAttentionOrderedImages(product);
    const mainImage = curatedImages[0] ? absoluteUrl(curatedImages[0]) : `${SITE_DOMAIN}/images/placeholder.svg`;
    const additionalImages = curatedImages.slice(1, 10);
    const copy = englishProductCopy(product.id, product.name, product.description);
    const variant = IGREJA_VARIANTS[product.id];
    const itemGroupId = groupId ?? variant?.itemGroupId;
    const itemSize = size ?? variant?.size;

    return `
        <item>
          <g:id>${escapeXml(product.id)}-en</g:id>
          <g:title>${escapeXml(copy.title ?? copy.name)}</g:title>
          <g:short_title>${escapeXml(copy.name)}</g:short_title>
          <g:description>${escapeXml(copy.description)}</g:description>
          <g:product_highlight>Ships internationally from Agô Trancoso in Brazil.</g:product_highlight>
          <g:product_highlight>International shipping is shown before payment.</g:product_highlight>
          <g:link>${escapeXml(`${SITE_DOMAIN}/en/produtos/${product.id}`)}</g:link>
          <g:mobile_link>${escapeXml(`${SITE_DOMAIN}/en/produtos/${product.id}`)}</g:mobile_link>
          <g:image_link>${escapeXml(mainImage)}</g:image_link>
          ${additionalImages.map((image) => `<g:additional_image_link>${escapeXml(absoluteUrl(image))}</g:additional_image_link>`).join('\n          ')}
          <g:availability>${product.available ? 'in_stock' : 'out_of_stock'}</g:availability>
          <g:condition>new</g:condition>
          <g:price>${product.price.toFixed(2)} BRL</g:price>
          ${hasSale ? `<g:sale_price>${product.promotionalPrice!.toFixed(2)} BRL</g:sale_price>` : ''}
          <g:identifier_exists>no</g:identifier_exists>
          <g:material>Ceramic</g:material>
          ${measurementTags(product.id)}
          <g:google_product_category>${googleProductCategory(product)}</g:google_product_category>
          <g:product_type>${escapeXml(englishProductType(product.category))}</g:product_type>
          ${product.dimensions ? `<g:product_detail>
            <g:section_name>Product details</g:section_name>
            <g:attribute_name>Dimensions</g:attribute_name>
            <g:attribute_value>${escapeXml(englishDimensions(product.dimensions))}</g:attribute_value>
          </g:product_detail>` : ''}
          ${itemGroupId ? `<g:item_group_id>${escapeXml(itemGroupId)}-en</g:item_group_id>` : ''}
          ${itemSize ? `<g:size>${escapeXml(itemSize)}</g:size>` : ''}
          ${color ? `<g:color>${escapeXml(englishColor(color))}</g:color>` : ''}
          <g:custom_label_0>International English</g:custom_label_0>
          ${shippingTags(shipping)}
        </item>`;
  }));

  const items = builtItems.filter(Boolean).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Agô Trancoso — International English</title>
    <link>${escapeXml(`${SITE_DOMAIN}/en`)}</link>
    <description>Trancoso-inspired ceramic décor, church miniatures, devotional pieces and keepsakes available from Agô Trancoso with international checkout.</description>
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
