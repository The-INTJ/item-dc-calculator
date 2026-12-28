// Keys are also the stable wire names. Units never depend on display preferences.
export const nutrients = {
  calories: ['Calories', 'kcal', 'Energy'],
  protein: ['Protein', 'g', 'Macros'],
  carbs: ['Carbohydrates', 'g', 'Macros'],
  fat: ['Fat', 'g', 'Macros'],
  fiber: ['Fiber', 'g', 'Macros'],
  sugar: ['Total sugars', 'g', 'Macros'],
  addedSugar: ['Added sugars', 'g', 'Macros'],
  saturatedFat: ['Saturated fat', 'g', 'Fats'],
  monounsaturatedFat: ['Monounsaturated fat', 'g', 'Fats'],
  polyunsaturatedFat: ['Polyunsaturated fat', 'g', 'Fats'],
  transFat: ['Trans fat', 'g', 'Fats'],
  omega3: ['Omega-3', 'g', 'Fats'],
  omega6: ['Omega-6', 'g', 'Fats'],
  cholesterol: ['Cholesterol', 'mg', 'Fats'],
  vitaminA: ['Vitamin A', 'µg', 'Vitamins'],
  vitaminB1: ['Thiamin · B1', 'mg', 'Vitamins'],
  vitaminB2: ['Riboflavin · B2', 'mg', 'Vitamins'],
  vitaminB3: ['Niacin · B3', 'mg', 'Vitamins'],
  vitaminB5: ['Pantothenic acid · B5', 'mg', 'Vitamins'],
  vitaminB6: ['Vitamin B6', 'mg', 'Vitamins'],
  vitaminB7: ['Biotin · B7', 'µg', 'Vitamins'],
  vitaminB9: ['Folate · B9', 'µg', 'Vitamins'],
  vitaminB12: ['Vitamin B12', 'µg', 'Vitamins'],
  vitaminC: ['Vitamin C', 'mg', 'Vitamins'],
  vitaminD: ['Vitamin D', 'µg', 'Vitamins'],
  vitaminE: ['Vitamin E', 'mg', 'Vitamins'],
  vitaminK: ['Vitamin K', 'µg', 'Vitamins'],
  sodium: ['Sodium', 'mg', 'Minerals'],
  potassium: ['Potassium', 'mg', 'Minerals'],
  calcium: ['Calcium', 'mg', 'Minerals'],
  magnesium: ['Magnesium', 'mg', 'Minerals'],
  iron: ['Iron', 'mg', 'Minerals'],
  phosphorus: ['Phosphorus', 'mg', 'Minerals'],
  zinc: ['Zinc', 'mg', 'Minerals'],
  copper: ['Copper', 'mg', 'Minerals'],
  manganese: ['Manganese', 'mg', 'Minerals'],
  selenium: ['Selenium', 'µg', 'Minerals'],
  iodine: ['Iodine', 'µg', 'Minerals'],
  chromium: ['Chromium', 'µg', 'Minerals'],
  molybdenum: ['Molybdenum', 'µg', 'Minerals'],
  chloride: ['Chloride', 'mg', 'Minerals'],
  water: ['Water', 'mL', 'Other'],
  caffeine: ['Caffeine', 'mg', 'Other'],
  alcohol: ['Alcohol', 'g', 'Other'],
  choline: ['Choline', 'mg', 'Other'],
} as const;

// FDA Daily Values for labeling, distinct from the owner's personal goals.
export const references: Partial<Record<keyof typeof nutrients, number>> = {
  addedSugar: 50, vitaminB7: 30, calcium: 1300, chloride: 2300, choline: 550, cholesterol: 300,
  chromium: 35, copper: 0.9, fiber: 28, fat: 78, vitaminB9: 400, iodine: 150, iron: 18,
  magnesium: 420, manganese: 2.3, molybdenum: 45, vitaminB3: 16, vitaminB5: 5,
  phosphorus: 1250, potassium: 4700, vitaminB2: 1.3, saturatedFat: 20, selenium: 55,
  sodium: 2300, vitaminB1: 1.2, carbs: 275, vitaminA: 900, vitaminB6: 1.7, vitaminB12: 2.4,
  vitaminC: 90, vitaminD: 20, vitaminE: 15, vitaminK: 120, zinc: 11,
};
export const referenceUrl = 'https://www.fda.gov/food/nutrition-facts-label/daily-value-nutrition-and-supplement-facts-labels';

export type Key = keyof typeof nutrients;
export const keys = Object.keys(nutrients) as Key[];
export const groups = [...new Set(keys.map(k => nutrients[k][2]))];
export const sources = ['reported', 'label', 'database', 'calculated', 'estimated'] as const;
export const core = ['calories', 'protein', 'carbs', 'fat'] as const;
