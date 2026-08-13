import {
  buildLocationDistributionReport,
  calculateAverageTicket,
  calculateCountryComparison,
  calculateDailyRevenue,
  calculateLocationMargin,
  calculateWasteCost,
  countSalesByPaymentMethod,
  filterActiveLocations,
  filterMenuItemsByCategory,
  filterSalesByDateRange,
  filterSalesByLocation,
  findLocationById,
  findMenuItemByName,
  findTopSellingItems,
  groupWasteByReason,
  rankLocationsByPerformance,
  sortLocationsByCapacity,
  validateLocation,
  validateMenuItem,
  validateSaleTransaction,
  convertCurrency,
  binarySearchLocationByCapacity,
  SAMPLE_DATA_PERIOD,
  SAMPLE_LOCATIONS,
  SAMPLE_MENU_ITEMS,
  SAMPLE_OPERATIONS_LOCATIONS,
  SAMPLE_SALES,
  SAMPLE_WASTE,
  latestSampleSaleDateIso,
  sampleSaleDatesIso,
} from "../app/data-processing/data-processing-core";
import type {
  Country,
  OperationsLocation,
  SaleTransaction,
  WasteRecord,
} from "../app/data-processing/data-processing-core";

const ALL_COUNTRIES_FILTER = "All" as const;
const ALL_LOCATIONS_FILTER = "All" as const;

type CountryFilter = Country | typeof ALL_COUNTRIES_FILTER;
type LocationFilter = typeof ALL_LOCATIONS_FILTER | string;

export interface ChartDatum {
  label: string;
  value: number;
}

export interface QuickDayChip {
  label: string;
  date: string;
}

export interface LocationOption {
  id: string;
  name: string;
  country: "Colombia" | "USA";
}

export interface DataProcessingDashboard {
  countryFilter: CountryFilter;
  locationFilter: LocationFilter;
  locationOptions: LocationOption[];
  referenceDate: string;
  samplePeriodStart: string;
  samplePeriodEnd: string;
  datesWithSales: string[];
  quickDayChips: QuickDayChip[];
  focusLocationName: string;
  totalLocations: number;
  opsLocationsCount: number;
  locationsByCountry: ChartDatum[];
  locationsByCity: ChartDatum[];
  dailyRevenueUSD: number;
  dailyRevenueCOP: number;
  averageTicketUSD: number;
  wasteCostUSD: number;
  focusMarginPercent: number;
  paymentMethodMix: ChartDatum[];
  topSellingItems: ChartDatum[];
  wasteByReason: ChartDatum[];
  locationPerformance: ChartDatum[];
  countryRevenueUSD: ChartDatum[];
  revenueByDayUSD: ChartDatum[];
  revenueUsdAsCop: number;
  salesByLocationCount: number;
  salesOnDateCount: number;
  meatItemsCount: number;
  activeLocationsCount: number;
  locationByIdFound: boolean;
  menuItemByNameFound: boolean;
  capacityBinarySearchIndex: number;
  menuValidationPassed: boolean;
  saleValidationPassed: boolean;
  locationValidationPassed: boolean;
}

function toChartData<T extends string>(
  source: Record<T, number>,
  includeZeroValues = false,
): ChartDatum[] {
  return (Object.entries(source) as Array<[T, number]>)
    .filter(([, value]) => includeZeroValues || value > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value }));
}

function normalizeCountryFilter(value?: string): CountryFilter {
  if (value === "Colombia" || value === "United States") {
    return value;
  }

  return ALL_COUNTRIES_FILTER;
}

/** Map UI country filter → operations location country codes. */
function toOpsCountry(countryFilter: CountryFilter): "Colombia" | "USA" | null {
  if (countryFilter === "Colombia") {
    return "Colombia";
  }
  if (countryFilter === "United States") {
    return "USA";
  }
  return null;
}

function filterOpsLocationsByCountry(
  locations: OperationsLocation[],
  countryFilter: CountryFilter,
): OperationsLocation[] {
  const opsCountry = toOpsCountry(countryFilter);
  if (!opsCountry) {
    return locations;
  }
  return locations.filter((location) => location.country === opsCountry);
}

function normalizeLocationFilter(
  value: string | undefined,
  countryOpsLocations: OperationsLocation[],
): LocationFilter {
  if (!value || value === ALL_LOCATIONS_FILTER) {
    return ALL_LOCATIONS_FILTER;
  }

  const match = countryOpsLocations.find((location) => location.id === value);
  return match ? match.id : ALL_LOCATIONS_FILTER;
}

function defaultReferenceDate(): Date {
  return new Date(`${latestSampleSaleDateIso()}T00:00:00.000Z`);
}

function normalizeReferenceDate(value?: string): Date {
  if (!value) {
    return defaultReferenceDate();
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return defaultReferenceDate();
  }

  return parsed;
}

function filterByCountry<T extends { country: Country }>(
  rows: T[],
  countryFilter: CountryFilter,
): T[] {
  if (countryFilter === ALL_COUNTRIES_FILTER) {
    return rows;
  }

  return rows.filter((row) => row.country === countryFilter);
}

