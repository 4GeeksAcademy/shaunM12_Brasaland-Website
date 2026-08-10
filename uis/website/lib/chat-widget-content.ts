import type { SupportedLanguage } from "@/lib/home-content";

export interface ChatWidgetCopy {
  fabLabel: string;
  openLabel: string;
  closeLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  placeholder: string;
  sendLabel: string;
  stopLabel: string;
  clearLabel: string;
  stoppedMessage: string;
  thinkingLabel: string;
  emptyHint: string;
  inputHint: string;
  starterPrompts: string[];
  rateLimitMessage: string;
  errorMessage: string;
}

export const chatWidgetCopy: Record<SupportedLanguage, ChatWidgetCopy> = {
  en: {
    fabLabel: "Need help?",
    openLabel: "Open website assistant chat",
    closeLabel: "Close chat",
    eyebrow: "Guest assistant",
    title: "Ask Brasaland",
    subtitle: "Menu, hours, Brasa Points, and allergens",
    placeholder: "Ask about hours, menu, or pickup…",
    sendLabel: "Send message",
    stopLabel: "Stop response",
    clearLabel: "New chat",
    stoppedMessage: "Response stopped.",
    thinkingLabel: "Assistant is typing",
    emptyHint: "Hi — I can help with menu items, restaurant hours, Brasa Points, and allergen questions.",
    inputHint: "Enter to send · Shift+Enter for a new line",
    starterPrompts: [
      "What are the hours at Miami Beach?",
      "Does the Tropical Salad contain nuts?",
      "How do Brasa Points work?",
    ],
    rateLimitMessage: "Too many messages — please wait a minute and try again.",
    errorMessage: "Something went wrong. Please try again shortly.",
  },
  es: {
    fabLabel: "¿Necesitas ayuda?",
    openLabel: "Abrir chat del asistente web",
    closeLabel: "Cerrar chat",
    eyebrow: "Asistente invitado",
    title: "Pregunta a Brasaland",
    subtitle: "Menu, horarios, Brasa Points y alergenos",
    placeholder: "Pregunta por horarios, menu o pickup…",
    sendLabel: "Enviar mensaje",
    stopLabel: "Detener respuesta",
    clearLabel: "Nuevo chat",
    stoppedMessage: "Respuesta detenida.",
    thinkingLabel: "El asistente esta escribiendo",
    emptyHint: "Hola — puedo ayudarte con el menu, horarios, Brasa Points y preguntas de alergenos.",
    inputHint: "Enter para enviar · Shift+Enter para nueva linea",
    starterPrompts: [
      "¿Cuales son los horarios en Miami Beach?",
      "¿La Ensalada Tropical tiene nueces?",
      "¿Como funcionan los Brasa Points?",
    ],
    rateLimitMessage: "Demasiados mensajes — espera un minuto e intenta de nuevo.",
    errorMessage: "Algo salio mal. Intenta de nuevo en un momento.",
  },
};
