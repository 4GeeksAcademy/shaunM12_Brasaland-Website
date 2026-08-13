import type { SupportedLanguage } from "@/lib/home-content";

export interface PickupContent {
  navPickup: string;
  addToCart: string;
  addedToCart: string;
  cartBarLabel: string;
  cartBarEmpty: string;
  cartBarCheckout: string;
  cartBarClear: string;
  cartTitle: string;
  cartEmptyTitle: string;
  cartEmptyBody: string;
  cartBrowseMenu: string;
  cartRemove: string;
  cartClear: string;
  cartQuantity: string;
  cartSubtotalNote: string;
  cartProceedCheckout: string;
  checkoutTitle: string;
  checkoutMockNotice: string;
  checkoutName: string;
  checkoutEmail: string;
  checkoutPhone: string;
  checkoutLocation: string;
  checkoutLocationPlaceholder: string;
  checkoutNotes: string;
  checkoutNotesPlaceholder: string;
  checkoutSubmit: string;
  checkoutBackCart: string;
  confirmTitle: string;
  confirmBody: string;
  confirmOrderId: string;
  confirmPickupAt: string;
  confirmItems: string;
  confirmMockReminder: string;
  confirmBackMenu: string;
  confirmNewOrder: string;
}

export const pickupContent: Record<SupportedLanguage, PickupContent> = {
  en: {
    navPickup: "Pickup order",
    addToCart: "Add",
    addedToCart: "Added",
    cartBarLabel: "Mock pickup cart",
    cartBarEmpty: "Browse the menu to build a demo pickup order.",
    cartBarCheckout: "Review cart",
    cartBarClear: "Clear cart",
    cartTitle: "Your pickup cart",
    cartEmptyTitle: "Your cart is empty",
    cartEmptyBody:
      "Add items from the menu to try Brasaland's mock pickup flow on this website.",
    cartBrowseMenu: "Browse menu",
    cartRemove: "Remove",
    cartClear: "Clear cart",
    cartQuantity: "Qty",
    cartSubtotalNote:
      "Demo only — prices are shown for reference. No payment is processed.",
    cartProceedCheckout: "Continue to checkout",
    checkoutTitle: "Mock pickup checkout",
    checkoutMockNotice:
      "This is a demonstration pickup flow for the Brasaland website project — not a live POS order at the register.",
    checkoutName: "Guest name",
    checkoutEmail: "Email",
    checkoutPhone: "Phone (optional)",
    checkoutLocation: "Pickup location",
    checkoutLocationPlaceholder: "Select a restaurant",
    checkoutNotes: "Order notes (optional)",
    checkoutNotesPlaceholder: "Allergies, timing, or special requests",
    checkoutSubmit: "Place mock pickup order",
    checkoutBackCart: "Back to cart",
    confirmTitle: "Mock order received",
    confirmBody:
      "Thanks! Your demonstration pickup order was recorded on this website.",
    confirmOrderId: "Demo order #",
    confirmPickupAt: "Pickup location",
    confirmItems: "Items",
    confirmMockReminder:
      "No payment was charged and kitchen staff were not notified — this is a website demo only.",
    confirmBackMenu: "Back to menu",
    confirmNewOrder: "Start another order",
  },
  es: {
    navPickup: "Pedido pickup",
    addToCart: "Agregar",
    addedToCart: "Agregado",
    cartBarLabel: "Carrito pickup demo",
    cartBarEmpty: "Explora el menu para armar un pedido pickup de demostracion.",
    cartBarCheckout: "Ver carrito",
    cartBarClear: "Vaciar carrito",
    cartTitle: "Tu carrito pickup",
    cartEmptyTitle: "Tu carrito esta vacio",
    cartEmptyBody:
      "Agrega platos del menu para probar el flujo mock de pickup en este sitio.",
    cartBrowseMenu: "Ver menu",
    cartRemove: "Quitar",
    cartClear: "Vaciar carrito",
    cartQuantity: "Cant.",
    cartSubtotalNote:
      "Solo demo — precios de referencia. No se procesa ningun pago.",
    cartProceedCheckout: "Continuar al checkout",
    checkoutTitle: "Checkout pickup demo",
    checkoutMockNotice:
      "Este es un flujo de demostracion para el proyecto web de Brasaland — no es un pedido POS en caja.",
    checkoutName: "Nombre",
    checkoutEmail: "Correo",
    checkoutPhone: "Telefono (opcional)",
    checkoutLocation: "Sede de recogida",
    checkoutLocationPlaceholder: "Elige un restaurante",
    checkoutNotes: "Notas (opcional)",
    checkoutNotesPlaceholder: "Alergias, horario o pedidos especiales",
    checkoutSubmit: "Confirmar pedido mock",
    checkoutBackCart: "Volver al carrito",
    confirmTitle: "Pedido demo recibido",
    confirmBody: "Gracias — tu pedido pickup de demostracion quedo registrado en el sitio.",
    confirmOrderId: "Pedido demo #",
    confirmPickupAt: "Recoger en",
    confirmItems: "Platos",
    confirmMockReminder:
      "No se cobro pago y la cocina no fue notificada — solo es una demo del sitio web.",
    confirmBackMenu: "Volver al menu",
    confirmNewOrder: "Nuevo pedido",
  },
};
