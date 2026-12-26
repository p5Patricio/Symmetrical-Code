/**
 * Each service is represented by a real-life flower, built procedurally in Blender
 * (scripts/flora). The landing cards show a Cycles still; the service page loads
 * the live model from /flora/<species>.glb.
 */
export type FlowerSpecies = 'lily' | 'orchid' | 'sunflower' | 'rose' | 'sakura' | 'lotus';

export interface Flower {
  species: FlowerSpecies;
  /** Common name, used for the image alt text. */
  nameEs: string;
  nameEn: string;
  model: string;
  /** Transparent still without extension; `.webp`, `-640w.webp` and `-160w.webp` variants exist. */
  still: string;
  /** Sheen tint for the live model's petals. */
  sheen: string;
}

const flower = (species: FlowerSpecies, nameEs: string, nameEn: string, sheen: string): Flower => ({
  species,
  nameEs,
  nameEn,
  model: `/flora/${species}.glb`,
  still: `/flora/${species}`,
  sheen,
});

export const FLOWER_BY_SERVICE: Record<string, Flower> = {
  'software-empresarial': flower('lily', 'Azucena', 'Madonna lily', '#fff1c2'),
  'inteligencia-artificial': flower('orchid', 'Orquídea Phalaenopsis', 'Phalaenopsis orchid', '#d43fae'),
  'desarrollo-web-movil': flower('sunflower', 'Girasol', 'Sunflower', '#f0a800'),
  ciberseguridad: flower('rose', 'Rosa', 'Rose', '#c8102e'),
  'diseno-ui-ux': flower('sakura', 'Flor de cerezo', 'Cherry blossom', '#ffb3cc'),
  'nube-aws': flower('lotus', 'Flor de loto', 'Lotus flower', '#f27aa8'),
};

export const getServiceFlower = (slug: string): Flower | undefined => FLOWER_BY_SERVICE[slug];
