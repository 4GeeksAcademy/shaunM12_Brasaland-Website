import {
  BrasaLocation,
  BrasaPointsRegistration,
  MenuItem,
  OperationsLocation,
  PaymentMethod,
  SaleTransaction,
  WasteReason,
  WasteRecord,
} from "./types";

export const SAMPLE_LOCATIONS: BrasaLocation[] = [
  { id: "1", name: "Brasaland Medellín Centro", country: "Colombia", city: "Medellín" },
  { id: "2", name: "Brasaland Medellín Laureles", country: "Colombia", city: "Medellín" },
  { id: "3", name: "Brasaland Medellín Envigado", country: "Colombia", city: "Envigado" },
  { id: "4", name: "Brasaland Bogotá Chapinero", country: "Colombia", city: "Bogotá" },
  { id: "5", name: "Brasaland Bogotá Usaquén", country: "Colombia", city: "Bogotá" },
  { id: "6", name: "Brasaland Cali Granada", country: "Colombia", city: "Cali" },
  { id: "7", name: "Brasaland Barranquilla Norte", country: "Colombia", city: "Barranquilla" },
  { id: "8", name: "Brasaland Miami Beach", country: "United States", city: "Miami Beach" },
  { id: "9", name: "Brasaland Miami Brickell", country: "United States", city: "Miami" },
  { id: "10", name: "Brasaland Fort Lauderdale", country: "United States", city: "Fort Lauderdale" },
  { id: "11", name: "Brasaland Orlando I-Drive", country: "United States", city: "Orlando" },
  { id: "12", name: "Brasaland Tampa Bay", country: "United States", city: "Tampa" },
  { id: "13", name: "Brasaland West Palm Beach", country: "United States", city: "West Palm Beach" },
  { id: "14", name: "Brasaland Jacksonville", country: "United States", city: "Jacksonville" },
];

export const SAMPLE_REGISTRATIONS: BrasaPointsRegistration[] = [
  {
    fullName: "Ana Diaz",
    email: "ana@example.com",
    phone: "+57 300 123 4567",
    country: "Colombia",
    city: "Medellín",
    favoriteBrasalandLocation: "Brasaland El Poblado",
    dietaryPreferences: ["No restrictions"],
    howDidYouFindUs: "Social media",
    dateOfBirth: "1995-05-10",
    acceptsProgramTerms: true,
    wantsEmailOffers: true,
    createdAt: "2026-04-10T12:00:00.000Z",
  },
  {
    fullName: "Miguel Fernandez",
    email: "miguel@example.com",
    phone: "+57 301 987 2456",
    country: "Colombia",
    city: "Bogotá",
    favoriteBrasalandLocation: "Brasaland Chapinero",
    dietaryPreferences: ["Gluten-free"],
    howDidYouFindUs: "Recommendation",
    dateOfBirth: "1989-01-18",
    acceptsProgramTerms: true,
    wantsEmailOffers: false,
    createdAt: "2026-04-11T09:30:00.000Z",
  },
  {
    fullName: "Lucia Salazar",
    email: "lucia@example.com",
    phone: "+57 315 765 4321",
    country: "Colombia",
    city: "Cali",
    favoriteBrasalandLocation: "Brasaland Granada",
    dietaryPreferences: ["Vegetarian"],
    howDidYouFindUs: "Internet search",
    dateOfBirth: "1998-08-22",
    acceptsProgramTerms: true,
    wantsEmailOffers: true,
    createdAt: "2026-04-12T14:15:00.000Z",
  },
  {
    fullName: "Beth Carter",
    email: "beth@example.com",
    phone: "+1 305 123 4567",
    country: "United States",
    city: "Miami",
    favoriteBrasalandLocation: "Brasaland Brickell",
    dietaryPreferences: ["No restrictions", "Other"],
    howDidYouFindUs: "Walked by",
    dateOfBirth: "1990-08-03",
    acceptsProgramTerms: true,
    wantsEmailOffers: false,
    createdAt: "2026-04-13T11:05:00.000Z",
  },
  {
    fullName: "Marcus Lewis",
    email: "marcus@example.com",
    phone: "+1 407 444 2200",
    country: "United States",
    city: "Orlando",
    favoriteBrasalandLocation: "Brasaland Downtown",
    dietaryPreferences: ["No restrictions"],
    howDidYouFindUs: "Social media",
    dateOfBirth: "1992-04-06",
    acceptsProgramTerms: true,
    wantsEmailOffers: true,
    createdAt: "2026-04-14T16:45:00.000Z",
  },
  {
    fullName: "Daniela Torres",
    email: "daniela@example.com",
    phone: "+57 304 882 1901",
    country: "Colombia",
    city: "Medellín",
    favoriteBrasalandLocation: "Brasaland Laureles",
    dietaryPreferences: ["No restrictions"],
    howDidYouFindUs: "Recommendation",
    dateOfBirth: "1997-12-01",
    acceptsProgramTerms: true,
    wantsEmailOffers: true,
    createdAt: "2026-04-15T10:20:00.000Z",
  },
];

