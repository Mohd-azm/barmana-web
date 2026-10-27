"use client";
import { Search, X } from "lucide-react";
import { useId } from "react";
import type { Category } from "@/content/publications";
import { persianNumber } from "@/lib/catalog";
export function SearchField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const id = useId();
  return (
    <div className="search-field">
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <Search size={19} aria-hidden="true" />
      <input
        id={id}
        type="search"
        value={value}
        maxLength={200}
        placeholder={label}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          aria-label="پاک کردن جست‌وجو"
          onClick={() => onChange("")}
        >
          <X size={17} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
export function FilterTabs({
  categories,
  active,
  onChange,
  counts,
  vertical = false,
}: {
  categories: readonly Category[];
  active: string;
  onChange: (id: string) => void;
  counts?: Record<string, number>;
  vertical?: boolean;
}) {
  return (
    <div
      className={`filter-tabs ${vertical ? "filter-tabs--vertical" : ""}`}
      role="group"
      aria-label="فیلتر دسته‌بندی"
    >
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          aria-pressed={active === category.id}
          onClick={() => onChange(category.id)}
        >
          {category.title}
          {counts && <span>{persianNumber(counts[category.id] ?? 0)}</span>}
        </button>
      ))}
    </div>
  );
}
