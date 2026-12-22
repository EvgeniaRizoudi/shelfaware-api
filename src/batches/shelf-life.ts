type Group = { category: string; subcategory: string };

const BY_SUBCATEGORY: Record<string, number> = {
  'Fresh vegetables/Roots & bulbs': 21,
  'Fresh vegetables/Leafy & salad': 5,
  'Dairy/Fresh milk & cream': 7,
  'Dairy/Yoghurt & butter': 28,
};

const BY_CATEGORY: [days: number, categories: string[]][] = [
  [2, ['Fresh fish', 'Fresh seafood', 'Fresh Poultry', 'Fresh bakery']],
  [4, ['Fresh Beef', 'Fresh Pork', 'Fresh Lamb & goat']],
  [5, ['Fresh herbs', 'Fresh mushrooms']],
  [
    7,
    [
      'Fresh vegetables',
      'Fresh fruit',
      'Chilled dips & prepared foods',
      'Breakfast portions',
      'Plant-based alternatives',
    ],
  ],
  [14, ['Charcuterie', 'Chilled fish products']],
  [28, ['Eggs']],
  [60, ['Cheese']],
  [180, ['Ice cream & sorbet', 'Bar gases & ice', 'Chilled desserts']],
  [
    730,
    [
      'Alcohol-free spirits',
      'Aperitifs & vermouth',
      'Beer & cider',
      'Cocktail bitters',
      'Liqueurs',
      'Cleaning chemicals',
      'Dishwashing chemicals',
    ],
  ],
];

// chilled names that are really long life dry or drink products
const LONG_LIFE = [
  'Breakfast portions/Portions',
  'Plant-based alternatives/Milk alternatives',
];

export function shelfLifeDays({ category, subcategory }: Group) {
  const key = `${category}/${subcategory}`;
  if (BY_SUBCATEGORY[key]) return BY_SUBCATEGORY[key];
  if (LONG_LIFE.includes(key)) return 365;
  const match = BY_CATEGORY.find(([, names]) => names.includes(category));
  if (match) return match[0];
  if (category.startsWith('Frozen')) return 180;
  if (category.startsWith('Spirits') || category.startsWith('Wine')) return 730;
  return 365;
}