export const SAMPLE_MENU_ITEMS: MenuItem[] = [
  {
    id: "ITEM-PICANHA-250",
    name: "Picanha 250g",
    category: "Meat",
    basePrice: { USD: 18.5, COP: 74000 },
    ingredientCost: { USD: 7.2, COP: 28800 },
    prepTimeMinutes: 15,
    isAvailableInColombia: true,
    isAvailableInUSA: true,
    allergens: [],
    status: "Active",
  },
  {
    id: "ITEM-PICANHA-400",
    name: "Picanha 400g",
    category: "Meat",
    basePrice: { USD: 28.0, COP: 112000 },
    ingredientCost: { USD: 11.0, COP: 44000 },
    prepTimeMinutes: 18,
    isAvailableInColombia: true,
    isAvailableInUSA: true,
    allergens: [],
    status: "Active",
  },
  {
    id: "ITEM-COMBO-BRASA",
    name: "Brasaland Grill Combo",
    category: "Combo",
    basePrice: { USD: 24.5, COP: 98000 },
    ingredientCost: { USD: 9.4, COP: 37600 },
    prepTimeMinutes: 16,
    isAvailableInColombia: true,
    isAvailableInUSA: true,
    allergens: [],
    status: "Active",
  },
  {
    id: "ITEM-FRIES",
    name: "French Fries",
    category: "Side",
    basePrice: { USD: 4.5, COP: 18000 },
    ingredientCost: { USD: 1.2, COP: 4800 },
    prepTimeMinutes: 8,
    isAvailableInColombia: true,
    isAvailableInUSA: true,
    allergens: [],
    status: "Active",
  },
  {
    id: "ITEM-COKE",
    name: "Coca-Cola",
    category: "Beverage",
    basePrice: { USD: 2.5, COP: 10000 },
    ingredientCost: { USD: 0.8, COP: 3200 },
    prepTimeMinutes: 2,
    isAvailableInColombia: true,
    isAvailableInUSA: true,
    allergens: [],
    status: "Active",
  },
  {
    id: "ITEM-JUICE",
    name: "Passion Fruit Juice",
    category: "Beverage",
    basePrice: { USD: 4.5, COP: 18000 },
    ingredientCost: { USD: 1.1, COP: 4400 },
    prepTimeMinutes: 3,
    isAvailableInColombia: true,
    isAvailableInUSA: true,
    allergens: [],
    status: "Active",
  },
  {
    id: "ITEM-PINEAPPLE",
    name: "Grilled Pineapple",
    category: "Dessert",
    basePrice: { USD: 6.0, COP: 24000 },
    ingredientCost: { USD: 1.5, COP: 6000 },
    prepTimeMinutes: 6,
    isAvailableInColombia: true,
    isAvailableInUSA: true,
    allergens: [],
    status: "Active",
  },
];

