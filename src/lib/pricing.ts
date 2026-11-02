import {
  complexities,
  developmentMethods,
  pricingFeatures,
  pricingTariffs,
  projectTypes,
  type Complexity,
  type DevelopmentMethod,
  type PriceRange,
  type ProjectTypeId,
  type TariffConfiguration,
} from "@/content/pricing";
export interface PricingSelection {
  projectType: ProjectTypeId;
  method: DevelopmentMethod;
  features: string[];
  complexity: Complexity;
}
export interface PricingEstimate {
  selection: PricingSelection;
  status: "estimated" | "quote-required";
  reason: string;
  range: PriceRange | null;
  startingFrom: number | null;
  base: PriceRange | null;
  methodRange: PriceRange | null;
  complexityMultiplier: number | null;
  lines: {
    id: string;
    title: string;
    range: PriceRange | null;
    included: boolean;
  }[];
  recurring: TariffConfiguration["recurring"];
  tariffVersion: string;
}
export const formatToman = (value: number) =>
  `${new Intl.NumberFormat("fa-IR").format(value)} تومان`;
export const formatPriceRange = (range: PriceRange) =>
  range.minimum === range.maximum
    ? formatToman(range.minimum)
    : `${new Intl.NumberFormat("fa-IR").format(range.minimum)} تا ${formatToman(range.maximum)}`;

