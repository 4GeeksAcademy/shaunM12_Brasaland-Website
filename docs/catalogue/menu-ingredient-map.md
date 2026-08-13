# Menu → inventory SKU map

Canonical link between public menu items (`uis/website/lib/brasaland-menu.ts`) and
active catalogue rows in `services/api/seeds/inventory_data.py`.

**Use for:** customer KB authoring, allergen/dietary docs (D4), eval fixtures (D6/D21),
and mock ordering. English names are canonical; Spanish names match the ES menu locale.

**Rules**

- Every row maps to at least one **active** SKU.
- Alcohol (`BRS-BEV-016`–`026`) earns **no Brasa Points** (D18).
- Inactive SKUs (wings, flank, octopus, crab, catfish, malta, tamarind, cola, legacy cup lid) are **not** on this menu.
- Context-11 core six SKUs remain frozen for evaluator demo stock (`BRS-BEEF-001` net **50 kg** at location 1).

---

## Flagship dish aliases (~20)

Guest queries and eval rows may use informal names. Map them to the EN canonical name.

| Alias (EN / ES) | Canonical EN name |
|-----------------|-------------------|
| Brisket, Brisket de la Casa | House Brisket |
| BBQ ribs, Costillas BBQ | BBQ Pork Ribs |
| Baby back ribs, Baby Back Ribs Ahumadas | Smoked Baby Back Ribs |
| Pollo a la Brasa, grilled chicken | Chicken a la Brasa |
| Picanha, Punta de anca | Grilled Picanha |
| Skirt steak, Entraña | Marinated Skirt Steak |
| Short rib, Short Rib Braseado | Braised Short Rib |
| Mixed grill, Parrillada Mixta | Mixed Grill Platter |
| Shrimp ceviche, Ceviche de Camaron | Shrimp Ceviche |
| Mixed ceviche, Ceviche Mixto de la Costa | Coastal Mixed Ceviche |
| Red snapper, Pargo Rojo | Griddled Red Snapper |
| Tropical salad, Ensalada Tropical | Tropical Salad |
| Corn arepa, Arepa de Maiz | House Corn Arepa |
| Coconut limeade, Limonada de Coco | Coconut Limeade |
| House lager, Lager de la Casa | House Lager |
| Michelada | Michelada |
| Chimichurri (sauce) | Chimichurri |
| Brasaland BBQ (sauce) | Brasaland BBQ |

---

## Full map

`loyalty` = eligible for Brasa Points unless noted.

### Starters / Entradas

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| Yuca Fries with Garlic Aioli | Yuca Frita con Alioli | `BRS-PROD-001`, `BRS-SAUCE-018`, `BRS-SAUCE-007` | |
| Patacones with Hogao and Guacamole | Patacones con Hogao y Guacamole | `BRS-PROD-011`, `BRS-SAUCE-006`, `BRS-SAUCE-010`, `BRS-PROD-003` | |
| Crispy Pork Belly Bites | Chicharron Crocante | `BRS-PORK-004`, `BRS-SAUCE-008`, `BRS-PROD-006` | |
| Garlic Calamari | Calamares al Ajillo | `BRS-SQD-001`, `BRS-SAUCE-015`, `BRS-PROD-018` | shellfish |
| Shrimp Ceviche | Ceviche de Camaron | `BRS-SHR-001`, `BRS-SAUCE-014`, `BRS-PROD-002`, `BRS-PROD-009`, `BRS-PROD-003`, `BRS-PROD-006` | shellfish |
| Grilled Chorizo | Chorizo a la Parrilla | `BRS-CHOR-001`, `BRS-SAUCE-003`, `BRS-PROD-007` | |
| Morcilla with Lime | Morcilla con Limon | `BRS-PORK-003`, `BRS-PROD-003`, `BRS-PROD-006` | |

### From the Grill / Parrilla Brasaland

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| House Brisket | Brisket de la Casa | `BRS-BEEF-001`, `BRS-SAUCE-001`, `BRS-SAUCE-002` | flagship allergen dish |
| BBQ Pork Ribs | Costillas BBQ | `BRS-PORK-001`, `BRS-SAUCE-005`, `BRS-PROD-001` | soy (sauce) |
| Smoked Baby Back Ribs | Baby Back Ribs Ahumadas | `BRS-PORK-002`, `BRS-SAUCE-002`, `BRS-SAUCE-008` | |
| Chicken a la Brasa | Pollo a la Brasa | `BRS-CHKN-001`, `BRS-SAUCE-004` | flagship allergen dish |
| Grilled Picanha | Picanha a la Parrilla | `BRS-BEEF-004`, `BRS-SAUCE-008` | |
| Marinated Skirt Steak | Entrana Marinada | `BRS-BEEF-005`, `BRS-SAUCE-001`, `BRS-PROD-019` | |
| Braised Short Rib | Short Rib Braseado | `BRS-BEEF-002`, `BRS-SAUCE-002`, `BRS-PROD-005` | |
| Mixed Grill Platter | Parrillada Mixta | `BRS-CHOR-001`, `BRS-PORK-003`, `BRS-CHKN-001`, `BRS-PORK-004`, `BRS-PROD-007`, `BRS-SAUCE-003` | |

