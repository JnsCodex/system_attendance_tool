/** Sistema de diseño propio -- ver documentacion/INFORME_ARQUITECTURA.md
 * para la justificación de cada decisión de color/tipografía. Inspirado en
 * Linear/Notion/Stripe: superficie clara y neutra, un solo acento vívido,
 * jerarquía tipográfica marcada, nada de colores "de plantilla". */
export default {
  content: ["./index.html", "./src/**/*.{js,html}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        tinta: {
          950: "#0B0E14",
          900: "#12151C",
          800: "#1B1F2A",
          700: "#2A2F3D",
          600: "#454C5E",
          400: "#8890A3",
          200: "#D6DAE3",
          100: "#EDEFF3",
          50: "#F7F8FA",
        },
        acento: {
          700: "#4038C7",
          600: "#5B5FEF",
          500: "#6F73F2",
          200: "#DEE0FD",
          100: "#EEEFFE",
        },
        exito: { 600: "#1E8E5A", 100: "#E4F5EC" },
        alerta: { 600: "#C2410C", 100: "#FDECE3" },
        peligro: { 600: "#DC2626", 100: "#FDE8E8" },
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "Segoe UI", "Helvetica", "Arial", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      borderRadius: { xl2: "1rem" },
      boxShadow: {
        panel: "0 1px 2px rgba(11,14,20,0.04), 0 8px 24px rgba(11,14,20,0.06)",
      },
      transitionTimingFunction: {
        suave: "cubic-bezier(0.4, 0, 0.2, 1)",
      },
    },
  },
  plugins: [],
};