export const SAMPLE_OPERATIONS_LOCATIONS: OperationsLocation[] = [
  {
    id: "LOC-01",
    name: "Brasaland Medellín Centro",
    city: "Medellín",
    country: "Colombia",
    openingYear: 2008,
    seatingCapacity: 90,
    staffCount: 14,
    monthlyRentCost: { USD: 1800, COP: 7200000 },
    averageMonthlyUtilities: { USD: 450, COP: 1800000 },
    manager: "Carlos Jimenez",
    status: "Active",
  },
  {
    id: "LOC-02",
    name: "Brasaland Medellín Laureles",
    city: "Medellín",
    country: "Colombia",
    openingYear: 2012,
    seatingCapacity: 75,
    staffCount: 12,
    monthlyRentCost: { USD: 1600, COP: 6400000 },
    averageMonthlyUtilities: { USD: 380, COP: 1520000 },
    manager: "Ana Restrepo",
    status: "Active",
  },
  {
    id: "LOC-03",
    name: "Brasaland Medellín Envigado",
    city: "Envigado",
    country: "Colombia",
    openingYear: 2015,
    seatingCapacity: 70,
    staffCount: 11,
    monthlyRentCost: { USD: 1400, COP: 5600000 },
    averageMonthlyUtilities: { USD: 350, COP: 1400000 },
    manager: "Diego Mejia",
    status: "Active",
  },
  {
    id: "LOC-04",
    name: "Brasaland Bogotá Chapinero",
    city: "Bogotá",
    country: "Colombia",
    openingYear: 2010,
    seatingCapacity: 95,
    staffCount: 15,
    monthlyRentCost: { USD: 2200, COP: 8800000 },
    averageMonthlyUtilities: { USD: 520, COP: 2080000 },
    manager: "Laura Gomez",
    status: "Active",
  },
  {
    id: "LOC-05",
    name: "Brasaland Bogotá Usaquén",
    city: "Bogotá",
    country: "Colombia",
    openingYear: 2016,
    seatingCapacity: 85,
    staffCount: 13,
    monthlyRentCost: { USD: 2400, COP: 9600000 },
    averageMonthlyUtilities: { USD: 500, COP: 2000000 },
    manager: "Andres Vargas",
    status: "Active",
  },
  {
    id: "LOC-06",
    name: "Brasaland Cali Granada",
    city: "Cali",
    country: "Colombia",
    openingYear: 2014,
    seatingCapacity: 80,
    staffCount: 12,
    monthlyRentCost: { USD: 1500, COP: 6000000 },
    averageMonthlyUtilities: { USD: 360, COP: 1440000 },
    manager: "Camila Rojas",
    status: "Active",
  },
  {
    id: "LOC-07",
    name: "Brasaland Barranquilla Norte",
    city: "Barranquilla",
    country: "Colombia",
    openingYear: 2018,
    seatingCapacity: 72,
    staffCount: 11,
    monthlyRentCost: { USD: 1300, COP: 5200000 },
    averageMonthlyUtilities: { USD: 340, COP: 1360000 },
    manager: "Felipe Castro",
    status: "Active",
  },
  {
    id: "LOC-08",
    name: "Brasaland Miami Beach",
    city: "Miami Beach",
    country: "USA",
    openingYear: 2018,
    seatingCapacity: 100,
    staffCount: 16,
    monthlyRentCost: { USD: 6500, COP: 26000000 },
    averageMonthlyUtilities: { USD: 900, COP: 3600000 },
    manager: "Jake Morrison",
    status: "Active",
  },
  {
    id: "LOC-09",
    name: "Brasaland Miami Brickell",
    city: "Miami",
    country: "USA",
    openingYear: 2019,
    seatingCapacity: 110,
    staffCount: 17,
    monthlyRentCost: { USD: 7200, COP: 28800000 },
    averageMonthlyUtilities: { USD: 950, COP: 3800000 },
    manager: "Sofia Alvarez",
    status: "Active",
  },
  {
    id: "LOC-10",
    name: "Brasaland Fort Lauderdale",
    city: "Fort Lauderdale",
    country: "USA",
    openingYear: 2020,
    seatingCapacity: 88,
    staffCount: 14,
    monthlyRentCost: { USD: 4800, COP: 19200000 },
    averageMonthlyUtilities: { USD: 720, COP: 2880000 },
    manager: "Chris Bennett",
    status: "Active",
  },
  {
    id: "LOC-11",
    name: "Brasaland Orlando I-Drive",
    city: "Orlando",
    country: "USA",
    openingYear: 2017,
    seatingCapacity: 105,
    staffCount: 16,
    monthlyRentCost: { USD: 5200, COP: 20800000 },
    averageMonthlyUtilities: { USD: 780, COP: 3120000 },
    manager: "Megan Price",
    status: "Active",
  },
  {
    id: "LOC-12",
    name: "Brasaland Tampa Bay",
    city: "Tampa",
    country: "USA",
    openingYear: 2021,
    seatingCapacity: 82,
    staffCount: 13,
    monthlyRentCost: { USD: 4100, COP: 16400000 },
    averageMonthlyUtilities: { USD: 680, COP: 2720000 },
    manager: "Daniel Ortiz",
    status: "Active",
  },
  {
    id: "LOC-13",
    name: "Brasaland West Palm Beach",
    city: "West Palm Beach",
    country: "USA",
    openingYear: 2022,
    seatingCapacity: 78,
    staffCount: 12,
    monthlyRentCost: { USD: 3900, COP: 15600000 },
    averageMonthlyUtilities: { USD: 640, COP: 2560000 },
    manager: "Rachel Kim",
    status: "Active",
  },
  {
    id: "LOC-14",
    name: "Brasaland Jacksonville",
    city: "Jacksonville",
    country: "USA",
    openingYear: 2023,
    seatingCapacity: 74,
    staffCount: 11,
    monthlyRentCost: { USD: 3400, COP: 13600000 },
    averageMonthlyUtilities: { USD: 600, COP: 2400000 },
    manager: "Marcus Lewis",
    status: "Active",
  },
];

