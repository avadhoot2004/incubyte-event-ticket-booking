import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventSearchBar from '../../src/components/EventSearchBar.jsx';

describe('EventSearchBar', () => {
  it('renders name, venue, category, optional date/price filters, and action buttons', () => {
    render(<EventSearchBar onSearch={vi.fn()} onReset={vi.fn()} />);

    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/venue/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/start date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/end date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/min price/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/max price/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reset|clear/i })).toBeInTheDocument();
  });

  it('includes all supported event categories in the category select', () => {
    render(<EventSearchBar onSearch={vi.fn()} onReset={vi.fn()} />);

    const categorySelect = screen.getByLabelText(/category/i);
    const optionValues = Array.from(categorySelect.querySelectorAll('option')).map((opt) =>
      opt.value.toLowerCase()
    );

    expect(optionValues).toEqual(
      expect.arrayContaining(['', 'concert', 'conference', 'sports', 'theatre', 'other'])
    );
  });

  it('submits combined filters (AND logic) including numeric zero minPrice', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();

    render(<EventSearchBar onSearch={onSearch} onReset={vi.fn()} />);

    await user.type(screen.getByLabelText(/name/i), 'Sunburn');
    await user.type(screen.getByLabelText(/venue/i), 'Goa');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/start date/i), '2026-12-01');
    await user.type(screen.getByLabelText(/end date/i), '2026-12-31');
    await user.type(screen.getByLabelText(/min price/i), '0');
    await user.type(screen.getByLabelText(/max price/i), '2500');

    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Sunburn',
        venue: 'Goa',
        category: 'concert',
        startDate: '2026-12-01',
        endDate: '2026-12-31',
        minPrice: 0,
        maxPrice: 2500,
      })
    );
  });

  it('clears inputs and calls onReset when reset button is clicked', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();

    render(<EventSearchBar onSearch={vi.fn()} onReset={onReset} />);

    const nameInput = screen.getByLabelText(/name/i);
    await user.type(nameInput, 'Tech');
    expect(nameInput).toHaveValue('Tech');

    await user.click(screen.getByRole('button', { name: /reset|clear/i }));

    expect(nameInput).toHaveValue('');
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