function filterSalesByLocationIds(
  sales: SaleTransaction[],
  locationIds: Set<string>,
): SaleTransaction[] {
  return sales.filter((sale) => locationIds.has(sale.locationId));
}

function filterWasteByLocationIds(
  waste: WasteRecord[],
  locationIds: Set<string>,
): WasteRecord[] {
  return waste.filter((record) => locationIds.has(record.locationId));
}

function buildQuickDayChips(datesWithSales: string[]): QuickDayChip[] {
  if (datesWithSales.length === 0) {
    return [];
  }

  const first = datesWithSales[0]!;
  const mid = datesWithSales[Math.floor((datesWithSales.length - 1) / 2)]!;
  const latest = datesWithSales[datesWithSales.length - 1]!;
  const chips: QuickDayChip[] = [
    { label: "First day", date: first },
    { label: "Mid window", date: mid },
    { label: "Latest day", date: latest },
  ];

  const seen = new Set<string>();
  return chips.filter((chip) => {
    if (seen.has(chip.date)) {
      return false;
    }
    seen.add(chip.date);
    return true;
  });
}

function buildRevenueByDay(
  sales: SaleTransaction[],
  periodStart: string,
  periodEnd: string,
): ChartDatum[] {
  const rows: ChartDatum[] = [];
  const start = new Date(`${periodStart}T00:00:00.000Z`);
  const end = new Date(`${periodEnd}T00:00:00.000Z`);

  for (
    let cursor = new Date(start);
    cursor.getTime() <= end.getTime();
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  ) {
    const day = cursor.toISOString().slice(0, 10);
    rows.push({
      label: day,
      value: calculateDailyRevenue(sales, new Date(`${day}T00:00:00.000Z`), "USD"),
    });
  }

  return rows;
}

function pickFocusLocation(
  scopedOpsLocations: OperationsLocation[],
  locationFilter: LocationFilter,
): OperationsLocation {
  if (locationFilter !== ALL_LOCATIONS_FILTER) {
    const selected = scopedOpsLocations.find((location) => location.id === locationFilter);
    if (selected) {
      return selected;
    }
  }

  return scopedOpsLocations[0] ?? SAMPLE_OPERATIONS_LOCATIONS[0]!;
}

function calculateNetworkMarginPercent(
  sales: SaleTransaction[],
  currency: "USD" | "COP" = "USD",
): number {
  if (sales.length === 0) {
    return 0;
  }

  const itemMap = new Map(SAMPLE_MENU_ITEMS.map((item) => [item.id, item]));
  const revenue = sales.reduce((acc, sale) => acc + sale.totalPrice[currency], 0);
  if (revenue <= 0) {
    return 0;
  }

  const ingredientCost = sales.reduce((acc, sale) => {
    const item = itemMap.get(sale.itemId);
    if (!item) {
      return acc;
    }
    return acc + item.ingredientCost[currency] * sale.quantity;
  }, 0);

  return Number((((revenue - ingredientCost) / revenue) * 100).toFixed(2));
}

function sumWasteCostUSD(waste: WasteRecord[]): number {
  return Number(waste.reduce((acc, record) => acc + record.cost.USD, 0).toFixed(2));
}