/** Inclusive UTC sample window used by the Data Processing dashboard demo. */
export const SAMPLE_DATA_PERIOD = {
  start: "2026-04-15",
  end: "2026-04-28",
} as const;

/** Weekday ticket baselines by site — flagship > mid > smaller markets. */
const LOCATION_BASE_TICKETS: Record<string, number> = {
  "LOC-01": 112,
  "LOC-02": 98,
  "LOC-03": 88,
  "LOC-04": 108,
  "LOC-05": 102,
  "LOC-06": 94,
  "LOC-07": 82,
  "LOC-08": 118,
  "LOC-09": 125,
  "LOC-10": 100,
  "LOC-11": 115,
  "LOC-12": 92,
  "LOC-13": 86,
  "LOC-14": 80,
};

const PAYMENT_METHODS: PaymentMethod[] = [
  "Credit card",
  "Cash",
  "Digital wallet",
  "Debit card",
];

const WAITERS = ["Maria Gonzalez", "John Smith", "Mia Wallace", "Luis", "Anna"] as const;

/** Ticket templates: primary item for top-sellers + realistic check total (entree + sides/drinks). */
const TICKET_BASKETS: Array<{ itemId: string; totalUSD: number; totalCOP: number }> = [
  { itemId: "ITEM-PICANHA-250", totalUSD: 25.5, totalCOP: 102000 },
  { itemId: "ITEM-PICANHA-250", totalUSD: 32.5, totalCOP: 130000 },
  { itemId: "ITEM-PICANHA-400", totalUSD: 35.0, totalCOP: 140000 },
  { itemId: "ITEM-PICANHA-400", totalUSD: 44.5, totalCOP: 178000 },
  { itemId: "ITEM-COMBO-BRASA", totalUSD: 27.0, totalCOP: 108000 },
  { itemId: "ITEM-COMBO-BRASA", totalUSD: 36.5, totalCOP: 146000 },
  { itemId: "ITEM-PICANHA-250", totalUSD: 29.0, totalCOP: 116000 },
  { itemId: "ITEM-PICANHA-400", totalUSD: 48.5, totalCOP: 194000 },
];

function ticketsForLocationDay(
  locationId: string,
  dayIndex: number,
  utcDayOfWeek: number,
): number {
  const base = LOCATION_BASE_TICKETS[locationId] ?? 90;
  const isWeekend = utcDayOfWeek === 0 || utcDayOfWeek === 5 || utcDayOfWeek === 6;
  const weekendBoost = isWeekend ? 1.28 : 1;
  const locationSalt = Number(locationId.replace("LOC-", "")) || 1;
  const jitter = 1 + (((dayIndex * 3 + locationSalt) % 5) - 2) * 0.03;
  return Math.round(base * weekendBoost * jitter);
}

