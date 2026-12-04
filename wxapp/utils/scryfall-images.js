const SCRYFALL_CARD_HOST = 'https://cards.scryfall.io';
const SCRYFALL_IMAGE_PATH = /^https?:\/\/cards\.scryfall\.io\/([a-z_]+)(\/(?:front|back)\/[a-f0-9]\/[a-f0-9]\/[a-f0-9-]{36})\.(?:jpe?g|png|webp)([?#].*)?$/i;

const LEGACY_VARIANTS = new Map([
  ['small', 'thumb'],
  ['normal', 'grid'],
  ['large', 'display'],
  ['border_crop', 'crop'],
  ['art_crop', 'art'],
  ['png', 'display'],
]);

/**
 * @param {string} id Scryfall 印刷版 ID
 * @param {string} [variant] WebP 规格
 * @returns {string} 正面卡图地址
 */
function buildScryfallImageUrl(id, variant = 'display') {
  return `${SCRYFALL_CARD_HOST}/${variant}/front/${id.slice(0, 1)}/${id.slice(1, 2)}/${id}.webp`;
}

/**
 * @param {string | null | undefined} url 原卡图地址
 * @param {string} [variant] 目标 WebP 规格，省略时按旧规格转换
 * @returns {string | null} 保留卡面和版本参数的新地址，无法转换时返回 null
 */
function replaceScryfallImageVariant(url, variant) {
  const match = typeof url === 'string' && url.match(SCRYFALL_IMAGE_PATH);
  if (!match) return null;

  const [, originalVariant, cardPath, suffix = ''] = match;
  const targetVariant = variant || LEGACY_VARIANTS.get(originalVariant.toLowerCase());
  if (!targetVariant) return null;

  return `${SCRYFALL_CARD_HOST}/${targetVariant}${cardPath}.webp${suffix}`;
}

/**
 * @param {string} url 原卡图地址
 * @returns {string} 旧 Scryfall 地址的 WebP 版本或原地址
 */
function normalizeScryfallImageUrl(url) {
  return replaceScryfallImageVariant(url) || url;
}

module.exports = {
  buildScryfallImageUrl,
  normalizeScryfallImageUrl,
  replaceScryfallImageVariant,
};
