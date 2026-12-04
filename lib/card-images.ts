import {
  buildScryfallImageUrl as buildScryfallWebpUrl,
  normalizeScryfallImageUrl,
  replaceScryfallImageVariant,
} from '@/wxapp/utils/scryfall-images';

const MTGCH_IMAGE_HOST = 'images.mtgch.com';

export type ScryfallVariant = 'art' | 'grid' | 'display';
export type MtgchImageLocale = 'zhs';
export type MtgchImageVariant = 'large';

export const buildScryfallImageUrl = (id: string, variant: ScryfallVariant = 'grid') => {
  return buildScryfallWebpUrl(id, variant);
};

export const buildMtgchImageUrl = (
  id: string,
  locale: MtgchImageLocale = 'zhs',
  variant: MtgchImageVariant = 'large'
) => {
  return `https://${MTGCH_IMAGE_HOST}/${locale}/${variant}/front/${id.slice(0, 1)}/${id.slice(1, 2)}/${id}.webp`;
};

export const getCardArtCropUrl = (cardUrl?: string | null, scryfallId?: string | null) => {
  const fromUrl = replaceScryfallImageVariant(cardUrl, 'art');
  if (fromUrl) return fromUrl;

  if (scryfallId) {
    return buildScryfallImageUrl(scryfallId, 'art');
  }

  return cardUrl ?? null;
};

export const getCardFullImageUrl = (
  cardUrl?: string | null,
  scryfallId?: string | null,
  variant: Exclude<ScryfallVariant, 'art'> = 'display'
) => {
  if (cardUrl) return normalizeScryfallImageUrl(cardUrl);
  if (scryfallId) {
    return buildScryfallImageUrl(scryfallId, variant);
  }
  return null;
};