function buildTwoWeekSampleSales(): SaleTransaction[] {
  const sales: SaleTransaction[] = [];
  const start = new Date(`${SAMPLE_DATA_PERIOD.start}T00:00:00.000Z`);
  const end = new Date(`${SAMPLE_DATA_PERIOD.end}T00:00:00.000Z`);
  let txn = 15482;
  let dayIndex = 0;
  const locations = SAMPLE_OPERATIONS_LOCATIONS.map((location) => location.id);

  for (
    let cursor = new Date(start);
    cursor.getTime() <= end.getTime();
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  ) {
    const day = cursor.toISOString().slice(0, 10);
    const utcDayOfWeek = cursor.getUTCDay();

    for (const locationId of locations) {
      const ticketCount = ticketsForLocationDay(locationId, dayIndex, utcDayOfWeek);
      const locationSalt = Number(locationId.replace("LOC-", "")) || 1;

      for (let i = 0; i < ticketCount; i += 1) {
        const basket =
          TICKET_BASKETS[(dayIndex * 11 + i * 3 + locationSalt) % TICKET_BASKETS.length]!;
        const serviceBlock = i < ticketCount * 0.45 ? 0 : i < ticketCount * 0.9 ? 1 : 2;
        const hour =
          serviceBlock === 0 ? 11 + (i % 4) : serviceBlock === 1 ? 17 + (i % 5) : 21 + (i % 2);
        const minute = (i * 7 + locationSalt) % 60;

        sales.push({
          id: `TXN-2026-${txn}`,
          locationId,
          itemId: basket.itemId,
          quantity: 1,
          totalPrice: {
            USD: basket.totalUSD,
            COP: basket.totalCOP,
          },
          paymentMethod: PAYMENT_METHODS[(dayIndex + i + locationSalt) % PAYMENT_METHODS.length]!,
          timestamp: new Date(
            `${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00Z`,
          ),
          waiterName: WAITERS[(dayIndex + i + locationSalt) % WAITERS.length]!,
        });
        txn += 1;
      }
    }

    dayIndex += 1;
  }

  return sales;
}

function buildTwoWeekSampleWaste(): WasteRecord[] {
  const waste: WasteRecord[] = [];
  const start = new Date(`${SAMPLE_DATA_PERIOD.start}T00:00:00.000Z`);
  const end = new Date(`${SAMPLE_DATA_PERIOD.end}T00:00:00.000Z`);
  let id = 1;
  let dayIndex = 0;
  const locations = SAMPLE_OPERATIONS_LOCATIONS;

  for (
    let cursor = new Date(start);
    cursor.getTime() <= end.getTime();
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  ) {
    const day = cursor.toISOString().slice(0, 10);
    // Rotate through the network so every site shows some waste over the window.
    const eventsToday = 4 + (dayIndex % 3);

    for (let e = 0; e < eventsToday; e += 1) {
      const location = locations[(dayIndex * 3 + e) % locations.length]!;
      const item =
        SAMPLE_MENU_ITEMS[(dayIndex + e) % SAMPLE_MENU_ITEMS.length] ?? SAMPLE_MENU_ITEMS[0]!;
      const quantity = 1 + ((dayIndex + e) % 3);
      const reason: WasteReason =
        (dayIndex + e) % 5 === 0
          ? "Expired"
          : (dayIndex + e) % 5 === 2
            ? "Cooking error"
            : (dayIndex + e) % 5 === 3
              ? "Customer return"
              : "Damage";

      waste.push({
        id: `WASTE-${String(id).padStart(3, "0")}`,
        locationId: location.id,
        itemId: item.id,
        quantity,
        reason,
        cost: {
          USD: Number((item.ingredientCost.USD * quantity).toFixed(2)),
          COP: item.ingredientCost.COP * quantity,
        },
        timestamp: new Date(`${day}T${String(14 + (e % 6)).padStart(2, "0")}:00:00Z`),
        reportedBy: WAITERS[(dayIndex + e) % WAITERS.length]!,
      });
      id += 1;
    }

    dayIndex += 1;
  }

  return waste;
}

export const SAMPLE_SALES: SaleTransaction[] = buildTwoWeekSampleSales();
export const SAMPLE_WASTE: WasteRecord[] = buildTwoWeekSampleWaste();

export function latestSampleSaleDateIso(): string {
  let latest: string = SAMPLE_DATA_PERIOD.start;
  for (const sale of SAMPLE_SALES) {
    const day = sale.timestamp.toISOString().slice(0, 10);
    if (day > latest) {
      latest = day;
    }
  }
  return latest;
}

export function sampleSaleDatesIso(): string[] {
  const days = new Set<string>();
  for (const sale of SAMPLE_SALES) {
    days.add(sale.timestamp.toISOString().slice(0, 10));
  }
  return Array.from(days).sort();
}
