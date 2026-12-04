export interface CsvImportProductRow {
  rowIndex: number;
  name: string;
  sku: string;
  category: string;
  subCategory: string;
  ageGroup: 'NEWBORN_PLUS' | 'AGES_1_3' | 'AGES_3_PLUS' | 'AGES_6_PLUS' | 'ALL_AGES';
  condition: 'NEW' | 'PRELOVED';
  price: number;
  originalPrice: number | null;
  stock: number;
  weight: number;
  authorOrBrand: string;
  description: string;
}

const VALID_AGE_GROUPS = new Set([
  'NEWBORN_PLUS',
  'AGES_1_3',
  'AGES_3_PLUS',
  'AGES_6_PLUS',
  'ALL_AGES',
]);

export const CSV_CATEGORIES = [
  'Books',
  'Toys',
  'Hampers',
  'Preloved',
  'Board Books',
  'Picture Books',
  'Sound & Sensory',
  'Wooden Toys',
  'Gift Hampers',
  'Early Readers',
];

export function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function getCsvRowError(row: CsvImportProductRow): string | null {
  if (!row.name.trim() || row.name.trim().length < 2) return 'Name min. 2 chars';
  if (!Number.isFinite(row.price) || row.price <= 0) return 'Price must be > 0';
  if (!Number.isFinite(row.stock) || row.stock < 0) return 'Stock invalid';
  if (!Number.isFinite(row.weight) || row.weight <= 0) return 'Weight must be > 0';
  return null;
}

export function parseCsvProducts(text: string): CsvImportProductRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (key: string) => headers.indexOf(key.toLowerCase());

  return lines.slice(1).map((line, i) => {
    const cols = splitCsvLine(line);
    const get = (key: string) => {
      const pos = idx(key);
      return pos >= 0 ? (cols[pos] || '').trim() : '';
    };

    const rawPrice = Number(get('price'));
    const rawOrig = Number(get('originalPrice'));
    const rawStock = get('stock') ? Number(get('stock')) : 10;
    const rawWeight = get('weight') ? Number(get('weight')) : 300;
    const rawAge = get('ageGroup') || 'ALL_AGES';
    const rawCat = get('category') || 'Books';

    return {
      rowIndex: i + 2,
      name: get('name'),
      sku: get('sku'),
      category: CSV_CATEGORIES.includes(rawCat) ? rawCat : 'Books',
      subCategory: get('subCategory'),
      ageGroup: (VALID_AGE_GROUPS.has(rawAge)
        ? rawAge
        : 'ALL_AGES') as CsvImportProductRow['ageGroup'],
      condition: get('condition').toUpperCase() === 'PRELOVED' ? 'PRELOVED' : 'NEW',
      price: Number.isFinite(rawPrice) ? rawPrice : 0,
      originalPrice: Number.isFinite(rawOrig) && rawOrig > 0 ? rawOrig : null,
      stock: Number.isFinite(rawStock) ? Math.floor(rawStock) : 0,
      weight: Number.isFinite(rawWeight) ? Math.floor(rawWeight) : 300,
      authorOrBrand: get('authorOrBrand'),
      description: get('description'),
    };
  });
}

export function downloadCsvTemplate() {
  const csv =
    'name,sku,category,subCategory,ageGroup,condition,price,originalPrice,stock,weight,authorOrBrand,description\n' +
    'Little Bear Board Book,BS-DEMO-01,Books,Board Books,AGES_1_3,NEW,165000,195000,12,350,Eric Carle,Curated children board book from BabyShalls Malang\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'babyshalls-products-template.csv';
  a.click();
  URL.revokeObjectURL(url);
}

