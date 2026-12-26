/**
 * Each service is represented by a real-life flower: a cut-out photograph made with
 * scripts/flora/cutout.py from the masters in brand/flora/photo.
 */
export type FlowerSpecies = 'lily' | 'orchid' | 'sunflower' | 'rose' | 'sakura' | 'poppy';

export interface Flower {
  species: FlowerSpecies;
  /** Common name, used for the image alt text. */
  nameEs: string;
  nameEn: string;
  /** Transparent image without extension; `.webp` (1024px) and `-640w.webp` exist. */
  still: string;
}

const flower = (species: FlowerSpecies, nameEs: string, nameEn: string): Flower => ({
  species,
  nameEs,
  nameEn,
  still: `/flora/${species}`,
});

export const FLOWER_BY_SERVICE: Record<string, Flower> = {
  'software-empresarial': flower('lily', 'Azucena', 'Madonna lily'),
  'inteligencia-artificial': flower('orchid', 'Orquídea Phalaenopsis', 'Phalaenopsis orchid'),
  'desarrollo-web-movil': flower('sunflower', 'Girasol', 'Sunflower'),
  ciberseguridad: flower('rose', 'Rosa', 'Rose'),
  'diseno-ui-ux': flower('sakura', 'Flor de cerezo', 'Cherry blossom'),
  'nube-aws': flower('poppy', 'Amapola azul del Himalaya', 'Himalayan blue poppy'),
};

export const getServiceFlower = (slug: string): Flower | undefined => FLOWER_BY_SERVICE[slug];

export const flowerSrcSet = ({ still }: Flower) => `${still}-640w.webp 640w, ${still}.webp 1024w`;
