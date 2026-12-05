import { Fragrance, FragranceStatus, TemperatureProfile } from '../types/fragrance';
import { EXCEL_MATRIX_BASES, EXCEL_MATRIX_PARTNERS } from './excelDatabase';

interface RawScentlabBottle {
  id: string;
  name: string;
  house: string;
  segment: string;
  concentration: string;
  concWeight: number;
  heaviness: number;
  temp: Exclude<TemperatureProfile, 'Niet opgegeven'>;
  notes: string[];
  season: string;
  owned: boolean;
  status?: FragranceStatus;
  priceInfo?: string;
  skinChemistryScore?: number;
  liquidFill?: number;
  tint?: string;
  layerRole?: 'base_anchor' | 'top_lift' | 'bridge';
  inspiredBy?: string;
}

export const SCENTLAB_DB_BOTTLES: RawScentlabBottle[] = [
  // A. Huidige collectie / Owned & Core Bench
  { id: 'larive-heroic', name: 'Heroic Man', house: 'La Rive', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['kastanje', 'vanille', 'kardemom', 'roze peper', 'amber'], season: 'Herfst / Winter', owned: true, status: 'OWNED', priceInfo: 'Eigen Collectie', skinChemistryScore: 7.8, liquidFill: 0.74, tint: '#C2410C', layerRole: 'base_anchor', inspiredBy: 'Emporio Armani Stronger With You' },
  { id: 'larive-extreme', name: 'Extreme Story', house: 'La Rive', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 4, temp: 'Fris', notes: ['bergamot', 'peper', 'ambroxan', 'lavendel', 'cederhout'], season: 'Lente / Zomer / Allround', owned: true, status: 'OWNED', priceInfo: 'Eigen Collectie', skinChemistryScore: 8.2, liquidFill: 0.68, tint: '#38BDF8', layerRole: 'bridge', inspiredBy: 'Dior Sauvage EDT' },
  { id: 'larive-aqua', name: 'Aqua', house: 'La Rive', segment: 'Designer / Daily', concentration: 'EDT', concWeight: 1, heaviness: 3, temp: 'Fris', notes: ['citrus', 'mariene noten', 'bergamot', 'basilicum', 'sandelhout'], season: 'Lente / Zomer', owned: true, status: 'OWNED', priceInfo: 'Eigen Collectie', skinChemistryScore: 8.5, liquidFill: 0.7, tint: '#0EA5E9', layerRole: 'top_lift', inspiredBy: 'Giorgio Armani Acqua di Giò' },
  { id: 'boss-limited', name: 'Boss Bottled Limited', house: 'Hugo Boss', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 6, temp: 'Warm', notes: ['appel', 'kaneel', 'sandelhout', 'vanille', 'hout'], season: 'Herfst / Winter', owned: true, status: 'OWNED', priceInfo: 'Eigen Collectie', skinChemistryScore: 8.1, liquidFill: 0.72, tint: '#F59E0B', layerRole: 'bridge' },
  { id: 'coach-green', name: 'Coach Green', house: 'Coach', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 3, temp: 'Fris', notes: ['kiwi', 'bergamot', 'rozemarijn', 'cederhout', 'eikenmos'], season: 'Lente / Zomer', owned: true, status: 'OWNED', priceInfo: 'Eigen Collectie', skinChemistryScore: 9.4, liquidFill: 0.66, tint: '#22C55E', layerRole: 'top_lift' },
  { id: 'jpg-paradise-garden', name: 'Le Beau Paradise Garden', house: 'Jean Paul Gaultier', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 5, temp: 'Fris', notes: ['groene vijg', 'kokosnoot', 'zeewater', 'munt', 'sandelhout', 'tonkaboon'], season: 'Lente / Zomer / Allround', owned: true, status: 'TESTED_WIN', priceInfo: 'Verified Skin Champion', skinChemistryScore: 9.8, liquidFill: 0.84, tint: '#10B981', layerRole: 'top_lift', inspiredBy: 'Signature Green-Fig Powerhouse' },

  // B. Wishlist & Drugstore / Designer
  { id: 'theom-royal-affair', name: 'Royal Affair', house: 'House of Thêom', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['saffraan', 'kardemom', 'vanille', 'roos', 'amber'], season: 'Herfst / Avond', owned: false, status: 'WISHLIST', priceInfo: '€24,99 Kruidvat', skinChemistryScore: 8.3, liquidFill: 0.82, tint: '#B45309', layerRole: 'base_anchor' },
  { id: 'theom-heavens-reserve', name: "Heaven's Reserve", house: 'House of Thêom', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 9, temp: 'Warm', notes: ['cognac', 'kaneel', 'praline', 'tonkaboon', 'eikenmos', 'vanille'], season: 'Herfst / Diepe Winter', owned: false, status: 'WISHLIST', priceInfo: '€24,99 / €34,99 Duo Set', skinChemistryScore: 8.1, liquidFill: 0.86, tint: '#D97706', layerRole: 'base_anchor', inspiredBy: "Kilian Angels' Share Reserve" },
  { id: 'lattafa-khamrah', name: 'Khamrah', house: 'Lattafa', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 9, temp: 'Warm', notes: ['kaneel', 'nootmuskaat', 'dadels', 'praline', 'vanille', 'tonkaboon'], season: 'Herfst / Winter', owned: false, status: 'WISHLIST', priceInfo: '€25,00 Kruidvat', skinChemistryScore: 8.2, liquidFill: 0.85, tint: '#D97706', layerRole: 'base_anchor', inspiredBy: "Kilian Angels' Share" },
  { id: 'kl-bois-de-vetiver', name: 'Bois de Vétiver', house: 'Karl Lagerfeld', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 4, temp: 'Fris', notes: ['bloedsinaasappel', 'roze grapefruit', 'vetiver', 'roos', 'ambroxan'], season: 'Lente / Zomer / Kantoor', owned: false, status: 'WISHLIST', priceInfo: 'Drugstore / Designer Value', skinChemistryScore: 9.1, liquidFill: 0.78, tint: '#EA580C', layerRole: 'bridge' },
  { id: 'jimmy-choo-man-aqua', name: 'Man Aqua', house: 'Jimmy Choo', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 3, temp: 'Fris', notes: ['kardemom', 'grapefruit', 'zeewater', 'salie', 'patchouli'], season: 'Lente / Zomer', owned: false, status: 'WISHLIST', priceInfo: 'Designer Fresh', skinChemistryScore: 8.6, liquidFill: 0.76, tint: '#0EA5E9', layerRole: 'top_lift' },
  { id: 'chanel-allure-homme-sport', name: 'Allure Homme Sport', house: 'Chanel', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 4, temp: 'Fris', notes: ['sinaasappel', 'zeewater', 'aldehyden', 'cederhout', 'tonkaboon', 'witte muskus'], season: 'Lente / Zomer / Allround', owned: false, status: 'WISHLIST', priceInfo: 'Sample Tested', skinChemistryScore: 8.9, liquidFill: 0.8, tint: '#CBD5E1', layerRole: 'top_lift' },
  { id: 'armani-code', name: 'Armani Code', house: 'Giorgio Armani', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 6, temp: 'Gebalanceerd', notes: ['bergamot', 'iris', 'salie', 'tonkaboon', 'cederhout'], season: 'Herfst / Avond / Werk', owned: false, status: 'WISHLIST', priceInfo: 'Sample Tested', skinChemistryScore: 8.4, liquidFill: 0.8, tint: '#1E293B', layerRole: 'bridge' },
  { id: 'tommy-hilfiger-tommy', name: 'Tommy', house: 'Tommy Hilfiger', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 3, temp: 'Fris', notes: ['munt', 'bergamot', 'cranberry', 'appel', 'katoenbloem', 'amber'], season: 'Lente / Zomer', owned: false, status: 'WISHLIST', priceInfo: 'Drugstore Classic', skinChemistryScore: 8.3, liquidFill: 0.74, tint: '#38BDF8', layerRole: 'top_lift' },
  { id: 'van-gils-frosted', name: 'Frosted', house: 'Van Gils', segment: 'Designer / Daily', concentration: 'EDT', concWeight: 1, heaviness: 3, temp: 'Fris', notes: ['citrus', 'munt', 'zeewater', 'cederhout', 'muskus'], season: 'Lente / Zomer', owned: false, status: 'WISHLIST', priceInfo: 'Drugstore Fresh', skinChemistryScore: 7.9, liquidFill: 0.75, tint: '#7DD3FC', layerRole: 'top_lift' },
  { id: 'jawhara-sweet-dates', name: 'Sweet Dates', house: 'Jawhara', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['dadels', 'honing', 'kaneel', 'vanille', 'amber'], season: 'Herfst / Winter', owned: false, status: 'WISHLIST', priceInfo: 'Drugstore Arabian', skinChemistryScore: 7.9, liquidFill: 0.82, tint: '#92400E', layerRole: 'base_anchor' },
  { id: 'jawhara-golden-nectar', name: 'Golden Nectar', house: 'Jawhara', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['sinaasappelbloesem', 'honing', 'amber', 'sandelhout', 'vanille'], season: 'Herfst / Avond', owned: false, status: 'WISHLIST', priceInfo: 'Drugstore Arabian', skinChemistryScore: 8.1, liquidFill: 0.82, tint: '#F59E0B', layerRole: 'base_anchor' },
  { id: 'swiss-arabian-shaghaf-oud', name: 'Shaghaf Oud', house: 'Swiss Arabian', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 10, temp: 'Donker', notes: ['saffraan', 'oud', 'roos', 'praline', 'vanille'], season: 'Diepe Winter', owned: false, status: 'WISHLIST', priceInfo: 'Oriental Powerhouse', skinChemistryScore: 8.0, liquidFill: 0.88, tint: '#D4AF37', layerRole: 'base_anchor', inspiredBy: 'Lancôme Oud Bouquet' },

  // Dior
  { id: 'dior-sauvage-edt', name: 'Sauvage EDT', house: 'Dior', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 4, temp: 'Fris', notes: ['bergamot', 'peper', 'ambroxan', 'lavendel', 'cederhout'], season: 'Allround / Lente / Zomer', owned: false, tint: '#38BDF8', layerRole: 'top_lift' },
  { id: 'dior-sauvage-edp', name: 'Sauvage EDP', house: 'Dior', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 6, temp: 'Gebalanceerd', notes: ['bergamot', 'steranijs', 'nootmuskaat', 'ambroxan', 'vanille'], season: 'Herfst / Allround', owned: false, tint: '#60A5FA', layerRole: 'bridge' },
  { id: 'dior-sauvage-elixir', name: 'Sauvage Elixir', house: 'Dior', segment: 'Designer', concentration: 'Elixir', concWeight: 4, heaviness: 9, temp: 'Donker', notes: ['kaneel', 'nootmuskaat', 'kardemom', 'grapefruit', 'zoethout', 'sandelhout'], season: 'Winter / Avond', owned: false, liquidFill: 0.88, tint: '#1D4ED8', layerRole: 'base_anchor' },
  { id: 'dior-homme-intense', name: 'Dior Homme Intense', house: 'Dior', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['iris', 'peer', 'ambrette', 'cederhout', 'vetiver'], season: 'Herfst / Winter', owned: false, tint: '#B78B52', layerRole: 'base_anchor' },

  // Jean Paul Gaultier
  { id: 'jpg-lemale-edt', name: 'Le Male EDT', house: 'Jean Paul Gaultier', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 5, temp: 'Gebalanceerd', notes: ['munt', 'lavendel', 'vanille', 'kaneel', 'kardemom'], season: 'Lente / Herfst', owned: false, tint: '#2DD4BF', layerRole: 'bridge' },
  { id: 'jpg-lemale-leparfum', name: 'Le Male Le Parfum', house: 'Jean Paul Gaultier', segment: 'Designer', concentration: 'Parfum', concWeight: 3, heaviness: 7, temp: 'Warm', notes: ['kardemom', 'iris', 'lavendel', 'vanille', 'hout'], season: 'Herfst / Winter', owned: false, tint: '#D97706', layerRole: 'base_anchor' },
  { id: 'jpg-lemale-elixir', name: 'Le Male Elixir', house: 'Jean Paul Gaultier', segment: 'Designer', concentration: 'Elixir', concWeight: 4, heaviness: 9, temp: 'Warm', notes: ['honing', 'tabak', 'vanille', 'munt', 'tonkaboon'], season: 'Winter / Uitgaan', owned: true, status: 'OWNED', priceInfo: 'Eigen Collectie · Tested Left Hand', skinChemistryScore: 7.4, liquidFill: 0.88, tint: '#F59E0B', layerRole: 'base_anchor' },
  { id: 'jpg-ultramale', name: 'Ultra Male', house: 'Jean Paul Gaultier', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['peer', 'kaneel', 'zwarte vanille', 'munt', 'amber'], season: 'Herfst / Winter / Club', owned: false, tint: '#A855F7', layerRole: 'base_anchor' },

  // Emporio Armani
  { id: 'armani-swy-edt', name: 'Stronger With You EDT', house: 'Emporio Armani', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 6, temp: 'Warm', notes: ['kastanje', 'kardemom', 'roze peper', 'vanille', 'salie'], season: 'Herfst / Winter', owned: false, tint: '#D97706', layerRole: 'base_anchor' },
  { id: 'armani-swy-intensely', name: 'Stronger With You Intensely', house: 'Emporio Armani', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['kaneel', 'kastanje', 'toffee', 'vanille', 'amber'], season: 'Winter / Avond', owned: false, tint: '#B45309', layerRole: 'base_anchor' },
  { id: 'armani-swy-oud', name: 'Stronger With You Oud', house: 'Emporio Armani', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Donker', notes: ['oud', 'lavendel', 'vanille', 'kastanje', 'leer'], season: 'Winter', owned: false, tint: '#7E22CE', layerRole: 'base_anchor' },

  // Carolina Herrera
  { id: 'ch-badboy-leparfum', name: 'Bad Boy Le Parfum', house: 'Carolina Herrera', segment: 'Designer', concentration: 'Parfum', concWeight: 3, heaviness: 7, temp: 'Donker', notes: ['grapefruit', 'hennep', 'zwarte peper', 'leer', 'vetiver'], season: 'Herfst / Avond', owned: false, tint: '#475569', layerRole: 'base_anchor' },
  { id: 'ch-badboy-cobalt', name: 'Bad Boy Cobalt Elixir', house: 'Carolina Herrera', segment: 'Designer', concentration: 'Elixir', concWeight: 4, heaviness: 8, temp: 'Gebalanceerd', notes: ['salie', 'zwarte peper', 'pruim', 'truffel', 'vanille', 'hout'], season: 'Herfst / Winter', owned: false, tint: '#2563EB', layerRole: 'base_anchor' },

  // Chanel, YSL, Prada, Louis Vuitton
  { id: 'chanel-bdc-edt', name: 'Bleu de Chanel EDT', house: 'Chanel', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 4, temp: 'Fris', notes: ['citroen', 'grapefruit', 'gember', 'wierook', 'cederhout'], season: 'Allround / Kantoor', owned: false, tint: '#38BDF8', layerRole: 'top_lift' },
  { id: 'chanel-bdc-parfum', name: 'Bleu de Chanel Parfum', house: 'Chanel', segment: 'Designer', concentration: 'Parfum', concWeight: 3, heaviness: 6, temp: 'Gebalanceerd', notes: ['citroenschil', 'lavendel', 'sandelhout', 'cederhout', 'amber'], season: 'Allround / Avond', owned: false, tint: '#1E40AF', layerRole: 'bridge' },
  { id: 'ysl-y-edp', name: 'Y Eau de Parfum', house: 'Yves Saint Laurent', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 5, temp: 'Fris', notes: ['appel', 'gember', 'salie', 'jeneverbes', 'amberhout'], season: 'Lente / Zomer / Herfst', owned: false, tint: '#0EA5E9', layerRole: 'top_lift' },
  { id: 'ysl-lanuit', name: "La Nuit de L'Homme EDT", house: 'Yves Saint Laurent', segment: 'Designer', concentration: 'EDT', concWeight: 1, heaviness: 5, temp: 'Warm', notes: ['kardemom', 'lavendel', 'cederhout', 'vetiver'], season: 'Avond / Date', owned: false, tint: '#C2410C', layerRole: 'bridge' },
  { id: 'prada-lhomme-intense', name: "Prada L'Homme Intense", house: 'Prada', segment: 'Designer', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Donker', notes: ['iris', 'amber', 'leer', 'tonkaboon', 'patchouli'], season: 'Herfst / Winter', owned: false, tint: '#94A3B8', layerRole: 'base_anchor' },
  { id: 'lv-imagination', name: 'Imagination', house: 'Louis Vuitton', segment: 'Niche', concentration: 'EDP', concWeight: 2, heaviness: 3, temp: 'Fris', notes: ['citroen', 'bergamot', 'gember', 'zwarte thee', 'kaneel', 'ambroxan'], season: 'Lente / Zomer', owned: false, tint: '#38BDF8', layerRole: 'top_lift' },
  { id: 'lv-ombre-nomade', name: 'Ombre Nomade', house: 'Louis Vuitton', segment: 'Niche', concentration: 'Parfum', concWeight: 3, heaviness: 10, temp: 'Donker', notes: ['oud', 'wierook', 'roos', 'framboos', 'saffraan', 'leer'], season: 'Diepe Winter', owned: false, tint: '#7E22CE', layerRole: 'base_anchor' },

  // Tom Ford, Creed, Parfums de Marly
  { id: 'tf-ombre-leather', name: 'Ombré Leather Parfum', house: 'Tom Ford', segment: 'Niche', concentration: 'Parfum', concWeight: 3, heaviness: 8, temp: 'Donker', notes: ['leer', 'viooltjesblad', 'kardemom', 'cederhout', 'tabak'], season: 'Herfst / Winter', owned: false, liquidFill: 0.8, tint: '#78350F', layerRole: 'base_anchor' },
  { id: 'tf-tobacco-vanille', name: 'Tobacco Vanille', house: 'Tom Ford', segment: 'Niche', concentration: 'EDP', concWeight: 2, heaviness: 9, temp: 'Warm', notes: ['tabak', 'vanille', 'cacao', 'gedroogd fruit', 'kruiden'], season: 'Winter', owned: false, tint: '#9A3412', layerRole: 'base_anchor' },
  { id: 'tf-oud-wood', name: 'Oud Wood', house: 'Tom Ford', segment: 'Niche', concentration: 'EDP', concWeight: 2, heaviness: 6, temp: 'Gebalanceerd', notes: ['oud', 'sandelhout', 'kardemom', 'vetiver', 'vanille'], season: 'Herfst / Winter', owned: false, tint: '#7C3AED', layerRole: 'bridge' },
  { id: 'tf-lost-cherry', name: 'Lost Cherry', house: 'Tom Ford', segment: 'Niche', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['kers', 'amandel', 'kaneel', 'tonkaboon', 'sandelhout'], season: 'Herfst / Avond', owned: false, tint: '#E11D48', layerRole: 'base_anchor' },
  { id: 'creed-aventus', name: 'Aventus', house: 'Creed', segment: 'Niche', concentration: 'EDP', concWeight: 2, heaviness: 5, temp: 'Fris', notes: ['ananas', 'bergamot', 'appel', 'berk', 'eikenmos', 'ambergris'], season: 'Lente / Zomer / Herfst', owned: false, tint: '#EAB308', layerRole: 'top_lift' },
  { id: 'pdm-layton', name: 'Layton', house: 'Parfums de Marly', segment: 'Niche', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['appel', 'kardemom', 'vanille', 'peper', 'sandelhout'], season: 'Herfst / Winter', owned: false, tint: '#B78B52', layerRole: 'base_anchor' },
  { id: 'pdm-herod', name: 'Herod', house: 'Parfums de Marly', segment: 'Niche', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['tabak', 'kaneel', 'vanille', 'wierook', 'cederhout'], season: 'Winter', owned: false, tint: '#92400E', layerRole: 'base_anchor' },
  { id: 'pdm-althair', name: 'Althaïr', house: 'Parfums de Marly', segment: 'Niche', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['vanille', 'kaneel', 'kardemom', 'oranjebloesem', 'praline', 'amber'], season: 'Herfst / Winter', owned: false, tint: '#D97706', layerRole: 'base_anchor' },

  // Kleine Niche
  { id: 'mancera-cedrat-boise', name: 'Cedrat Boise', house: 'Mancera', segment: 'Kleine Niche', concentration: 'EDP', concWeight: 2, heaviness: 5, temp: 'Fris', notes: ['citroen', 'zwarte bes', 'bergamot', 'leer', 'cederhout', 'eikenmos'], season: 'Lente / Zomer / Herfst', owned: false, tint: '#FACC15', layerRole: 'top_lift' },
  { id: 'mancera-red-tobacco', name: 'Red Tobacco', house: 'Mancera', segment: 'Kleine Niche', concentration: 'EDP', concWeight: 2, heaviness: 10, temp: 'Donker', notes: ['kaneel', 'tabak', 'oud', 'wierook', 'saffraan', 'appel', 'vanille'], season: 'Diepe Winter', owned: false, liquidFill: 0.85, tint: '#DC2626', layerRole: 'base_anchor' },
  { id: 'nishane-hacivat', name: 'Hacivat', house: 'Nishane', segment: 'Kleine Niche', concentration: 'Extrait', concWeight: 4, heaviness: 7, temp: 'Fris', notes: ['ananas', 'grapefruit', 'bergamot', 'eikenmos', 'cederhout', 'patchouli'], season: 'Lente / Zomer / Herfst', owned: false, liquidFill: 0.82, tint: '#FACC15', layerRole: 'top_lift' },
  { id: 'nishane-ani', name: 'Ani', house: 'Nishane', segment: 'Kleine Niche', concentration: 'Extrait', concWeight: 4, heaviness: 8, temp: 'Warm', notes: ['gember', 'bergamot', 'kardemom', 'vanille', 'zwarte bes', 'sandelhout'], season: 'Herfst / Winter', owned: false, tint: '#F59E0B', layerRole: 'base_anchor' },
  { id: 'initio-side-effect', name: 'Side Effect', house: 'Initio Parfums Privés', segment: 'Kleine Niche', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['rum', 'tabak', 'vanille', 'kaneel', 'saffraan'], season: 'Herfst / Winter / Avond', owned: false, tint: '#9333EA', layerRole: 'base_anchor' },
  { id: 'initio-ofg', name: 'Oud for Greatness', house: 'Initio Parfums Privés', segment: 'Kleine Niche', concentration: 'EDP', concWeight: 2, heaviness: 9, temp: 'Donker', notes: ['oud', 'saffraan', 'nootmuskaat', 'lavendel', 'patchouli'], season: 'Winter / Statement', owned: false, tint: '#6D28D9', layerRole: 'base_anchor' },
  { id: 'xerjoff-naxos', name: 'XJ 1861 Naxos', house: 'Xerjoff', segment: 'Kleine Niche', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['honing', 'tabak', 'lavendel', 'bergamot', 'kaneel', 'vanille'], season: 'Herfst / Winter', owned: false, tint: '#F59E0B', layerRole: 'base_anchor' },
  { id: 'orto-megamare', name: 'Megamare', house: 'Orto Parisi', segment: 'Kleine Niche', concentration: 'Parfum', concWeight: 3, heaviness: 8, temp: 'Fris', notes: ['zeezout', 'zeewier', 'ambroxan', 'bergamot', 'cederhout'], season: 'Zomer / Beastmode', owned: false, tint: '#0F766E', layerRole: 'top_lift' },
  { id: 'nasomatto-afgano', name: 'Black Afgano', house: 'Nasomatto', segment: 'Kleine Niche', concentration: 'Extrait', concWeight: 4, heaviness: 10, temp: 'Donker', notes: ['hennep', 'wierook', 'oud', 'koffie', 'tabak', 'hars'], season: 'Diepe Winter', owned: false, tint: '#334155', layerRole: 'base_anchor' },

  // C. Afnan Catalog (Notino Archive — 12 Kern + 20 Catalogus)
  { id: 'afnan-rare-reef', name: 'Rare Reef', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 5, temp: 'Fris', notes: ['groene noten', 'citrus', 'vijg', 'zeewater', 'gember', 'cederhout'], season: 'Lente / Zomer / Allround', owned: false, status: 'WISHLIST', priceInfo: 'Notino Extrait', skinChemistryScore: 9.6, liquidFill: 0.84, tint: '#10B981', layerRole: 'top_lift' },
  { id: 'afnan-historic-sahara', name: 'Historic Sahara', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 8, temp: 'Warm', notes: ['bourbon vanille', 'kaneel', 'kardemom', 'oranjebloesem', 'praline', 'amber'], season: 'Herfst / Winter', owned: false, status: 'WISHLIST', priceInfo: '€30,00 Notino (met code)', skinChemistryScore: 8.7, liquidFill: 0.86, tint: '#D97706', layerRole: 'base_anchor', inspiredBy: 'Parfums de Marly Althaïr' },
  { id: 'afnan-stardust', name: 'Stardust', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 7, temp: 'Warm', notes: ['mandarijn', 'gember', 'saffraan', 'vanille', 'amberhout', 'muskus'], season: 'Herfst / Avond', owned: false, status: 'WISHLIST', priceInfo: '€52,00 Notino (met code)', skinChemistryScore: 8.8, liquidFill: 0.84, tint: '#A855F7', layerRole: 'bridge' },
  { id: 'afnan-rare-carbon', name: 'Rare Carbon', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Donker', notes: ['leer', 'viooltjesblad', 'nootmuskaat', 'kaneel', 'oud', 'vetiver'], season: 'Herfst / Winter', owned: false, status: 'WISHLIST', priceInfo: 'Notino Archive', skinChemistryScore: 9.0, liquidFill: 0.82, tint: '#334155', layerRole: 'base_anchor', inspiredBy: 'Tom Ford Ombré Leather' },
  { id: 'afnan-9pm', name: '9 PM', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['appel', 'kaneel', 'lavendel', 'vanille', 'tonkaboon', 'amber'], season: 'Herfst / Winter / Uitgaan', owned: false, status: 'CATALOG', priceInfo: '€25,99 Kruidvat', skinChemistryScore: 7.9, liquidFill: 0.82, tint: '#4F46E5', layerRole: 'base_anchor', inspiredBy: 'JPG Ultra Male' },
  { id: 'afnan-turathi-blue', name: 'Turathi Homme Blue', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 4, temp: 'Fris', notes: ['grapefruit', 'bergamot', 'gember', 'ambergris', 'hout', 'muskus'], season: 'Lente / Zomer / Allround', owned: false, status: 'CATALOG', priceInfo: '€36,10 Notino', skinChemistryScore: 8.9, liquidFill: 0.8, tint: '#0284C7', layerRole: 'top_lift', inspiredBy: 'Bvlgari Tygar' },
  { id: 'afnan-supremacy-silver', name: 'Supremacy Silver', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 6, temp: 'Fris', notes: ['ananas', 'zwarte bes', 'bergamot', 'appel', 'berk', 'eikenmos'], season: 'Lente / Zomer / Allround', owned: false, status: 'CATALOG', priceInfo: 'Notino Archive', skinChemistryScore: 9.0, liquidFill: 0.8, tint: '#94A3B8', layerRole: 'top_lift', inspiredBy: 'Creed Aventus' },
  { id: 'afnan-9am-dive', name: '9 AM Dive', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 4, temp: 'Fris', notes: ['citroen', 'munt', 'roze peper', 'appel', 'wierook', 'cederhout'], season: 'Lente / Zomer / Sport', owned: false, status: 'CATALOG', priceInfo: 'Notino Archive', skinChemistryScore: 8.6, liquidFill: 0.78, tint: '#0EA5E9', layerRole: 'top_lift', inspiredBy: 'Bleu de Chanel / Y EDP Hybrid' },
  { id: 'afnan-supremacy-ce', name: "Supremacy Collector's Edition", house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Gebalanceerd', notes: ['ananas', 'bergamot', 'appel', 'berk', 'amber', 'eikenmos'], season: 'Allround / Herfst', owned: false, status: 'CATALOG', priceInfo: 'Notino Archive', skinChemistryScore: 8.8, liquidFill: 0.78, tint: '#EAB308', layerRole: 'bridge' },
  { id: 'afnan-supremacy-noi', name: 'Supremacy Not Only Intense', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 8, temp: 'Donker', notes: ['zwarte bes', 'bergamot', 'appel', 'eikenmos', 'patchouli', 'saffraan'], season: 'Herfst / Winter', owned: false, status: 'CATALOG', priceInfo: 'Notino Extrait', skinChemistryScore: 9.1, liquidFill: 0.84, tint: '#D97706', layerRole: 'base_anchor', inspiredBy: 'Nishane Hacivat' },
  { id: 'afnan-9pm-rebel', name: '9PM Rebel (Hybride)', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['ananas', 'appel', 'karamel', 'amber', 'cederhout', 'eikenmos'], season: 'Herfst / Winter / Uitgaan', owned: false, status: 'CATALOG', priceInfo: 'Notino Archive', skinChemistryScore: 8.8, tint: '#EA580C', layerRole: 'base_anchor' },
  { id: 'afnan-9pm-elixir', name: '9 PM Elixir', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'Elixir', concWeight: 4, heaviness: 9, temp: 'Donker', notes: ['kardemom', 'leer', 'vanille', 'lavendel', 'patchouli'], season: 'Winter / Avond', owned: false, status: 'WISHLIST', priceInfo: 'Notino Extrait', skinChemistryScore: 8.6, tint: '#7C3AED', layerRole: 'base_anchor' },
  { id: 'afnan-turathi-electric', name: 'Turathi Electric', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 4, temp: 'Fris', notes: ['peer', 'grapefruit', 'appel', 'gember', 'amber'], season: 'Lente / Zomer', owned: false, status: 'WISHLIST', priceInfo: '€34,70 Notino', skinChemistryScore: 8.7, tint: '#0EA5E9', layerRole: 'top_lift' },

  // Extra 20 Afnan Catalog (Notino Archive)
  { id: 'afnan-turathi-homme', name: 'Turathi Homme', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 6, temp: 'Gebalanceerd', notes: ['bergamot', 'patchouli', 'amber', 'kaneel', 'hout'], season: 'Allround / Herfst', owned: false, tint: '#B45309', layerRole: 'bridge' },
  { id: 'afnan-modest-une', name: 'Modest Une Pour Homme', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 5, temp: 'Fris', notes: ['peper', 'lavendel', 'munt', 'ambroxan', 'vetiver'], season: 'Allround / Kantoor', owned: false, tint: '#38BDF8', layerRole: 'top_lift', inspiredBy: 'Dior Sauvage' },
  { id: 'afnan-tobacco-rush', name: 'Tobacco Rush', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 9, temp: 'Warm', notes: ['tabak', 'kruiden', 'hout', 'zoet', 'amber', 'oud'], season: 'Winter / Avond', owned: false, tint: '#9A3412', layerRole: 'base_anchor', inspiredBy: 'Carolina Herrera Mystery Tobacco' },
  { id: 'afnan-supremacy-in-oud', name: 'Supremacy In Oud', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 9, temp: 'Donker', notes: ['saffraan', 'nootmuskaat', 'lavendel', 'oud', 'patchouli'], season: 'Winter', owned: false, tint: '#6D28D9', layerRole: 'base_anchor', inspiredBy: 'Initio Oud for Greatness' },
  { id: 'afnan-supremacy-incense', name: 'Supremacy Incense', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Donker', notes: ['wierook', 'kardemom', 'bergamot', 'labdanum', 'cederhout'], season: 'Herfst / Winter', owned: false, tint: '#475569', layerRole: 'base_anchor', inspiredBy: 'Amouage Interlude Man' },
  { id: 'afnan-supremacy-in-heaven', name: 'Supremacy In Heaven', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 4, temp: 'Fris', notes: ['mandarijn', 'bergamot', 'zwarte thee', 'zwarte bes', 'sandelhout', 'muskus'], season: 'Lente / Zomer', owned: false, tint: '#E2E8F0', layerRole: 'top_lift', inspiredBy: 'Creed Silver Mountain Water' },
  { id: 'afnan-supremacy-noir', name: 'Supremacy Noir', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Donker', notes: ['berk', 'viooltjesblad', 'leer', 'patchouli', 'labdanum'], season: 'Herfst / Winter', owned: false, tint: '#1E293B', layerRole: 'base_anchor', inspiredBy: 'Bottega Veneta Pour Homme' },
  { id: 'afnan-tribute', name: 'Tribute', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 6, temp: 'Warm', notes: ['roos', 'nootmuskaat', 'saffraan', 'sandelhout', 'wierook'], season: 'Herfst / Avond', owned: false, tint: '#B45309', layerRole: 'bridge' },
  { id: 'afnan-ornament', name: 'Ornament Pour Homme', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 5, temp: 'Fris', notes: ['appel', 'kardemom', 'kruidnagel', 'patchouli', 'amber'], season: 'Allround', owned: false, tint: '#0284C7', layerRole: 'bridge' },
  { id: 'afnan-portrait-abstract', name: 'Portrait Abstract', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Donker', notes: ['wierook', 'rabarber', 'roos', 'leer', 'vetiver'], season: 'Herfst / Winter', owned: false, tint: '#7C2D12', layerRole: 'base_anchor', inspiredBy: 'Amouage Guidance / Portrait DNA' },
  { id: 'afnan-souvenir-desert-rose', name: 'Souvenir Desert Rose', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['roos', 'saffraan', 'muskus', 'amber', 'sandelhout'], season: 'Herfst / Avond', owned: false, tint: '#E11D48', layerRole: 'base_anchor' },
  { id: 'afnan-oud-rising', name: 'Oud Rising', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Donker', notes: ['oud', 'oranjebloesem', 'cipres', 'leer', 'amber'], season: 'Winter', owned: false, tint: '#78350F', layerRole: 'base_anchor' },
  { id: 'afnan-inara-white', name: 'Inara White', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 4, temp: 'Fris', notes: ['bergamot', 'oranjebloesem', 'jasmijn', 'witte muskus', 'vanille'], season: 'Lente / Zomer', owned: false, tint: '#F1F5F9', layerRole: 'top_lift' },
  { id: 'afnan-musk-abiyad', name: 'Musk Abiyad', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 6, temp: 'Gebalanceerd', notes: ['witte muskus', 'roos', 'sandelhout', 'hout'], season: 'Allround', owned: false, tint: '#E2E8F0', layerRole: 'bridge' },
  { id: 'afnan-pure-musk', name: 'Pure Musk', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 5, temp: 'Fris', notes: ['witte muskus', 'bergamot', 'jasmijn', 'cederhout'], season: 'Allround', owned: false, tint: '#CBD5E1', layerRole: 'top_lift' },
  { id: 'afnan-dehn-al-oudh-abiyad', name: 'Dehn Al Oudh Abiyad', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 9, temp: 'Donker', notes: ['oud', 'saffraan', 'hars', 'sandelhout', 'witte muskus'], season: 'Winter', owned: false, tint: '#92400E', layerRole: 'base_anchor' },
  { id: 'afnan-abiyad-mukhallat', name: 'Abiyad Mukhallat', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 8, temp: 'Warm', notes: ['roos', 'saffraan', 'amber', 'oud', 'muskus'], season: 'Herfst / Winter', owned: false, tint: '#D4AF37', layerRole: 'base_anchor' },
  { id: 'afnan-fakhar-al-jamal', name: 'Fakhar Al Jamal', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 6, temp: 'Warm', notes: ['jasmijn', 'roos', 'amber', 'vanille', 'sandelhout'], season: 'Avond / Herfst', owned: false, tint: '#F59E0B', layerRole: 'bridge' },
  { id: 'afnan-sandal-abiyad', name: 'Sandal Abiyad', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 7, temp: 'Warm', notes: ['sandelhout', 'witte muskus', 'cederhout', 'amber'], season: 'Herfst / Allround', owned: false, tint: '#B78B52', layerRole: 'base_anchor' },
  { id: 'afnan-silver-musk', name: 'Silver Musk', house: 'Afnan', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 4, temp: 'Fris', notes: ['witte muskus', 'citrus', 'ambroxan', 'ceder'], season: 'Lente / Zomer', owned: false, tint: '#94A3B8', layerRole: 'top_lift' },

  // D. Mykonos Extrait Archive (10 Extraits + Niche Inspiration DNA)
  { id: 'mykonos-inception', name: 'Inception', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 4, temp: 'Fris', notes: ['citroen', 'bergamot', 'gember', 'zwarte thee', 'kaneel', 'ambroxan'], season: 'Lente / Zomer / Allround', owned: false, status: 'WISHLIST', priceInfo: 'Mykonos Extrait', skinChemistryScore: 9.5, liquidFill: 0.88, tint: '#38BDF8', layerRole: 'top_lift', inspiredBy: 'Louis Vuitton Imagination' },
  { id: 'mykonos-sorrento', name: 'Sorrento', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 5, temp: 'Fris', notes: ['grapefruit', 'bergamot', 'gember', 'magnolia', 'muskus', 'patchouli'], season: 'Lente / Zomer', owned: false, status: 'WISHLIST', priceInfo: 'Mykonos Extrait', skinChemistryScore: 9.3, liquidFill: 0.86, tint: '#A3E635', layerRole: 'top_lift', inspiredBy: 'Sospiro Vibrato' },
  { id: 'mykonos-slow-living', name: 'Slow Living', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 3, temp: 'Fris', notes: ['citroen', 'oranjebloesem', 'lavendel', 'ambroxan', 'muskus'], season: 'Lente / Zomer / Ochtend', owned: false, status: 'CATALOG', priceInfo: 'Mykonos Extrait', skinChemistryScore: 8.8, liquidFill: 0.85, tint: '#BAE6FD', layerRole: 'top_lift', inspiredBy: 'MFK Petit Matin' },
  { id: 'mykonos-dreamscape', name: 'Dreamscape', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 5, temp: 'Fris', notes: ['mango', 'gember', 'citroen', 'jasmijn', 'oud', 'amber'], season: 'Lente / Zomer', owned: false, status: 'CATALOG', priceInfo: 'Mykonos Extrait', skinChemistryScore: 8.7, liquidFill: 0.86, tint: '#F59E0B', layerRole: 'top_lift', inspiredBy: 'SHL God of Fire' },
  { id: 'mykonos-glitch', name: 'Glitch', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 6, temp: 'Fris', notes: ['ananas', 'grapefruit', 'bergamot', 'berk', 'vetiver', 'ambergris'], season: 'Allround / Kantoor', owned: false, status: 'WISHLIST', priceInfo: 'Mykonos Extrait', skinChemistryScore: 9.2, liquidFill: 0.87, tint: '#0EA5E9', layerRole: 'bridge', inspiredBy: 'Creed Aventus / Roja Elysium' },
  { id: 'mykonos-empire', name: 'Empire / Imperium', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 4, temp: 'Fris', notes: ['limoen', 'kokosnoot', 'mandarijn', 'bergamot', 'witte muskus', 'ambergris'], season: 'Zomer / Warm', owned: false, status: 'CATALOG', priceInfo: 'Mykonos Extrait', skinChemistryScore: 9.1, liquidFill: 0.85, tint: '#22D3EE', layerRole: 'top_lift', inspiredBy: 'Creed Virgin Island Water / LV Afternoon Swim' },
  { id: 'mykonos-on-the-rocks', name: 'On The Rocks', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 8, temp: 'Warm', notes: ['bourbon vanille', 'kaneel', 'kardemom', 'oranjebloesem', 'praline', 'guaiachout'], season: 'Herfst / Winter', owned: false, status: 'CATALOG', priceInfo: 'Mykonos Extrait', skinChemistryScore: 8.6, liquidFill: 0.88, tint: '#D97706', layerRole: 'base_anchor', inspiredBy: 'Parfums de Marly Althaïr' },
  { id: 'mykonos-reflection', name: 'Reflection / Reflection Elixir', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 4, temp: 'Fris', notes: ['grapefruit', 'bergamot', 'gember', 'ambergris', 'witte muskus'], season: 'Lente / Zomer', owned: false, status: 'CATALOG', priceInfo: 'Mykonos Extrait', skinChemistryScore: 9.0, liquidFill: 0.86, tint: '#F472B6', layerRole: 'top_lift', inspiredBy: 'Louis Vuitton Symphony' },
  { id: 'mykonos-bonfire-vanilla', name: 'Bonfire Vanilla', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 9, temp: 'Warm', notes: ['kastanjehout', 'vanille', 'rook', 'kruidnagel', 'guaiachout', 'kasjmierhout'], season: 'Herfst / Diepe Winter', owned: false, status: 'CATALOG', priceInfo: 'Mykonos Extrait', skinChemistryScore: 8.5, liquidFill: 0.89, tint: '#9A3412', layerRole: 'base_anchor', inspiredBy: 'Maison Margiela By the Fireplace' },
  { id: 'mykonos-untamed', name: 'Untamed', house: 'Mykonos', segment: 'Mykonos Extrait', concentration: 'Extrait', concWeight: 4, heaviness: 5, temp: 'Gebalanceerd', notes: ['bergamot', 'marigold', 'citroen', 'viooltjesblad', 'vetiver', 'cederhout'], season: 'Lente / Herfst / Allround', owned: false, status: 'CATALOG', priceInfo: 'Mykonos Extrait', skinChemistryScore: 8.9, liquidFill: 0.86, tint: '#EAB308', layerRole: 'bridge', inspiredBy: "Byredo Bal d'Afrique" },

  // Flagship Midden-Oosterse Layering Studio Bottels & Boutique Releases
  { id: 'lattafa-kingdom', name: 'The Kingdom', house: 'Lattafa', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['honing', 'tabak', 'munt', 'vanille', 'lavendel', 'tonkaboon'], season: 'Herfst / Winter', owned: false, tint: '#D97706', layerRole: 'base_anchor' },
  { id: 'lattafa-khamrah-qahwa', name: 'Khamrah Qahwa', house: 'Lattafa', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 9, temp: 'Warm', notes: ['koffie', 'kaneel', 'dadels', 'tonkaboon', 'benzoë', 'praline'], season: 'Diepe Winter / Avond', owned: false, liquidFill: 0.86, tint: '#92400E', layerRole: 'base_anchor' },
  { id: 'lattafa-asad', name: 'Asad', house: 'Lattafa', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Donker', notes: ['zwarte peper', 'tabak', 'kaneel', 'vanille', 'amber', 'koffie'], season: 'Herfst / Winter', owned: false, tint: '#B45309', layerRole: 'base_anchor' },
  { id: 'lattafa-asad-bourbon', name: 'Asad Bourbon', house: 'Lattafa', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 8, temp: 'Warm', notes: ['amber', 'bourbon vanille', 'warm hout', 'kaneel', 'cacao'], season: 'Herfst / Winter / Avond', owned: false, liquidFill: 0.82, tint: '#9A3412', layerRole: 'base_anchor' },
  { id: 'fa-liquid-brun', name: 'Liquid Brun', house: 'French Avenue', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 9, temp: 'Warm', notes: ['bourbon vanille', 'kaneel', 'kardemom', 'praline', 'guaiachout'], season: 'Herfst / Diepe Winter', owned: false, liquidFill: 0.88, tint: '#B45309', layerRole: 'base_anchor', inspiredBy: 'Parfums de Marly Althaïr' },
  { id: 'fa-royal-blend-sequoia', name: 'Royal Blend Séquoia', house: 'French Avenue', segment: 'Arabisch / Dupe', concentration: 'Extrait', concWeight: 4, heaviness: 9, temp: 'Donker', notes: ['cognac', 'framboos', 'praline', 'eikenmos', 'sandelhout'], season: 'Diepe Winter / Avond', owned: false, liquidFill: 0.85, tint: '#7C2D12', layerRole: 'base_anchor', inspiredBy: "Kilian Angels' Share Paradis" },
  { id: 'alhambra-jean-lowe-azure', name: 'Jean Lowe Azure', house: 'Maison Alhambra', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 4, temp: 'Fris', notes: ['mandarijn', 'bergamot', 'gember', 'ambergris'], season: 'Lente / Zomer / Kantoor', owned: false, liquidFill: 0.78, tint: '#0EA5E9', layerRole: 'top_lift', inspiredBy: 'Louis Vuitton Afternoon Swim' },
  { id: 'fa-vulcan-feu', name: 'Vulcan Feu', house: 'French Avenue', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 5, temp: 'Fris', notes: ['mango', 'gember', 'citrus', 'amberhout', 'cederhout'], season: 'Lente / Zomer / Allround', owned: false, liquidFill: 0.8, tint: '#F59E0B', layerRole: 'top_lift', inspiredBy: 'SHL God of Fire' },
  { id: 'arabiyat-marwa', name: 'Marwa', house: 'Arabiyat Prestige', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 4, temp: 'Fris', notes: ['zwarte thee', 'gember', 'bergamot', 'ambroxan'], season: 'Allround / Overdag / Werk', owned: false, liquidFill: 0.82, tint: '#38BDF8', layerRole: 'top_lift', inspiredBy: 'Louis Vuitton Imagination' },
  { id: 'lattafa-his-confession', name: 'HIS CONFESSION', house: 'Lattafa', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['iris', 'kaneel', 'vanille', 'wierook', 'hout'], season: 'Herfst / Winter', owned: false, tint: '#B78B52', layerRole: 'base_anchor' },
  { id: 'rasasi-la-yuqawam', name: 'La Yuqawam Homme', house: 'Rasasi', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 9, temp: 'Donker', notes: ['leer', 'framboos', 'saffraan', 'tijm', 'wierook', 'amber'], season: 'Winter / Avond', owned: false, tint: '#78350F', layerRole: 'base_anchor' },
  { id: 'armaf-cdn-urban-elixir', name: 'Club de Nuit Urban Man Elixir (Hybride)', house: 'Armaf', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 6, temp: 'Fris', notes: ['bergamot', 'peper', 'ananas', 'ambroxan', 'cederhout'], season: 'Allround', owned: false, tint: '#0284C7', layerRole: 'bridge' },
  { id: 'theom-midnight-cherry', name: 'Midnight Cherry', house: 'House of Thêom', segment: 'Arabisch / Dupe', concentration: 'EDP', concWeight: 2, heaviness: 7, temp: 'Warm', notes: ['kers', 'amandel', 'vanille', 'kaneel', 'amber'], season: 'Herfst / Winter / Avond', owned: false, liquidFill: 0.77, tint: '#E11D48', layerRole: 'base_anchor' },
];

// Directe 1-op-1 mapping tussen Excel Master Matrix rijen en SCENTLAB DB-profielen (zonder duplicaten, zonder verzinsels)
const EXCEL_TO_SCENTLAB_ID_MAP: Record<string, string> = {
  'matrix-base-1-dior-sauvage-edt': 'dior-sauvage-edt',
  'matrix-base-2-dior-sauvage-edp': 'dior-sauvage-edp',
  'matrix-base-3-dior-sauvage-elixir': 'dior-sauvage-elixir',
  'matrix-base-4-dior-dior-homme-intense': 'dior-homme-intense',
  'matrix-base-5-jean-paul-gaultier-le-male-edt': 'jpg-lemale-edt',
  'matrix-base-6-jean-paul-gaultier-le-male-le-parfum': 'jpg-lemale-leparfum',
  'matrix-base-7-jean-paul-gaultier-le-male-elixir': 'jpg-lemale-elixir',
  'matrix-base-8-jean-paul-gaultier-ultra-male': 'jpg-ultramale',
  'matrix-base-9-emporio-armani-stronger-with-you-edt': 'armani-swy-edt',
  'matrix-base-10-emporio-armani-stronger-with-you-intensely': 'armani-swy-intensely',
  'matrix-base-11-emporio-armani-stronger-with-you-oud': 'armani-swy-oud',
  'matrix-base-13-carolina-herrera-bad-boy-cobalt-elixir': 'ch-badboy-cobalt',
  'matrix-base-14-chanel-bleu-de-chanel-edt': 'chanel-bdc-edt',
  'matrix-base-18-yves-saint-laurent-la-nuit-de-l-homme-edt': 'ysl-lanuit',
  'matrix-base-23-tom-ford-ombr-leather-edp-parfum': 'tf-ombre-leather',
  'matrix-base-24-tom-ford-tobacco-vanille': 'tf-tobacco-vanille',
  'matrix-base-25-tom-ford-oud-wood': 'tf-oud-wood',
  'matrix-base-26-tom-ford-lost-cherry-cherry-smoke': 'tf-lost-cherry',
  'matrix-base-27-creed-aventus-edp-absolu': 'creed-aventus',
  'matrix-base-28-parfums-de-marly-layton': 'pdm-layton',
  'matrix-base-31-mancera-cedrat-boise-edp-intense': 'mancera-cedrat-boise',
  'matrix-base-32-mancera-red-tobacco': 'mancera-red-tobacco',
  'matrix-base-38-afnan-supremacy-collector-s-edition': 'afnan-supremacy-ce',
  'matrix-base-39-afnan-supremacy-not-only-intense': 'afnan-supremacy-noi',
  'matrix-base-42-lattafa-the-kingdom': 'lattafa-kingdom',
};

// Exacte 1-op-1 partner-ID mapping zodat gekoppelde Excel-partners direct verwijzen naar het unieke parfumrecord indien beschikbaar
const PARTNER_TO_CANONICAL_MAP: Record<string, string> = {
  'matrix-partner-la-rive-extreme-story-edp': 'larive-extreme',
  'matrix-partner-armaf-cdn-urban-man-elixir-edp': 'armaf-cdn-urban-elixir',
  'matrix-partner-house-of-th-om-midnight-cherry-edp': 'theom-midnight-cherry',
  'matrix-partner-lattafa-asad-edp': 'lattafa-asad',
  'matrix-partner-parfums-de-marly-layton-edp': 'matrix-base-28-parfums-de-marly-layton',
  'matrix-partner-initio-oud-for-greatness-edp': 'initio-ofg',
  'matrix-partner-mancera-cedrat-boise-edp': 'matrix-base-31-mancera-cedrat-boise-edp-intense',
  'matrix-partner-afnan-supremacy-collector-s-edition-edp': 'matrix-base-38-afnan-supremacy-collector-s-edition',
  'matrix-partner-lattafa-khamrah-qahwa-edp': 'lattafa-khamrah-qahwa',
  'matrix-partner-lattafa-his-confession-edp': 'lattafa-his-confession',
  'matrix-partner-tom-ford-ombr-leather-parfum': 'matrix-base-23-tom-ford-ombr-leather-edp-parfum',
  'matrix-partner-parfums-de-marly-herod-edp': 'pdm-herod',
  'matrix-partner-afnan-9pm-rebel-edp': 'afnan-9pm-rebel',
  'matrix-partner-lattafa-the-kingdom-edp': 'matrix-base-42-lattafa-the-kingdom',
  'matrix-partner-tom-ford-ombr-leather-edp': 'matrix-base-23-tom-ford-ombr-leather-edp-parfum',
  'matrix-partner-emporio-armani-stronger-with-you-intensely-edp': 'matrix-base-10-emporio-armani-stronger-with-you-intensely',
  'matrix-partner-initio-side-effect-edp': 'initio-side-effect',
  'matrix-partner-nishane-hacivat-extrait': 'nishane-hacivat',
  'matrix-partner-la-rive-heroic-man-edp': 'larive-heroic',
  'matrix-partner-parfums-de-marly-altha-r-edp': 'pdm-althair',
  'matrix-partner-afnan-supremacy-not-only-intense-extrait': 'matrix-base-39-afnan-supremacy-not-only-intense',
  'matrix-partner-chanel-bleu-de-chanel-edt': 'matrix-base-14-chanel-bleu-de-chanel-edt',
  'matrix-partner-afnan-9-pm-elixir': 'afnan-9pm-elixir',
  'matrix-partner-tom-ford-oud-wood-edp': 'matrix-base-25-tom-ford-oud-wood',
  'matrix-partner-afnan-turathi-electric-edp': 'afnan-turathi-electric',
  'matrix-partner-dior-sauvage-edp': 'matrix-base-2-dior-sauvage-edp',
  'matrix-partner-coach-green-edt': 'coach-green',
  'matrix-partner-nishane-ani-extrait': 'nishane-ani',
  'matrix-partner-louis-vuitton-imagination-edp': 'lv-imagination',
  'matrix-partner-dior-homme-intense-edp': 'matrix-base-4-dior-dior-homme-intense',
  'matrix-partner-chanel-bleu-de-chanel-parfum': 'chanel-bdc-parfum',
  'matrix-partner-dior-sauvage-elixir': 'matrix-base-3-dior-sauvage-elixir',
  'matrix-partner-dior-sauvage-edt': 'matrix-base-1-dior-sauvage-edt',
  'matrix-partner-emporio-armani-stronger-with-you-edp': 'matrix-base-10-emporio-armani-stronger-with-you-intensely',
};

function estimateLiquidFill(concWeight: number): number {
  return Math.min(0.9, Math.max(0.62, 0.64 + concWeight * 0.05));
}

export interface UnifiedDatabaseBuild {
  catalog: Fragrance[];
  partnerLookup: Record<string, Fragrance>;
  validationIssues: string[];
}

export function buildUnifiedDatabase(): UnifiedDatabaseBuild {
  const scentlabById = new Map<string, RawScentlabBottle>();
  SCENTLAB_DB_BOTTLES.forEach((b) => scentlabById.set(b.id, b));

  const consumedScentlabIds = new Set<string>();
  const catalog: Fragrance[] = [];

  // 1. Verwerk alle 46 Excel Master Matrix basis-rijen en koppel bestaande SCENTLAB-noten waar 1-op-1 match bestaat
  for (const row of EXCEL_MATRIX_BASES) {
    const matchedId = EXCEL_TO_SCENTLAB_ID_MAP[row.id];
    const matched = matchedId ? scentlabById.get(matchedId) : undefined;

    const remappedPairings = row.matrixPairings.map((p) => ({
      ...p,
      partnerId: PARTNER_TO_CANONICAL_MAP[p.partnerId] || p.partnerId,
    }));

    if (matched) {
      consumedScentlabIds.add(matched.id);
      catalog.push({
        id: row.id,
        house: row.house,
        name: row.name,
        segment: row.segment,
        concentration: row.concentration,
        concWeight: row.concWeight,
        heaviness: matched.heaviness,
        temp: matched.temp,
        liquidFill: matched.liquidFill ?? estimateLiquidFill(row.concWeight),
        tint: matched.tint ?? row.tint,
        notes: [...matched.notes],
        season: matched.season,
        owned: matched.owned,
        status: matched.status ?? (matched.owned ? 'OWNED' : 'CATALOG'),
        ...(matched.priceInfo ? { priceInfo: matched.priceInfo } : {}),
        ...(matched.skinChemistryScore !== undefined
          ? { skinChemistryScore: matched.skinChemistryScore }
          : {}),
        provenance: 'merged',
        sourceDataMissing: false,
        layerRole: matched.layerRole,
        inspiredBy: matched.inspiredBy,
        matrixPairings: remappedPairings,
        matrixSeason: row.matrixSeason,
      });
    } else {
      catalog.push({
        id: row.id,
        house: row.house,
        name: row.name,
        segment: row.segment,
        concentration: row.concentration,
        concWeight: row.concWeight,
        heaviness: null,
        temp: 'Niet opgegeven',
        liquidFill: estimateLiquidFill(row.concWeight),
        tint: row.tint,
        notes: [],
        season: null,
        owned: false,
        status: 'CATALOG',
        provenance: 'excel_matrix',
        sourceDataMissing: true,
        matrixPairings: remappedPairings,
        matrixSeason: row.matrixSeason,
      });
    }
  }

  // 2. Voeg resterende unieke SCENTLAB-database parfums toe zonder duplicaten
  for (const b of SCENTLAB_DB_BOTTLES) {
    if (consumedScentlabIds.has(b.id)) continue;
    catalog.push({
      id: b.id,
      house: b.house,
      name: b.name,
      segment: b.segment,
      concentration: b.concentration,
      concWeight: b.concWeight,
      heaviness: b.heaviness,
      temp: b.temp,
      liquidFill: b.liquidFill ?? estimateLiquidFill(b.concWeight),
      tint: b.tint ?? '#D97706',
      notes: [...b.notes],
      season: b.season,
      owned: b.owned,
      status: b.status ?? (b.owned ? 'OWNED' : 'CATALOG'),
      ...(b.priceInfo ? { priceInfo: b.priceInfo } : {}),
      ...(b.skinChemistryScore !== undefined
        ? { skinChemistryScore: b.skinChemistryScore }
        : {}),
      provenance: 'scentlab_db',
      sourceDataMissing: false,
      layerRole: b.layerRole,
      inspiredBy: b.inspiredBy,
    });
  }

  // 3. Bouw partnerLookup met alle catalogusflessen + resterende Excel partner-referenties
  const partnerLookup: Record<string, Fragrance> = {};
  for (const item of catalog) {
    partnerLookup[item.id] = item;
  }

  for (const p of EXCEL_MATRIX_PARTNERS) {
    const canonicalId = PARTNER_TO_CANONICAL_MAP[p.id];
    if (canonicalId && partnerLookup[canonicalId]) {
      partnerLookup[p.id] = partnerLookup[canonicalId];
      continue;
    }
    partnerLookup[p.id] = {
      id: p.id,
      house: p.house,
      name: p.name,
      segment: p.segment,
      concentration: p.concentration,
      concWeight: p.concWeight,
      heaviness: null,
      temp: 'Niet opgegeven',
      liquidFill: estimateLiquidFill(p.concWeight),
      tint: '#94A3B8',
      notes: [],
      season: null,
      owned: false,
      provenance: 'excel_matrix',
      sourceDataMissing: true,
      sourceLabel: p.sourceLabel,
      isPartnerOnly: true,
    };
  }

  // 4. Valideer alle partnerverwijzingen & deduplicatie
  const validationIssues: string[] = [];
  const seenKeys = new Set<string>();
  for (const item of catalog) {
    const dedupeKey = `${item.house.toLowerCase()}::${item.name.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) {
      validationIssues.push(`Dubbele vermelding gedetecteerd: ${item.house} - ${item.name}`);
    }
    seenKeys.add(dedupeKey);

    if (item.matrixPairings) {
      for (const pairing of item.matrixPairings) {
        if (!partnerLookup[pairing.partnerId]) {
          validationIssues.push(`Ongeldige layering-verwijzing (${item.id} -> ${pairing.partnerId})`);
        }
      }
    }
  }

  return { catalog, partnerLookup, validationIssues };
}
