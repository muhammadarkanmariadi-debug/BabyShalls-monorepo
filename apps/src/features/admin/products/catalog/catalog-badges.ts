import { MAIN_CATEGORIES } from '@/lib/domain/catalog-taxonomy';

export { MAIN_CATEGORIES };

export function getCategoryBadge(category: string): string {
  const c = category.toLowerCase();
  if (c.includes('book') || c.includes('board') || c.includes('picture') || c.includes('reader')) {
    return 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]';
  }
  if (c.includes('toy') || c.includes('sensory') || c.includes('sound')) {
    return 'bg-[#DDF6F9] text-[#1F6B76] border border-[#8DDBE6]';
  }
  if (c.includes('hamper')) {
    return 'bg-[#F3E6F2] text-[#7E4A84] border border-[#BA7EB8]';
  }
  if (c.includes('preloved')) {
    return 'bg-[#FDE3E8] text-[#B83246] border border-[#FBA6B2]';
  }
  return 'bg-[#E4ECFB] text-[#3F5FA0] border border-[#92B2F3]';
}

export function getStockBadge(stock: number): string {
  if (stock > 5) {
    return 'bg-[#DDF1E5] text-[#2A6E37] border border-[#82BC85]';
  }
  if (stock > 0) {
    return 'bg-[#FFF1C7] text-[#8A5A00] border border-[#F7C94B]';
  }
  return 'bg-[#FDF0ED] text-[#C0392B] border border-[#F5C2B8]';
}

