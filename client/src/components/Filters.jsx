const EMPTY_FILTERS = { categoryId: "", from: "", to: "" };

export default function Filters({
  categories,
  categoriesError,
  filters,
  onChange,
}) {
  const hasFilters = Object.values(filters).some((value) => value !== "");

  function handleChange(event) {
    onChange({ ...filters, [event.target.name]: event.target.value });
  }

  return (
    <form
      className="filters mb-4"
      role="search"
      onSubmit={(event) => event.preventDefault()}
    >
      <div>
        <label className="form-label" htmlFor="categoryId">
          Kategorija
        </label>
        <select
          className="form-select"
          id="categoryId"
          name="categoryId"
          value={filters.categoryId}
          onChange={handleChange}
          disabled={Boolean(categoriesError)}
        >
          <option value="">Visos kategorijos</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {categoriesError && (
          <p className="text-danger small mb-0">Nepavyko įkelti kategorijų</p>
        )}
      </div>

      <div>
        <label className="form-label" htmlFor="from">
          Nuo
        </label>
        <input
          className="form-control"
          id="from"
          name="from"
          type="date"
          value={filters.from}
          onChange={handleChange}
        />
      </div>

      <div>
        <label className="form-label" htmlFor="to">
          Iki
        </label>
        <input
          className="form-control"
          id="to"
          name="to"
          type="date"
          min={filters.from}
          value={filters.to}
          onChange={handleChange}
        />
      </div>

      <button
        type="button"
        className="btn btn-outline-secondary"
        onClick={() => onChange(EMPTY_FILTERS)}
        disabled={!hasFilters}
      >
        Išvalyti filtrus
      </button>
    </form>
  );
}