export function buildDataProcessingDashboard(options?: {
  country?: string;
  location?: string;
  referenceDate?: string;
}): DataProcessingDashboard {
  const countryFilter = normalizeCountryFilter(options?.country);
  const referenceDate = normalizeReferenceDate(options?.referenceDate);
  const catalogLocations = filterByCountry(SAMPLE_LOCATIONS, countryFilter);
  const countryOpsLocations = filterOpsLocationsByCountry(
    SAMPLE_OPERATIONS_LOCATIONS,
    countryFilter,
  );
  const locationFilter = normalizeLocationFilter(options?.location, countryOpsLocations);
  const opsLocations =
    locationFilter === ALL_LOCATIONS_FILTER
      ? countryOpsLocations
      : countryOpsLocations.filter((location) => location.id === locationFilter);

  const locationIds = new Set(opsLocations.map((location) => location.id));
  const scopedSales = filterSalesByLocationIds(SAMPLE_SALES, locationIds);
  const scopedWaste = filterWasteByLocationIds(SAMPLE_WASTE, locationIds);

  const locationReport = buildLocationDistributionReport(catalogLocations);

  const reportDateIso = referenceDate.toISOString().slice(0, 10);
  const reportDate = new Date(`${reportDateIso}T00:00:00.000Z`);
  const dailyStart = new Date(`${reportDateIso}T00:00:00.000Z`);
  const dailyEnd = new Date(`${reportDateIso}T23:59:59.999Z`);
  const salesOnReferenceDate = filterSalesByDateRange(scopedSales, dailyStart, dailyEnd);
  const wasteOnReferenceDate = scopedWaste.filter((record) => {
    const day = record.timestamp.toISOString().slice(0, 10);
    return day === reportDateIso;
  });

  const focusLocation = pickFocusLocation(opsLocations, locationFilter);
  const focusLocationId = focusLocation.id;
  const isSingleLocation = locationFilter !== ALL_LOCATIONS_FILTER;
  const focusLocationName = isSingleLocation
    ? focusLocation.name
    : opsLocations.length === 1
      ? focusLocation.name
      : `Network · ${opsLocations.length} sites`;
  const datesWithSales = sampleSaleDatesIso();

  const rankedLocations = rankLocationsByPerformance(
    opsLocations,
    scopedSales,
    scopedWaste,
    SAMPLE_MENU_ITEMS,
  );
  const countryComparison = calculateCountryComparison(scopedSales, opsLocations);
  const paymentMethodMix = countSalesByPaymentMethod(scopedSales);
  const wasteByReason = groupWasteByReason(scopedWaste);

  const sortedLocationsByCapacity = sortLocationsByCapacity(opsLocations, "asc");
  const capacityTarget = sortedLocationsByCapacity[0]?.seatingCapacity ?? 0;

  const countryRevenueUSD: ChartDatum[] = [];
  if (countryFilter === ALL_COUNTRIES_FILTER || countryFilter === "Colombia") {
    countryRevenueUSD.push({
      label: "Colombia",
      value: countryComparison.Colombia.totalRevenue.USD,
    });
  }
  if (countryFilter === ALL_COUNTRIES_FILTER || countryFilter === "United States") {
    countryRevenueUSD.push({
      label: "USA",
      value: countryComparison.USA.totalRevenue.USD,
    });
  }

  const wasteCostUSD = isSingleLocation
    ? calculateWasteCost(wasteOnReferenceDate, focusLocationId, "USD")
    : sumWasteCostUSD(wasteOnReferenceDate);
  const focusMarginPercent = isSingleLocation
    ? calculateLocationMargin(
        salesOnReferenceDate,
        SAMPLE_MENU_ITEMS,
        focusLocationId,
        "USD",
      )
    : calculateNetworkMarginPercent(salesOnReferenceDate, "USD");

  return {
    countryFilter,
    locationFilter,
    locationOptions: countryOpsLocations.map((location) => ({
      id: location.id,
      name: location.name,
      country: location.country,
    })),
    referenceDate: reportDateIso,
    samplePeriodStart: SAMPLE_DATA_PERIOD.start,
    samplePeriodEnd: SAMPLE_DATA_PERIOD.end,
    datesWithSales,
    quickDayChips: buildQuickDayChips(datesWithSales),
    focusLocationName,
    totalLocations: locationReport.totalLocations,
    opsLocationsCount: opsLocations.length,
    locationsByCountry: toChartData(locationReport.locationsByCountry, true),
    locationsByCity: toChartData(locationReport.locationsByCity),
    dailyRevenueUSD: calculateDailyRevenue(scopedSales, reportDate, "USD"),
    dailyRevenueCOP: calculateDailyRevenue(scopedSales, reportDate, "COP"),
    averageTicketUSD: calculateAverageTicket(salesOnReferenceDate, "USD"),
    wasteCostUSD,
    focusMarginPercent,
    paymentMethodMix: toChartData(paymentMethodMix),
    topSellingItems: findTopSellingItems(scopedSales, SAMPLE_MENU_ITEMS, 3).map((row) => ({
      label: row.item.name,
      value: row.totalSold,
    })),
    wasteByReason: (Object.entries(wasteByReason) as Array<[string, Array<unknown>]>).map(
      ([label, rows]) => ({ label, value: rows.length }),
    ),
    locationPerformance: rankedLocations.map((row) => ({
      label: row.location.name,
      value: row.score,
    })),
    countryRevenueUSD,
    revenueByDayUSD: buildRevenueByDay(
      scopedSales,
      SAMPLE_DATA_PERIOD.start,
      SAMPLE_DATA_PERIOD.end,
    ),
    revenueUsdAsCop: convertCurrency(
      calculateDailyRevenue(scopedSales, reportDate, "USD"),
      "USD",
      "COP",
    ),
    salesByLocationCount: isSingleLocation
      ? filterSalesByLocation(scopedSales, focusLocationId).length
      : scopedSales.length,
    salesOnDateCount: salesOnReferenceDate.length,
    meatItemsCount: filterMenuItemsByCategory(SAMPLE_MENU_ITEMS, "Meat").length,
    activeLocationsCount: filterActiveLocations(opsLocations).length,
    locationByIdFound: findLocationById(SAMPLE_OPERATIONS_LOCATIONS, focusLocationId) !== null,
    menuItemByNameFound: findMenuItemByName(SAMPLE_MENU_ITEMS, "French Fries") !== null,
    capacityBinarySearchIndex: binarySearchLocationByCapacity(
      sortedLocationsByCapacity,
      capacityTarget,
    ),
    menuValidationPassed: validateMenuItem(SAMPLE_MENU_ITEMS[0]).valid,
    saleValidationPassed: validateSaleTransaction(SAMPLE_SALES[0]).valid,
    locationValidationPassed: validateLocation(SAMPLE_OPERATIONS_LOCATIONS[0]).valid,
  };
}

export const DATA_PROCESSING_COUNTRY_OPTIONS: Array<CountryFilter> = [
  ALL_COUNTRIES_FILTER,
  "Colombia",
  "United States",
];