### Chef Specials / Especiales del Chef

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| Grilled Beef Tenderloin | Lomo Fino a la Parrilla | `BRS-BEEF-008`, `BRS-SAUCE-001`, `BRS-PROD-005` | |
| Braised Lamb Shoulder | Cordero Braseado | `BRS-LAMB-001`, `BRS-SAUCE-009`, `BRS-PROD-002` | |
| Grilled Turkey Thigh | Pavo a la Parrilla | `BRS-CHKN-003`, `BRS-SAUCE-004`, `BRS-PROD-003` | |
| Seared Duck Breast | Pechuga de Pato Sellada | `BRS-DUCK-001`, `BRS-SAUCE-008`, `BRS-PROD-004` | |

### Coastal Seafood / Del Mar

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| Griddled Red Snapper | Pargo Rojo a la Plancha | `BRS-FISH-001`, `BRS-SAUCE-016`, `BRS-PROD-004` | fish |
| Mahi-Mahi al Mojo | Mahi-Mahi al Mojo | `BRS-FISH-003`, `BRS-SAUCE-012`, `BRS-PROD-009`, `BRS-PROD-002` | fish |
| Tilapia Criolla | Tilapia Criolla | `BRS-FISH-002`, `BRS-SAUCE-006`, `BRS-PROD-003` | fish |
| Garlic Shrimp | Camarones al Ajillo | `BRS-SHR-001`, `BRS-SAUCE-015`, `BRS-PROD-019`, `BRS-PROD-006` | shellfish |
| Coastal Mixed Ceviche | Ceviche Mixto de la Costa | `BRS-FISH-004`, `BRS-SAUCE-014`, `BRS-PROD-015`, `BRS-PROD-003`, `BRS-PROD-006` | fish |
| Scallops and Clams Skillet | Vieiras y Almejas al Sarten | `BRS-SCALL-001`, `BRS-SHELL-001`, `BRS-SAUCE-015`, `BRS-PROD-003` | shellfish |
| Seafood Grill | Parrillada de Mariscos | `BRS-SHR-001`, `BRS-SCALL-001`, `BRS-SHELL-001`, `BRS-SEA-001`, `BRS-SAUCE-016` | shellfish |

### Premium Seafood / Mar Premium

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| Griddled Salmon | Salmon a la Plancha | `BRS-FISH-006`, `BRS-SAUCE-016`, `BRS-PROD-008` | fish |
| Grouper with Hogao | Cherna al Hogao | `BRS-FISH-005`, `BRS-SAUCE-006`, `BRS-PROD-003`, `BRS-PROD-006` | fish |
| Seared Tuna Steak | Atun Sellado | `BRS-FISH-008`, `BRS-SAUCE-011`, `BRS-PROD-019` | fish |
| Garlic Langoustines | Langostinos al Ajillo | `BRS-SHR-003`, `BRS-SAUCE-015`, `BRS-PROD-006` | shellfish |
| Conch in Criolla Sauce | Caracol de Mar en Salsa Criolla | `BRS-CONCH-001`, `BRS-PROD-009`, `BRS-PROD-002`, `BRS-PROD-003`, `BRS-PROD-006` | shellfish |

### Arepas and Bowls / Arepas y Bowls

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| Beef Arepa | Arepa con Carne Molida | `BRS-PROD-007`, `BRS-BEEF-003`, `BRS-SAUCE-006`, `BRS-PROD-008` | |
| Chorizo Arepa | Arepa de Chorizo | `BRS-PROD-007`, `BRS-CHOR-001`, `BRS-SAUCE-008`, `BRS-SAUCE-013` | |
| Chicken and Avocado Arepa | Arepa de Pollo y Aguacate | `BRS-PROD-007`, `BRS-CHKN-001`, `BRS-PROD-008`, `BRS-SAUCE-018` | |
| Chicken and Bean Bowl | Bowl de Pollo y Frijoles | `BRS-CHKN-001`, `BRS-PROD-013`, `BRS-PROD-008`, `BRS-PROD-009`, `BRS-PROD-004` | |
| Coastal Shrimp Bowl | Bowl Costeno de Camaron | `BRS-SHR-001`, `BRS-PROD-008`, `BRS-PROD-009`, `BRS-PROD-003`, `BRS-PROD-011` | shellfish |
| Picanha Bowl | Bowl de Picanha | `BRS-BEEF-004`, `BRS-PROD-005`, `BRS-PROD-002`, `BRS-PROD-009`, `BRS-SAUCE-008` | |

