import type { SupportedLanguage } from "@/lib/home-content";

export interface RegisterContent {
  languageSelector: string;
  formTitle: string;
  formSubtitle: string;
  orderNotice: string;
  orderNoticePickupLink: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  phoneHelp: string;
  countryLabel: string;
  countryPlaceholder: string;
  favoriteLocationLabel: string;
  favoriteLocationPlaceholder: string;
  favoriteLocationHelp: string;
  discoveryLabel: string;
  discoveryOptionalLabel: string;
  discoveryPlaceholder: string;
  discoverySocial: string;
  discoveryRecommendation: string;
  discoveryWalkedBy: string;
  discoveryInternetSearch: string;
  discoveryOther: string;
  dobLabel: string;
  dobHelp: string;
  dobMonthLabel: string;
  dobMonthPlaceholder: string;
  dobDayLabel: string;
  dobDayPlaceholder: string;
  dobYearLabel: string;
  dobYearPlaceholder: string;
  dietaryLegend: string;
  dietaryHelp: string;
  dietaryNone: string;
  dietaryVegetarian: string;
  dietaryGlutenFree: string;
  dietaryOther: string;
  consentLegend: string;
  acceptTermsLabel: string;
  emailOffersLabel: string;
  submitButton: string;
  clearButton: string;
  backButton: string;
  errorSummary: string;
  successTitle: string;
  successBody: string;
  successHomeLink: string;
  duplicateError: string;
  rateLimitError: string;
  networkError: string;
  unknownError: string;
  submittingLabel: string;
}

