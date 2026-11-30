/**
 * ============================================================================
 * PORTAL MACROECONÓMICO COLOMBIA · INTELIGENCIA ECONÓMICA (IEVV)
 * Autor: Víctor Vásquez
 * Archivo: js/portals.js
 * Descripción: Configuración centralizada de enlaces externos, estructura del
 *              menú lateral izquierdo escalable y definición de secciones.
 * ============================================================================
 */

const PORTAL_CONFIG = {
  /** Enlace oficial de retorno al Centro de Portales Económicos */
  hubUrl: "https://rotciv2008.github.io/IEconomics/",
  hubLabel: "Centro de Portales Económicos",

  /** Rutas relativas a los archivos de datos (compatibles con GitHub Pages) */
  paths: {
    excelFile: "data/PIBGastoConstantes.xlsx",
    conceptTextFile: "data/entendiendo-el-pib.txt",
    commentsTextFile: "data/comentarios-pib.txt"
  },

  /**
   * Estructura escalable del menú lateral izquierdo.
   * Permite incorporar nuevos módulos macroeconómicos (Inflación, Mercado Laboral,
   * Tasas de Interés, Balanza de Pagos) sin alterar el motor de navegación.
   */
  menuModules: [
    {
      id: "modulo-pib",
      title: "PIB",
      icon: "📊",
      expandedByDefault: true,
      items: [
        {
          id: "entendiendo-pib",
          label: "Entendiendo el PIB",
          categoryLabel: "Marco Conceptual · Producto Interno Bruto",
          type: "concept",
          isParentItem: true
        },
        {
          id: "pib-real-gasto-general",
          label: "PIB Real Gasto",
          categoryLabel: "PIB Real Anual · Enfoque del Gasto",
          type: "section",
          isParentItem: true
        },
        {
          id: "pib-anual-cuentas-nacionales",
          label: "PIB REAL Anual - Gasto - Clasificación Cuentas Nacionales",
          categoryLabel: "PIB Real Anual · Cuentas Nacionales",
          type: "section",
          isSubItem: true
        },
        {
          id: "pib-anual-hogares-finalidad",
          label: "PIB REAL Anual - Gasto - consumo final de los hogares por finalidad",
          categoryLabel: "PIB Real Anual · Consumo Hogares por Finalidad",
          type: "section",
          isSubItem: true
        },
        {
          id: "pib-anual-hogares-durabilidad",
          label: "PIB REAL Anual - Gasto - consumo final de los hogares por Durabilidad",
          categoryLabel: "PIB Real Anual · Consumo Hogares por Durabilidad",
          type: "section",
          isSubItem: true
        },
        {
          id: "pib-anual-fbkf-activo",
          label: "PIB REAL Anual - Gasto - Formación bruta de capital fijo - Tipo de activo",
          categoryLabel: "PIB Real Anual · Formación Bruta de Capital Fijo",
          type: "section",
          isSubItem: true
        },
        {
          id: "pib-anual-comercio-exterior",
          label: "PIB REAL Anual - Gasto - Comercio exterior - Bienes y servicios",
          categoryLabel: "PIB Real Anual · Comercio Exterior",
          type: "section",
          isSubItem: true
        },
        {
          id: "divider-trimestral",
          type: "divider",
          label: "PIB REAL Trimestral"
        },
        {
          id: "pib-trimestral-cop",
          label: "PIB REAL Trimestral COP$",
          categoryLabel: "PIB Real Trimestral · Datos Originales",
          type: "section",
          targetChartAnchor: "chart-trimestral-cop",
          isSubItem: true
        },
        {
          id: "pib-trimestral-crecimiento",
          label: "PIB REAL Trimestral tasa de crecimiento inter-anual %",
          categoryLabel: "PIB Real Trimestral · Tasa de Crecimiento Anual",
          type: "section",
          targetChartAnchor: "chart-trimestral-yoy",
          isSubItem: true
        }
      ]
    }
  ]
};