import {
  Archive, ArrowDownLeft, ArrowUpRight, Banknote, BriefcaseBusiness, Building2, Bus,
  CircleHelp, Clapperboard, GraduationCap, HeartPulse, House, LayoutGrid, List, Pencil,
  Plus, ReceiptText, Search, ShoppingBag, ShoppingBasket, TrendingUp, Utensils, Wallet, X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Category } from './useCategories';

export const iconChoices = [
  { value: '', label: 'Automatic', icon: LayoutGrid, keywords: 'none default' },
  { value: 'wallet', label: 'Wallet', icon: Wallet, keywords: 'money salary income bills' },
  { value: 'briefcase', label: 'Briefcase', icon: BriefcaseBusiness, keywords: 'work business freelance' },
  { value: 'food', label: 'Food', icon: Utensils, keywords: 'meal dining restaurant' },
  { value: 'transport', label: 'Transport', icon: Bus, keywords: 'bus car travel' },
  { value: 'shopping', label: 'Shopping', icon: ShoppingBag, keywords: 'retail groceries' },
  { value: 'education', label: 'Education', icon: GraduationCap, keywords: 'school study training' },
  { value: 'health', label: 'Health', icon: HeartPulse, keywords: 'medical healthcare' },
  { value: 'home', label: 'Home', icon: House, keywords: 'house rent' },
  { value: 'other', label: 'Other', icon: CircleHelp, keywords: 'miscellaneous entertainment' },
] as const;

const catalogueIcons = new Map<string, { value: string; icon: LucideIcon }>([
  ['INCOME:salary', { value: 'wallet', icon: Banknote }],
  ['INCOME:freelancing', { value: 'briefcase', icon: BriefcaseBusiness }],
  ['INCOME:business', { value: 'briefcase', icon: Building2 }],
  ['INCOME:investment income', { value: 'wallet', icon: TrendingUp }],
  ['INCOME:other income', { value: 'other', icon: CircleHelp }],
  ['EXPENSE:food', { value: 'food', icon: Utensils }],
  ['EXPENSE:transportation', { value: 'transport', icon: Bus }],
  ['EXPENSE:shopping', { value: 'shopping', icon: ShoppingBag }],
  ['EXPENSE:education', { value: 'education', icon: GraduationCap }],
  ['EXPENSE:healthcare', { value: 'health', icon: HeartPulse }],
  ['EXPENSE:entertainment', { value: 'other', icon: Clapperboard }],
  ['EXPENSE:bills and utilities', { value: 'wallet', icon: ReceiptText }],
  ['EXPENSE:rent', { value: 'home', icon: House }],
  ['EXPENSE:groceries', { value: 'shopping', icon: ShoppingBasket }],
  ['EXPENSE:other expenses', { value: 'other', icon: CircleHelp }],
]);

export function categoryIcon({ name, type, icon }: Pick<Category, 'name' | 'type' | 'icon'>) {
  const catalogue = catalogueIcons.get(`${type}:${name.toLowerCase()}`);
  if (catalogue && (!icon || icon === catalogue.value)) return catalogue.icon;
  return iconChoices.find((choice) => choice.value && choice.value === icon)?.icon
    ?? (type === 'INCOME' ? ArrowDownLeft : ArrowUpRight);
}

export { Archive, ArrowDownLeft, ArrowUpRight, LayoutGrid, List, Pencil, Plus, Search, X };
