import React, { useState } from "react";

function FilterPopup({ fields, onApplyFilters, onClearFilters }) {
  const [filters, setFilters] = useState([{ field: "", from: "", to: "" }]);
  const [error, setError] = useState(null);

  const handleAddFilter = () => {
    setFilters((prev) => [...prev, { field: "", from: "", to: "" }]);
    setError(null);
  };

  const handleRemoveFilter = (index) => {
    setFilters((prev) => prev.filter((_, idx) => idx !== index));
    setError(null);
  };

  const handleChange = (index, key, value) => {
    setFilters((prev) =>
      prev.map((filter, idx) =>
        idx === index ? { ...filter, [key]: value } : filter
      )
    );
    setError(null);
  };

  const handleApply = () => {
    const normalizedFilters = filters.map((filter) => ({
      field: filter.field,
      from: filter.from,
      to: filter.to === "" ? null : filter.to,
    }));

    if (
      normalizedFilters.some(
        (filter) => !filter.field || filter.from === ""
      )
    ) {
      setError("Fill out each filter before applying.");
      return;
    }

    setError(null);
    onApplyFilters(normalizedFilters);
  };

  const handleClear = () => {
    onClearFilters();
    setFilters([{ field: "", from: "", to: "" }]);
    setError(null);
  };

  return (
    <div className="max-h-[70vh] w-full overflow-y-auto rounded-3xl bg-white p-6 shadow-xl ring-1 ring-slate-900/5">
      <div className="space-y-1">
        <h4 className="text-lg font-semibold text-slate-900">Filter records</h4>
        <p className="text-sm text-slate-500">
          Build conditions to narrow the results. Leave the second field empty
          for partial matches.
        </p>
      </div>

      <div className="mt-6 space-y-4">
        {filters.map((filter, index) => (
          <div
            key={index}
            className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
          >
            <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
              Field
              <select
                value={filter.field}
                onChange={(event) =>
                  handleChange(index, "field", event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                required
              >
                <option value="">Select field</option>
                {fields.map((field, fieldIndex) => (
                  <option key={fieldIndex} value={field.value}>
                    {field.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
              From
              <input
                type="text"
                value={filter.from}
                onChange={(event) =>
                  handleChange(index, "from", event.target.value)
                }
                placeholder="Value or minimum"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
              To (optional)
              <input
                type="text"
                value={filter.to}
                onChange={(event) =>
                  handleChange(index, "to", event.target.value)
                }
                placeholder="Value or maximum"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <div className="flex items-end justify-end gap-2">
              {index === filters.length - 1 && (
                <button
                  type="button"
                  onClick={handleAddFilter}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-lg font-semibold text-slate-600 transition hover:border-emerald-400 hover:text-emerald-500"
                  aria-label="Add filter"
                >
                  +
                </button>
              )}
              {filters.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveFilter(index)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rose-200 text-lg font-semibold text-rose-500 transition hover:border-rose-400 hover:text-rose-600"
                  aria-label="Remove filter"
                >
                  -
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleApply}
          className="inline-flex items-center justify-center rounded-full border border-transparent bg-gradient-to-r from-emerald-500 to-emerald-400 px-5 py-2 font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-emerald-600 hover:to-emerald-500"
        >
          Apply filters
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center justify-center rounded-full border border-slate-200 px-5 py-2 font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
        >
          Clear all
        </button>
      </div>
    </div>
  );
}

export default FilterPopup;