### Sides / Acompanamientos

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| House Corn Arepa | Arepa de Maiz | `BRS-PROD-007` | dairy/egg in prep |
| Yuca Fries | Yuca Frita | `BRS-PROD-001` | |
| Patacones | Patacones | `BRS-PROD-011` | |
| Sweet Plantain | Platano Maduro | `BRS-PROD-004` | |
| Brasaland Potatoes | Papas de la Casa | `BRS-PROD-005` | |
| Black Beans | Frijoles Negros | `BRS-PROD-013` | |
| Fresh Avocado | Aguacate Fresco | `BRS-PROD-008`, `BRS-PROD-006` | |
| Tropical Salad | Ensalada Tropical | `BRS-PROD-021`, `BRS-PROD-022`, `BRS-PROD-023`, `BRS-PROD-006`, `BRS-SAUCE-025`, `BRS-SAUCE-033` | **nuts + dairy** (flagship) |

### Drinks / Bebidas (non-alcohol)

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| Coconut Limeade | Limonada de Coco | `BRS-BEV-007`, `BRS-SAUCE-036`, `BRS-PROD-006` | uses coconut milk SKU |
| Passion Fruit Juice | Jugo de Maracuya | `BRS-BEV-001` | |
| Mango Agua Fresca | Mango Agua Fresca | `BRS-BEV-012` | |
| Aguapanela | Aguapanela | `BRS-BEV-006`, `BRS-PROD-014` | |
| Horchata | Horchata | `BRS-BEV-010` | |
| Lime Sweet Tea | Te Helado con Limon | `BRS-BEV-013`, `BRS-PROD-006` | |
| Colombian Coffee | Cafe Colombiano | `BRS-BEV-002` | |

### Beer / Cerveza

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| House Lager | Lager de la Casa | `BRS-BEV-016` | **no loyalty points** |
| Pale Ale | Pale Ale | `BRS-BEV-017` | **no loyalty points** |
| Colombian Lager | Lager Colombiana | `BRS-BEV-018` | **no loyalty points** |
| Wheat Beer | Cerveza de Trigo | `BRS-BEV-019` | **no loyalty points** |

### Wine / Vino

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| House Red | Tinto de la Casa | `BRS-BEV-020` | **no loyalty points** |
| House White | Blanco de la Casa | `BRS-BEV-021` | **no loyalty points** |
| Rosé | Rosado | `BRS-BEV-022` | **no loyalty points** |
| Malbec | Malbec | `BRS-BEV-023` | **no loyalty points** |

### Cocktails / Cocteles

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| Brasaland Mojito | Mojito Brasaland | `BRS-BEV-024` | **no loyalty points** |
| Margarita | Margarita | `BRS-BEV-025` | **no loyalty points** |
| Paloma | Paloma | `BRS-BEV-026` | **no loyalty points** |
| Michelada | Michelada | `BRS-BEV-016`, `BRS-BEV-014`, `BRS-PROD-006` | **no loyalty points** |

### House Sauces / Salsas de la Casa

| EN name | ES name | Primary SKUs | Notes |
|---------|---------|--------------|-------|
| Chimichurri | Chimichurri | `BRS-SAUCE-001` | soy/sulfites in some batches |
| House Aji | Aji de la Casa | `BRS-SAUCE-003` | |
| Brasaland BBQ | Salsa BBQ Brasaland | `BRS-SAUCE-002` | soy |
| Mojo Verde | Mojo Verde | `BRS-SAUCE-016` | |
| Tartar Sauce | Tartara | `BRS-SAUCE-019` | |
| Coconut Shrimp Dip | Dip de Camaron Coco | `BRS-SAUCE-017` | shellfish |

---

## Packaging touchpoints (not on public menu)

Mock pickup and takeaway flows may decrement:

| Use | SKU |
|-----|-----|
| Default takeaway box | `BRS-PKG-001` |
| Salad bowl | `BRS-PKG-019` |
| Drink cups / lids | `BRS-PKG-006`–`008` |
| Sauce cups | `BRS-PKG-004`, `BRS-PKG-005` |

---

## Maintenance

When adding a menu item:

1. Add active SKU(s) to `inventory_data.py` if needed.
2. Add EN/ES rows to `brasaland-menu.ts`.
3. Add a row to this file.
4. Reseed: `npm run api:inventory-seed`.
5. Update customer KB allergen topic if the dish is flagship (~20) or high-risk.
