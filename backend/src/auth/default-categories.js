const income = [
  ['Salary', 'wallet'], ['Freelancing', 'briefcase'], ['Business', 'briefcase'],
  ['Investment Income', 'wallet'], ['Other Income', 'other'],
];
const expenses = [
  ['Food', 'food'], ['Transportation', 'transport'], ['Shopping', 'shopping'],
  ['Education', 'education'], ['Healthcare', 'health'], ['Entertainment', 'other'],
  ['Bills and Utilities', 'wallet'], ['Rent', 'home'], ['Groceries', 'shopping'],
  ['Other Expenses', 'other'],
];

export const defaultCategories = [
  ...income.map(([name, icon]) => ({ name, icon, type: 'INCOME' })),
  ...expenses.map(([name, icon]) => ({ name, icon, type: 'EXPENSE' })),
];
