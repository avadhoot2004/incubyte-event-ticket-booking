import { useState } from 'react';

const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

const INITIAL_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export default function EventSearchBar({ onSearch, onReset, isLoading = false }) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  function handleChange(event) {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const payload = {};
    if (filters.name.trim()) payload.name = filters.name.trim();
    if (filters.venue.trim()) payload.venue = filters.venue.trim();
    if (filters.category) payload.category = filters.category;
    if (filters.startDate) payload.startDate = filters.startDate;
    if (filters.endDate) payload.endDate = filters.endDate;
    if (filters.minPrice !== '') payload.minPrice = Number(filters.minPrice);
    if (filters.maxPrice !== '') payload.maxPrice = Number(filters.maxPrice);

    onSearch?.(payload);
  }

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    onReset?.();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="search-name" className="block text-xs font-medium text-slate-700">
            Event Name
          </label>
          <input
            id="search-name"
            name="name"
            type="text"
            value={filters.name}
            onChange={handleChange}
            placeholder="Search by name"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="search-venue" className="block text-xs font-medium text-slate-700">
            Venue
          </label>
          <input
            id="search-venue"
            name="venue"
            type="text"
            value={filters.venue}
            onChange={handleChange}
            placeholder="Filter by venue"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="search-category" className="block text-xs font-medium text-slate-700">
            Category
          </label>
          <select
            id="search-category"
            name="category"
            value={filters.category}
            onChange={handleChange}
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm capitalize focus:border-slate-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="search-start-date" className="block text-xs font-medium text-slate-700">
            Start Date
          </label>
          <input
            id="search-start-date"
            name="startDate"
            type="date"
            value={filters.startDate}
            onChange={handleChange}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="search-end-date" className="block text-xs font-medium text-slate-700">
            End Date
          </label>
          <input
            id="search-end-date"
            name="endDate"
            type="date"
            value={filters.endDate}
            onChange={handleChange}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="search-min-price" className="block text-xs font-medium text-slate-700">
            Min Price (₹)
          </label>
          <input
            id="search-min-price"
            name="minPrice"
            type="number"
            min="0"
            value={filters.minPrice}
            onChange={handleChange}
            placeholder="0"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="search-max-price" className="block text-xs font-medium text-slate-700">
            Max Price (₹)
          </label>
          <input
            id="search-max-price"
            name="maxPrice"
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={handleChange}
            placeholder="Any"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 rounded-md bg-slate-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={isLoading}
            className="rounded-md border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      </div>
    </form>
  );
}
