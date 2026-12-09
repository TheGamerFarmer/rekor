export interface Actualite {
  id: string;
  titre: string;
  summary: string;
  image: string;
  date: string;
  corps: string;
}

export type ActualiteInput = Pick<Actualite, 'titre' | 'summary' | 'corps'>;

export const DEFAULT_ACTUALITE_IMAGE = '/images/volley2.jpg';
