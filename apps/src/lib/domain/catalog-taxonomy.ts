export { MAIN_CATEGORIES, resolveProductTaxonomy, type MainCategory } from '../catalog-categories';

export type PrismaAgeGroup = 'NEWBORN_PLUS' | 'AGES_1_3' | 'AGES_3_PLUS' | 'AGES_6_PLUS' | 'ALL_AGES';
export type ProductCondition = 'NEW' | 'PRELOVED';

export const SUBCATEGORY_SUGGESTIONS: Record<string, string[]> = {
  Books: ['Board Books', 'Picture Books', 'Sound & Sensory', 'Early Readers', 'Lift-the-Flap'],
  Toys: ['Wooden Toys', 'Montessori', 'Stacking & Sorting', 'Puzzles', 'Pretend Play'],
  Hampers: ['Newborn Gift', 'Birthday Hamper', 'Book & Toy Bundle', 'Seasonal Box'],
  Preloved: ['Board Books', 'Picture Books', 'Early Readers', 'Hardcover Collection'],
};

export const AGE_GROUP_OPTIONS: Array<{ label: string; value: PrismaAgeGroup }> = [
  { label: 'Newborn+ (0-12 mos)', value: 'NEWBORN_PLUS' },
  { label: 'Ages 1-3', value: 'AGES_1_3' },
  { label: 'Ages 3+', value: 'AGES_3_PLUS' },
  { label: 'Ages 6+', value: 'AGES_6_PLUS' },
  { label: 'All Ages', value: 'ALL_AGES' },
];

export const PRELOVED_GRADES = ['Like New', 'Very Good', 'Good'] as const;