export function resolveFeatures(
  projectType: ProjectTypeId,
  selected: readonly string[],
): string[] {
  const project = projectTypes.find((p) => p.id === projectType);
  const allowed = new Set(project?.features ?? []);
  const result = new Set<string>();
  function add(id: string) {
    if (!allowed.has(id) || result.has(id)) return;
    result.add(id);
    pricingFeatures.find((f) => f.id === id)?.requires?.forEach(add);
  }
  selected.forEach(add);
  return [...result].sort();
}
export function removeFeature(
  projectType: ProjectTypeId,
  selected: readonly string[],
  removed: string,
): string[] {
  const result = new Set(selected);
  result.delete(removed);
  for (;;) {
    const invalid = [...result].filter((id) =>
      pricingFeatures
        .find((f) => f.id === id)
        ?.requires?.some((dependency) => !result.has(dependency)),
    );
    if (!invalid.length) break;
    invalid.forEach((id) => result.delete(id));
  }
  return resolveFeatures(projectType, [...result]);
}
export function parsePricingSelection(
  value: unknown,
): PricingSelection | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const item = value as Record<string, unknown>;
  if (
    Object.keys(item).some(
      (key) =>
        !["projectType", "method", "features", "complexity"].includes(key),
    ) ||
    typeof item.projectType !== "string" ||
    typeof item.method !== "string" ||
    typeof item.complexity !== "string" ||
    !Array.isArray(item.features) ||
    item.features.length > pricingFeatures.length ||
    item.features.some((id) => typeof id !== "string")
  )
    return;
  const project = projectTypes.find((p) => p.id === item.projectType);
  if (
    !project ||
    !project.methods.includes(item.method as DevelopmentMethod) ||
    !complexities.some((c) => c.id === item.complexity) ||
    item.features.some((id) => !project.features.includes(id))
  )
    return;
  return {
    projectType: project.id,
    method: item.method as DevelopmentMethod,
    complexity: item.complexity as Complexity,
    features: resolveFeatures(project.id, item.features),
  };
}
function validRange(range: PriceRange | null | undefined): range is PriceRange {
  return Boolean(
    range &&
    Number.isSafeInteger(range.minimum) &&
    Number.isSafeInteger(range.maximum) &&
    range.minimum >= 0 &&
    range.maximum >= range.minimum,
  );
}
function tariffDay(value: string, endOfDay = false): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  if (
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== value
  )
    return NaN;
  return timestamp + (endOfDay ? 86_400_000 - 1 : 0);
}
export function estimateProject(
  input: PricingSelection,
  tariffs: TariffConfiguration = pricingTariffs,
  asOf = new Date(),
): PricingEstimate {
  const selection = parsePricingSelection(input);
  if (!selection) throw new Error("INVALID_PRICING_SELECTION");
  const included = new Set(
    tariffs.includedFeatures[selection.projectType] ?? [],
  );
  const base = validRange(tariffs.base[selection.projectType])
    ? tariffs.base[selection.projectType]!
    : null;
  const lines = selection.features.map((id) => ({
    id,
    title: pricingFeatures.find((f) => f.id === id)!.title,
    included: included.has(id),
    range: included.has(id)
      ? { minimum: 0, maximum: 0 }
      : validRange(tariffs.features[id])
        ? tariffs.features[id]
        : null,
  }));
  const method = tariffs.methods[selection.method];
  const multiplier = tariffs.complexityMultipliers[selection.complexity];
  const date = asOf.getTime();
  const from = tariffDay(tariffs.validFrom);
  const until =
    tariffs.validUntil === null
      ? Infinity
      : tariffDay(tariffs.validUntil, true);
  const valid =
    Number.isFinite(date) &&
    Number.isFinite(from) &&
    !Number.isNaN(until) &&
    date >= from &&
    date <= until;
  const configured =
    valid &&
    base &&
    validRange(method) &&
    multiplier != null &&
    Number.isFinite(multiplier) &&
    multiplier > 0 &&
    lines.every((line) => validRange(line.range));
  let range: PriceRange | null = null;
  if (
    configured &&
    selection.method !== "advisory" &&
    selection.complexity !== "enterprise"
  ) {
    const parts = [base, method, ...lines.map((line) => line.range!)];
    const minimum = Math.ceil(
      parts.reduce((sum, part) => sum + part.minimum, 0) * multiplier,
    );
    const maximum = Math.ceil(
      parts.reduce((sum, part) => sum + part.maximum, 0) * multiplier,
    );
    if (Number.isSafeInteger(minimum) && Number.isSafeInteger(maximum))
      range = { minimum, maximum };
  }
  const starting = tariffs.startingFrom[selection.projectType];
  return {
    selection,
    status: range ? "estimated" : "quote-required",
    range,
    base: valid ? base : null,
    lines: valid
      ? lines
      : lines.map((line) => ({ ...line, range: null, included: false })),
    methodRange: valid && validRange(method) ? method : null,
    complexityMultiplier:
      valid &&
      multiplier != null &&
      Number.isFinite(multiplier) &&
      multiplier > 0
        ? multiplier
        : null,
    startingFrom:
      valid && Number.isSafeInteger(starting) && starting! >= 0
        ? starting!
        : null,
    reason: !valid
      ? "تعرفه معتبر برای تاریخ فعلی در دسترس نیست؛ نیازمند استعلام."
      : selection.complexity === "enterprise" || selection.method === "advisory"
        ? "این پروژه به تحلیل و پیشنهاد اختصاصی نیاز دارد."
        : range
          ? "بازه تقریبی بر اساس تعرفه‌های تنظیم‌شده؛ قیمت نهایی پس از نیازسنجی مشخص می‌شود."
          : "تعرفه کامل این ترکیب هنوز تعیین نشده است؛ نیازمند بررسی و استعلام.",
    recurring: tariffs.recurring
      .filter(
        (fee) => !fee.featureId || selection.features.includes(fee.featureId),
      )
      .map((fee) => ({
        ...fee,
        range: valid && validRange(fee.range) ? fee.range : null,
      })),
    tariffVersion: tariffs.version,
  };
}
export function startingPriceFor(
  projectType: ProjectTypeId,
  tariffs: TariffConfiguration = pricingTariffs,
  asOf: Date = new Date(),
): number | null {
  return estimateProject(
    { projectType, method: "advisory", complexity: "simple", features: [] },
    tariffs,
    asOf,
  ).startingFrom;
}

export function estimateSummaryRows(
  estimate: PricingEstimate,
): [string, string][] {
  return [
    [
      "نوع پروژه",
      projectTypes.find((p) => p.id === estimate.selection.projectType)!.title,
    ],
    [
      "روش توسعه",
      developmentMethods.find((m) => m.id === estimate.selection.method)!.title,
    ],
    [
      "پیچیدگی",
      complexities.find((c) => c.id === estimate.selection.complexity)!.title,
    ],
    [
      "امکانات انتخابی",
      estimate.lines.map((line) => line.title).join("، ") ||
        "بدون امکان افزوده",
    ],
    [
      "برآورد",
      estimate.range
        ? formatPriceRange(estimate.range)
        : "نیازمند بررسی و استعلام",
    ],
    ...(estimate.startingFrom !== null
      ? [
          [
            "قیمت شروع سرویس پایه",
            `${formatToman(estimate.startingFrom)}؛ هزینه کل این انتخاب‌ها نیست.`,
          ] as [string, string],
        ]
      : []),
    ["نسخه تعرفه", estimate.tariffVersion],
  ];
}
