import {
  Briefcase,
  Car,
  Clapperboard,
  Coins,
  GraduationCap,
  HeartPulse,
  Laptop,
  Package,
  Plane,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react';
import { getCategoryMeta } from '../utils/categories';

interface CategoryIconProps {
  category: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CategoryIcon({ category, size = 'md' }: CategoryIconProps) {
  const meta = getCategoryMeta(category);

  const containerSize =
    size === 'sm'
      ? 'w-8 h-8'
      : size === 'lg'
      ? 'w-11 h-11'
      : 'w-10 h-10';
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 20 : 18;

  const renderIcon = () => {
    switch (category) {
      case 'Food & Dining':
        return <Utensils size={iconSize} strokeWidth={2} />;
      case 'Transportation':
        return <Car size={iconSize} strokeWidth={2} />;
      case 'Shopping':
        return <ShoppingBag size={iconSize} strokeWidth={2} />;
      case 'Entertainment':
        return <Clapperboard size={iconSize} strokeWidth={2} />;
      case 'Bills & Utilities':
        return <Receipt size={iconSize} strokeWidth={2} />;
      case 'Healthcare':
        return <HeartPulse size={iconSize} strokeWidth={2} />;
      case 'Education':
        return <GraduationCap size={iconSize} strokeWidth={2} />;
      case 'Travel':
        return <Plane size={iconSize} strokeWidth={2} />;
      case 'Salary':
        return <Wallet size={iconSize} strokeWidth={2} />;
      case 'Freelance':
        return <Laptop size={iconSize} strokeWidth={2} />;
      case 'Business':
        return <Briefcase size={iconSize} strokeWidth={2} />;
      case 'Investment':
        return <TrendingUp size={iconSize} strokeWidth={2} />;
      case 'Other Income':
        return <Coins size={iconSize} strokeWidth={2} />;
      default:
        return <Package size={iconSize} strokeWidth={2} />;
    }
  };

  return (
    <div
      className={`${containerSize} rounded-full flex items-center justify-center shrink-0 ${meta.bgClass} ${meta.textClass}`}
      aria-hidden="true"
    >
      {renderIcon()}
    </div>
  );
}
