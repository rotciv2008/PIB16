/**
 * ============================================================================
 * PORTAL MACROECONÓMICO COLOMBIA · INTELIGENCIA ECONÓMICA (IEVV)
 * Autor: Víctor Vásquez
 * Archivo: js/app.js
 * Descripción: Controlador principal de la aplicación. Orquesta:
 *              1. Carga inicial de datos desde DataLoader
 *              2. Renderizado de encabezado fijo y tarjetas KPI superiores
 *              3. Ocultamiento automático del panel KPI al hacer scroll
 *              4. Navegación del menú lateral izquierdo escalable
 *              5. Renderizado de la pestaña conceptual "Entendiendo el PIB" y
 *                 todas las secciones gráficas (Anual 7.1–7.6 y Trimestral 8)
 * ============================================================================
 */

(function () {
  "use strict";

  /** Estado global de la aplicación */
  const AppState = {
    data: null,
    activeViewId: "entendiendo-pib"
  };

  /**
   * Formatea porcentajes con 2 decimales y signo explícito cuando corresponde.
   * @param {number|null} val - Valor porcentual.
   * @returns {string} Ejemplo: "0,49%" o "-1,75%".
   */
  function formatPct(val) {
    if (val === null || val === undefined || Number.isNaN(val)) return "N/D";
    return (
      new Intl.NumberFormat("es-CO", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(val) + "%"
    );
  }

  /**
   * Renderiza los metadatos oficiales (periodo de referencia y fecha de actualización)
   * y el recuadro superior compacto de tarjetas KPI (1x2 a la izquierda, 3x2 a la derecha).
   */
  function renderTopHeaderAndKpis(portalData) {
    const { meta, kpis } = portalData;

    // 1. Periodo de referencia (Cuadro 1, fila 8) y fecha de publicación (fila 28)
    document.getElementById("refPeriodValue").textContent = meta.referencePeriod || "2005 - 2026pr III";
    document.getElementById("updateDateValue").textContent = meta.updateDate || "DANE";

    // 2. Caja izquierda superior: PIB Tasas de crecimiento anual serie original (último trimestre)
    const cardCurrent = document.getElementById("kpiCardPibCurrent");
    const titleCurrent = document.getElementById("kpiPibCurrentTitle");
    const valCurrent = document.getElementById("kpiPibCurrentValue");
    const badgeCurrent = document.getElementById("kpiPibCurrentBadge");

    titleCurrent.textContent = `PIB Tasas de crecimiento anual serie original (${meta.lastQuarterLabel})`;
    valCurrent.textContent = formatPct(kpis.currentPibGrowth);

    // Regla 3.2: Fondo rojo suave si es menor al promedio de los 3 trimestres iguales anteriores; verde suave si es mayor
    cardCurrent.classList.remove("kpi-state-positive", "kpi-state-negative");
    if (kpis.currentPibGrowth !== null && kpis.avgLast3SameQuarters !== null) {
      if (kpis.currentPibGrowth < kpis.avgLast3SameQuarters) {
        cardCurrent.classList.add("kpi-state-negative");
        badgeCurrent.textContent = "▼ Menor al promedio 3T";
      } else {
        cardCurrent.classList.add("kpi-state-positive");
        badgeCurrent.textContent = "▲ Mayor al promedio 3T";
      }
    }

    // 3. Caja izquierda inferior: Promedio últimos 3 trimestres iguales (t-4, t-8, t-12)
    document.getElementById("kpiPibAvg3Value").textContent = formatPct(kpis.avgLast3SameQuarters);
    document.getElementById("kpiPibAvg3Quarters").textContent = kpis.prevSameQuarterLabels.join(" · ");

    // 4. Bloque derecho: 3 columnas x 2 filas (6 tarjetas del último trimestre con fondo rojo/verde suave)
    const rightGrid = document.getElementById("kpiRightGrid");
    rightGrid.innerHTML = kpis.rightKpiCards
      .map((item) => {
        const isNeg = typeof item.value === "number" && item.value < 0;
        const stateClass =
          typeof item.value === "number"
            ? isNeg
              ? "kpi-state-negative"
              : "kpi-state-positive"
            : "";

        return `
          <article class="kpi-card ${stateClass}">
            <div class="kpi-card-header">
              <span class="kpi-code">${item.code || "CN"}</span>
              <span class="kpi-trend-badge">${meta.lastQuarterLabel}</span>
            </div>
            <h3 class="kpi-card-title" title="${item.name}">${item.name}</h3>
            <div class="kpi-card-value">${formatPct(item.value)}</div>
          </article>
        `;
      })
      .join("");
  }

  /**
   * Configura el comportamiento de ocultamiento automático del panel superior de tarjetas KPI
   * cuando el usuario desliza hacia abajo para explorar las gráficas con máxima amplitud.
   */
  function setupKpiScrollAutoHide() {
    const kpiPanel = document.getElementById("kpiCollapsiblePanel");
    if (!kpiPanel) return;

    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(() => {
            const scrollY = window.scrollY || document.documentElement.scrollTop;
            if (scrollY > 75) {
              kpiPanel.classList.add("is-hidden-on-scroll");
            } else if (scrollY < 25) {
              kpiPanel.classList.remove("is-hidden-on-scroll");
            }
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  /**
   * Renderiza el menú lateral izquierdo escalable definido en js/portals.js.
   */
  function renderSidebarNavigation() {
    const navContainer = document.getElementById("sidebarNav");

    navContainer.innerHTML = PORTAL_CONFIG.menuModules
      .map((mod) => {
        const itemsHtml = mod.items
          .map((item) => {
            if (item.type === "divider") {
              return `<div class="nav-sub-divider">${item.label}</div>`;
            }
            const classes = [
              "nav-item-btn",
              item.isParentItem ? "is-parent-item" : "",
              item.isSubItem ? "is-sub-item" : "",
              item.id === AppState.activeViewId ? "active" : ""
            ]
              .filter(Boolean)
              .join(" ");

            return `
              <button type="button" class="${classes}" data-view-id="${item.id}" data-anchor="${item.targetChartAnchor || ""}">
                ${item.label}
              </button>
            `;
          })
          .join("");

        return `
          <div class="nav-group ${mod.expandedByDefault ? "" : "collapsed"}" id="group-${mod.id}">
            <button type="button" class="nav-group-header" data-toggle-group="${mod.id}" aria-expanded="${mod.expandedByDefault}">
              <span class="nav-group-title-wrap">
                <span>${mod.icon}</span>
                <span>${mod.title}</span>
              </span>
              <span class="nav-chevron">▼</span>
            </button>
            <div class="nav-group-items">
              ${itemsHtml}
            </div>
          </div>
        `;
      })
      .join("");

    // Acordeón desplegable de categorías principales (ej. PIB)
    navContainer.querySelectorAll("[data-toggle-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const groupId = btn.dataset.toggleGroup;
        const groupEl = document.getElementById(`group-${groupId}`);
        const isCollapsed = groupEl.classList.toggle("collapsed");
        btn.setAttribute("aria-expanded", String(!isCollapsed));
      });
    });

    // Navegación entre vistas
    navContainer.querySelectorAll(".nav-item-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const viewId = btn.dataset.viewId;
        const anchorId = btn.dataset.anchor;
        navigateToView(viewId, anchorId);

        // Cerrar menú móvil si está abierto
        document.getElementById("sidebar").classList.remove("open");
        document.getElementById("sidebarBackdrop").classList.remove("visible");
      });
    });
  }

  /**
   * Renderiza la vista conceptual inicial "Entendiendo el PIB" alimentada desde
   * data/entendiendo-el-pib.txt (3 niveles jerárquicos: #, ##, ###).
   */
  function renderConceptualView(containerEl, conceptualTree) {
    const html = conceptualTree
      .map(
        (l1) => `
        <section class="concept-level-1-card">
          <h2 class="concept-level-1-title">${l1.title}</h2>
          ${l1.subtopics
            .map(
              (l2) => `
              <div class="concept-level-2-block">
                <h3 class="concept-level-2-title">${l2.title}</h3>
                <div class="concept-level-3-list">
                  ${l2.items
                    .map(
                      (l3) => `
                      <article class="concept-level-3-card">
                        <h4 class="concept-level-3-title">${l3.title}</h4>
                        ${l3.paragraphs.map((p) => `<p class="concept-level-3-body">${p}</p>`).join("")}
                      </article>
                    `
                    )
                    .join("")}
                </div>
              </div>
            `
            )
            .join("")}
        </section>
      `
      )
      .join("");

    containerEl.innerHTML = `
      <div class="section-header-card">
        <h2>Entendiendo el Producto Interno Bruto (PIB)</h2>
        <p class="section-description">
          Guía metodológica y conceptual sobre medición del crecimiento económico, enfoque del gasto y series encadenadas de volumen del DANE (base 2015).
        </p>
      </div>
      <div class="concept-grid">${html}</div>
    `;
  }

  /**
   * Cambia la vista activa en el panel derecho y renderiza las gráficas correspondientes.
   * @param {string} viewId - Identificador del ítem de menú seleccionado.
   * @param {string} [anchorId] - Ancla opcional para hacer scroll suave a una sub-gráfica.
   */
  function navigateToView(viewId, anchorId = "") {
    AppState.activeViewId = viewId;
    const viewContainer = document.getElementById("viewContainer");
    const { annual, quarterly, conceptualTree, commentsMap } = AppState.data;

    // Actualizar clase activa en el menú lateral
    document.querySelectorAll(".nav-item-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.viewId === viewId);
    });

    // Buscar metadatos del ítem en PORTAL_CONFIG
    let activeItemMeta = null;
    PORTAL_CONFIG.menuModules.forEach((mod) => {
      const found = mod.items.find((i) => i.id === viewId);
      if (found) activeItemMeta = found;
    });

    if (activeItemMeta) {
      document.getElementById("headerCategoryBadge").textContent = activeItemMeta.categoryLabel;
      document.getElementById("mainViewTitle").textContent = `Portal Macroeconómico Colombia · ${activeItemMeta.label}`;
    }

    // Limpiar gráficas previas antes de renderizar la nueva página
    ChartEngine.destroyAllCharts();

    switch (viewId) {
      case "entendiendo-pib":
        renderConceptualView(viewContainer, conceptualTree);
        break;

      case "pib-real-gasto-general":
        ChartEngine.renderGeneralAnnualComboChart(viewContainer, annual, commentsMap);
        break;

      case "pib-anual-cuentas-nacionales":
        ChartEngine.renderMultiLineSectionWithSingleSlider(viewContainer, {
          sectionTitle: "PIB REAL enfoque GASTO - Clasificación Cuentas Nacionales",
          sectionSubtitle: "Series anuales encadenadas de volumen (base 2015) · Datos originales desde 2005",
          xLabels: annual.years,
          commentsMap,
          charts: [
            {
              id: "cn-cop",
              title: "PIB Real - Gasto - COP$ Clasificación Cuentas Nacionales",
              commentKey: "PIB Real - Gasto - Peso Valor COP$ Clasificación Cuentas Nacionales",
              yAxisLabel: "Miles de Millones COP",
              isPercentage: false,
              defaultCheckedCodes: ["P.3", "P.5", "P.7", "P.8", "B.1b"],
              series: annual.cuentasNacionales.cop
            },
            {
              id: "cn-weight",
              title: "PIB Real - Gasto - Peso % Clasificación Cuentas Nacionales",
              commentKey: "PIB Real - Gasto - Peso % Clasificación Cuentas Nacionales",
              yAxisLabel: "Peso porcentual (%)",
              isPercentage: true,
              defaultCheckedCodes: ["P.3", "P.5", "P.7", "P.8", "B.1b"],
              series: annual.cuentasNacionales.weight
            },
            {
              id: "cn-var",
              title: "PIB Real - Gasto - Variación Anual Clasificación Cuentas Nacionales",
              commentKey: "PIB Real - Gasto - Variación Anual Clasificación Cuentas Nacionales",
              yAxisLabel: "Variación anual (%)",
              isPercentage: true,
              defaultCheckedCodes: ["P.3", "P.5", "P.7", "P.8", "B.1b"],
              series: annual.cuentasNacionales.variation
            }
          ]
        });
        break;

      case "pib-anual-hogares-finalidad":
        ChartEngine.renderMultiLineSectionWithSingleSlider(viewContainer, {
          sectionTitle: "PIB Gasto Anual de consumo final de los hogares por finalidad",
          sectionBadge: "12 divisiones",
          sectionSubtitle: "Clasificación COICOP · Series anuales en volumen (base 2015)",
          xLabels: annual.years,
          commentsMap,
          charts: [
            {
              id: "hogares-fin-cop",
              title: "PIB Real - Gasto - COP$ consumo final de los hogares por finalidad (Miles de Millones COP)",
              commentKey: "Gasto ANUAL de consumo final de los hogares por finalidad - Miles de Millones COP",
              yAxisLabel: "Miles de Millones COP",
              isPercentage: false,
              series: annual.hogaresFinalidad.cop
            },
            {
              id: "hogares-fin-weight",
              title: "PIB Real - Gasto - Peso % consumo final de los hogares por Finalidad",
              commentKey: "Gasto ANUAL de consumo final de los hogares por finalidad - Peso %",
              yAxisLabel: "Peso porcentual (%)",
              isPercentage: true,
              series: annual.hogaresFinalidad.weight
            }
          ]
        });
        break;

      case "pib-anual-hogares-durabilidad":
        ChartEngine.renderMultiLineSectionWithSingleSlider(viewContainer, {
          sectionTitle: "PIB Gasto Anual de consumo final de los hogares por Durabilidad",
          sectionSubtitle: "Bienes durables, no durables, semidurables y servicios · Datos originales",
          xLabels: annual.years,
          commentsMap,
          charts: [
            {
              id: "hogares-dur-cop",
              title: "PIB Gasto Anual de consumo final de los hogares por Durabilidad COP$",
              commentKey: "Gasto de consumo final de los hogares por durabilidad - Miles de Millones COP",
              yAxisLabel: "Miles de Millones COP",
              isPercentage: false,
              series: annual.hogaresDurabilidad.cop
            },
            {
              id: "hogares-dur-weight",
              title: "PIB Gasto Anual de consumo final de los hogares por Durabilidad Peso %",
              commentKey: "Gasto de consumo final de los hogares por durabilidad - Peso %",
              yAxisLabel: "Peso porcentual (%)",
              isPercentage: true,
              series: annual.hogaresDurabilidad.weight
            }
          ]
        });
        break;

      case "pib-anual-fbkf-activo":
        ChartEngine.renderMultiLineSectionWithSingleSlider(viewContainer, {
          sectionTitle: "PIB Anual Formación bruta de capital fijo - Tipo de activo (Datos originales)",
          sectionSubtitle: "Desagregación por tipo de activo fijo (AN111 a AN117)",
          xLabels: annual.years,
          commentsMap,
          charts: [
            {
              id: "fbkf-cop",
              title: "Formación bruta de capital fijo - Tipo de activo - Miles de Millones COP",
              commentKey: "Formación bruta de capital fijo - Tipo de activo - Miles de Millones COP",
              yAxisLabel: "Miles de Millones COP",
              isPercentage: false,
              series: annual.fbkfActivo.cop
            },
            {
              id: "fbkf-weight",
              title: "Formación bruta de capital fijo - Tipo de activo - Peso %",
              commentKey: "Formación bruta de capital fijo - Tipo de activo - Peso %",
              yAxisLabel: "Peso porcentual (%)",
              isPercentage: true,
              series: annual.fbkfActivo.weight
            }
          ]
        });
        break;

      case "pib-anual-comercio-exterior":
        ChartEngine.renderMultiLineSectionWithSingleSlider(viewContainer, {
          sectionTitle: "PIB REAL Anual - Gasto - Comercio exterior - Bienes y servicios (Datos originales)",
          sectionSubtitle: "Exportaciones e importaciones de bienes y servicios (P.6 y P.7)",
          xLabels: annual.years,
          commentsMap,
          charts: [
            {
              id: "comex-cop",
              title: "PIB REAL Anual - Gasto - Comercio exterior - Bienes y servicios COP$",
              commentKey: "Comercio exterior - Bienes y servicios - Miles de Millones COP",
              yAxisLabel: "Miles de Millones COP",
              isPercentage: false,
              series: annual.comercioExterior.cop
            }
          ]
        });
        break;

      case "pib-trimestral-cop":
      case "pib-trimestral-crecimiento":
        // Ambas opciones del menú muestran las 2 gráficas trimestrales en la misma sección (Regla 8)
        ChartEngine.renderMultiLineSectionWithSingleSlider(viewContainer, {
          sectionTitle: "PIB Real enfoque GASTO Serie Trimestral (Cuadro 1 · Datos originales)",
          sectionSubtitle: "Series encadenadas de volumen base 2015 · Por defecto activo B.1b Producto Interno Bruto",
          xLabels: quarterly.labels,
          commentsMap,
          isQuarterly: true,
          charts: [
            {
              id: "trimestral-cop",
              anchorId: "chart-trimestral-cop",
              title: "PIB REAL trimestral en miles de millones de pesos",
              commentKey: "PIB trimestral - Miles de Millones COP",
              yAxisLabel: "Miles de Millones COP",
              isPercentage: false,
              showLastPointLabel: true,
              defaultCheckedCodes: ["B.1b"],
              series: quarterly.copSeries
            },
            {
              id: "trimestral-yoy",
              anchorId: "chart-trimestral-yoy",
              title: "PIB REAL tasa de crecimiento anual %",
              commentKey: "Tasa de crecimiento anual del PIB trimestral (%)",
              yAxisLabel: "Tasa de crecimiento anual (%)",
              isPercentage: true,
              showLastPointLabel: true,
              defaultCheckedCodes: ["B.1b"],
              series: quarterly.growthSeries
            }
          ]
        });
        break;

      default:
        renderConceptualView(viewContainer, conceptualTree);
    }

    // Desplazamiento suave si el usuario hizo clic en una sub-gráfica específica
    if (anchorId) {
      setTimeout(() => {
        const targetEl = document.getElementById(anchorId);
        if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  /**
   * Inicializa eventos de UI móvil y respaldo visual de logo IEVV.
   */
  function setupUiInteractions() {
    const logoImg = document.getElementById("brandLogoImg");
    if (logoImg) {
      logoImg.addEventListener("error", () => {
        logoImg.parentElement.classList.add("img-error");
      });
    }

    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    const openBtn = document.getElementById("mobileMenuBtn");
    const closeBtn = document.getElementById("sidebarCloseBtn");

    if (openBtn) {
      openBtn.addEventListener("click", () => {
        sidebar.classList.add("open");
        backdrop.classList.add("visible");
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        sidebar.classList.remove("open");
        backdrop.classList.remove("visible");
      });
    }
    if (backdrop) {
      backdrop.addEventListener("click", () => {
        sidebar.classList.remove("open");
        backdrop.classList.remove("visible");
      });
    }
  }

  /**
   * Punto de entrada principal al cargar el DOM.
   */
  async function initApp() {
    setupUiInteractions();
    setupKpiScrollAutoHide();
    renderSidebarNavigation();

    try {
      AppState.data = await DataLoader.loadAllPortalData();
      renderTopHeaderAndKpis(AppState.data);

      document.getElementById("loadingState").hidden = true;
      document.getElementById("viewContainer").hidden = false;

      // Abrir por defecto la pestaña conceptual "Entendiendo el PIB"
      navigateToView("entendiendo-pib");
    } catch (error) {
      console.error("Error inicializando el Portal Macroeconómico Colombia:", error);
      document.getElementById("loadingState").innerHTML = `
        <div style="background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;padding:18px;border-radius:10px;max-width:600px;">
          <strong>Error al cargar los datos oficiales del portal:</strong><br/>
          ${error.message}<br/><br/>
          <small>Nota: Si abres el archivo localmente, ejecuta un servidor HTTP local (ej. <code>python -m http.server 8000</code>) o despliégalo en GitHub Pages para habilitar <code>fetch()</code>.</small>
        </div>
      `;
    }
  }

  document.addEventListener("DOMContentLoaded", initApp);
})();