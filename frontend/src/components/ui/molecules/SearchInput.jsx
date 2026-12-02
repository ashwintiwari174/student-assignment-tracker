import { Search } from 'lucide-react';
import { Input } from '../atoms/Input';

export function SearchInput({ value, onChange, placeholder = 'Search…', className, label = 'Search' }) {
  return (
    <Input
      type="search"
      aria-label={label}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      leftIcon={<Search className="h-4 w-4" />}
      className={className}
    />
  );
}