export const registerContent: Record<SupportedLanguage, RegisterContent> = {
  en: {
    languageSelector: "Language selector",
    formTitle: "Join Brasa Points",
    formSubtitle:
      "Complete the form to create your digital loyalty profile and start earning points at any Brasaland location.",
    orderNotice:
      "Want to place an order? Use Pickup on this website or call your favorite location. Delivery and the mobile app are coming soon.",
    orderNoticePickupLink: "Go to Pickup",
    fullNameLabel: "Full name",
    fullNamePlaceholder: "Jane Doe",
    emailLabel: "Email",
    emailPlaceholder: "name@email.com",
    phoneLabel: "Phone number",
    phonePlaceholder: "300 123 4567",
    phoneHelp: "Select your country first. We add the country code for you.",
    countryLabel: "Country",
    countryPlaceholder: "Select your country",
    favoriteLocationLabel: "Favorite Brasaland location",
    favoriteLocationPlaceholder: "Select your favorite location",
    favoriteLocationHelp: "Choose the Brasaland restaurant you visit most often.",
    discoveryLabel: "How did you find us?",
    discoveryOptionalLabel: "Optional",
    discoveryPlaceholder: "Select one (optional)",
    discoverySocial: "Social media",
    discoveryRecommendation: "Recommendation",
    discoveryWalkedBy: "Walked by",
    discoveryInternetSearch: "Internet search",
    discoveryOther: "Other",
    dobLabel: "Date of birth",
    dobHelp: "Choose month, year, and day. All three stay visible while you pick.",
    dobMonthLabel: "Month",
    dobMonthPlaceholder: "Month",
    dobDayLabel: "Day",
    dobDayPlaceholder: "Day",
    dobYearLabel: "Year",
    dobYearPlaceholder: "Year",
    dietaryLegend: "Dietary preferences",
    dietaryHelp: "Select all that apply.",
    dietaryNone: "No restrictions",
    dietaryVegetarian: "Vegetarian",
    dietaryGlutenFree: "Gluten-free",
    dietaryOther: "Other",
    consentLegend: "Consent",
    acceptTermsLabel: "I accept program terms",
    emailOffersLabel: "I want to receive offers via email",
    submitButton: "Submit registration",
    clearButton: "Clear form",
    backButton: "Back to home",
    errorSummary: "Please correct the highlighted fields before submitting.",
    successTitle: "Welcome to Brasa Points!",
    successBody:
      "You're enrolled in Brasa Points. Start earning on your next visit at any of our 14 locations.",
    successHomeLink: "Explore Brasa Points benefits",
    duplicateError:
      "This email is already registered for Brasa Points. Sign in at the restaurant or contact hello@brasaland.com for help.",
    rateLimitError: "Too many registration attempts. Please try again later.",
    networkError:
      "We couldn't reach the registration service. Check your connection and try again.",
    unknownError: "Registration failed. Please try again.",
    submittingLabel: "Submitting…",
  },
  es: {
    languageSelector: "Selector de idioma",
    formTitle: "Únete a Brasa Points",
    formSubtitle:
      "Completa el formulario para crear tu perfil digital de fidelización y comenzar a ganar puntos en cualquier sede de Brasaland.",
    orderNotice:
      "¿Quieres hacer un pedido? Usa Pickup en este sitio web o llama a tu sede favorita. Delivery y la app móvil llegan pronto.",
    orderNoticePickupLink: "Ir a Pickup",
    fullNameLabel: "Nombre completo",
    fullNamePlaceholder: "Nombre y apellido",
    emailLabel: "Correo electrónico",
    emailPlaceholder: "nombre@correo.com",
    phoneLabel: "Número de teléfono",
    phonePlaceholder: "300 123 4567",
    phoneHelp: "Selecciona tu país primero. Nosotros agregamos el código del país.",
    countryLabel: "País",
    countryPlaceholder: "Selecciona tu país",
    favoriteLocationLabel: "Sede Brasaland favorita",
    favoriteLocationPlaceholder: "Selecciona tu sede favorita",
    favoriteLocationHelp: "Elige el restaurante Brasaland que visitas con más frecuencia.",
    discoveryLabel: "¿Cómo nos conociste?",
    discoveryOptionalLabel: "Opcional",
    discoveryPlaceholder: "Selecciona una opción (opcional)",
    discoverySocial: "Redes sociales",
    discoveryRecommendation: "Recomendación",
    discoveryWalkedBy: "Paso por el local",
    discoveryInternetSearch: "Búsqueda en internet",
    discoveryOther: "Otro",
    dobLabel: "Fecha de nacimiento",
    dobHelp: "Elige mes, año y día. Los tres campos permanecen visibles mientras seleccionas.",
    dobMonthLabel: "Mes",
    dobMonthPlaceholder: "Mes",
    dobDayLabel: "Día",
    dobDayPlaceholder: "Día",
    dobYearLabel: "Año",
    dobYearPlaceholder: "Año",
    dietaryLegend: "Preferencias alimentarias",
    dietaryHelp: "Selecciona todas las que apliquen.",
    dietaryNone: "Sin restricciones",
    dietaryVegetarian: "Vegetariano",
    dietaryGlutenFree: "Sin gluten",
    dietaryOther: "Otro",
    consentLegend: "Consentimiento",
    acceptTermsLabel: "Acepto los términos del programa",
    emailOffersLabel: "Quiero recibir ofertas por correo",
    submitButton: "Enviar registro",
    clearButton: "Limpiar formulario",
    backButton: "Volver al inicio",
    errorSummary: "Corrige los campos resaltados antes de enviar.",
    successTitle: "¡Bienvenido a Brasa Points!",
    successBody:
      "Ya estás inscrito en Brasa Points. Empieza a acumular puntos en tu próxima visita a cualquiera de nuestras 14 sedes.",
    successHomeLink: "Ver beneficios de Brasa Points",
    duplicateError:
      "Este correo ya está registrado en Brasa Points. Visita el restaurante o escribe a hello@brasaland.com para obtener ayuda.",
    rateLimitError: "Demasiados intentos de registro. Inténtalo de nuevo más tarde.",
    networkError:
      "No pudimos conectar con el servicio de registro. Revisa tu conexión e inténtalo otra vez.",
    unknownError: "El registro falló. Inténtalo de nuevo.",
    submittingLabel: "Enviando…",
  },
};

export { REGISTER_LANGUAGE_STORAGE_KEY } from "@/lib/language";

export const COUNTRY_OPTIONS = [
  { value: "Colombia" as const, label: { en: "Colombia", es: "Colombia" } },
  {
    value: "United States" as const,
    label: { en: "United States", es: "Estados Unidos" },
  },
];

export const DISCOVERY_CHANNEL_OPTIONS = [
  { value: "Social media" as const, labelKey: "discoverySocial" as const },
  { value: "Recommendation" as const, labelKey: "discoveryRecommendation" as const },
  { value: "Walked by" as const, labelKey: "discoveryWalkedBy" as const },
  { value: "Internet search" as const, labelKey: "discoveryInternetSearch" as const },
  { value: "Other" as const, labelKey: "discoveryOther" as const },
];

export const DIETARY_OPTIONS = [
  { value: "No restrictions" as const, labelKey: "dietaryNone" as const },
  { value: "Vegetarian" as const, labelKey: "dietaryVegetarian" as const },
  { value: "Gluten-free" as const, labelKey: "dietaryGlutenFree" as const },
  { value: "Other" as const, labelKey: "dietaryOther" as const },
];
