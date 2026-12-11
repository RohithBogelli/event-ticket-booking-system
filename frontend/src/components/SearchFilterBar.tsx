import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { EventSearchParams } from '../types';

interface SearchFilterBarProps {
  filters: EventSearchParams;
  onChange: (next: EventSearchParams) => void;
  onSearch: () => void;
  onReset: () => void;
  loading: boolean;
}

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];

export function SearchFilterBar({
  filters,
  onChange,
  onSearch,
  onReset,
  loading,
}: SearchFilterBarProps) {
  const updateField = (key: keyof EventSearchParams, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
          <span>Search & Filter Events</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-indigo-600"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset filters</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Event Name</label>
          <input
            type="text"
            placeholder="e.g. Synthwave, Summit..."
            value={filters.name ?? ''}
            onChange={(e) => updateField('name', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Venue</label>
          <input
            type="text"
            placeholder="e.g. Bengaluru, Arena..."
            value={filters.venue ?? ''}
            onChange={(e) => updateField('venue', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
          <select
            value={filters.category ?? ''}
            onChange={(e) => updateField('category', e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat || 'all'} value={cat}>
                {cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : 'All Categories'}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Min Price ($)</label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value={filters.minPrice ?? ''}
              onChange={(e) => updateField('minPrice', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Max Price ($)</label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="500"
              value={filters.maxPrice ?? ''}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">From Date</label>
          <input
            type="date"
            value={filters.startDate ?? ''}
            onChange={(e) => updateField('startDate', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">To Date</label>
          <input
            type="date"
            value={filters.endDate ?? ''}
            onChange={(e) => updateField('endDate', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? 'Searching...' : 'Apply Search & Filters'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
