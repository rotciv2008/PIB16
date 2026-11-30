/**
 * ============================================================================
 * PORTAL MACROECONÓMICO COLOMBIA · INTELIGENCIA ECONÓMICA (IEVV)
 * Autor: Víctor Vásquez
 * Archivo: js/charts.js
 * Descripción: Motor de visualización basado en Chart.js 4.x.
 *              Gestiona paletas ejecutivas, gráficas combinadas (barras + línea),
 *              gráficas de líneas múltiples, filtros por checkbox independientes
 *              del deslizador temporal, etiquetas selectivas y cajas de comentarios.
 * ============================================================================
 */

const ChartEngine = (() => {
  /** Registro global de instancias activas de Chart.js para limpieza en memoria */
  const activeCharts = {};

  /** Paleta ejecutiva de alto contraste para múltiples series macroeconómicas */
  const SERIES_PALETTE = [
    "#0f2338", // Azul marino profundo
    "#1b7884", // Verde azulado institucional
    "#dc2626", // Rojo carmesí
    "#d97706", // Ámbar ejecutivo
    "#2563eb", // Azul cobalto
    "#059669", // Esmeralda
    "#7c3aed", // Violeta
    "#db2777", // Magenta
    "#0891b2", // Cian oscuro
    "#4f46e5", // Índigo
    "#65a30d", // Oliva
    "#ea580c", // Naranja
    "#475569"  // Pizarra
  ];

  // Registrar plugin DataLabels globalmente y desactivarlo por defecto
  if (typeof Chart !== "undefined" && typeof ChartDataLabels !== "undefined") {
    Chart.register(ChartDataLabels);
  }

  /**
   * Formatea números con separador de miles español (Colombia) y decimales controlados.
   * @param {number} val - Valor numérico.
   * @param {number} decimals - Cantidad de decimales.
   * @returns {string} Cadena formateada.
   */
  function formatNumberCO(val, decimals = 0) {
    if (val === null || val === undefined || Number.isNaN(val)) return "N/D";
    return new Intl.NumberFormat("es-CO", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(val);
  }

  /**
   * Destruye todas las instancias activas de Chart.js antes de cambiar de vista.
   */
  function destroyAllCharts() {
    Object.keys(activeCharts).forEach((canvasId) => {
      if (activeCharts[canvasId]) {
        activeCharts[canvasId].destroy();
        delete activeCharts[canvasId];
      }
    });
  }

  /**
   * Genera el HTML de la caja de comentarios debajo de una gráfica SOLO si existe
   * texto no vacío asociado en data/comentarios-pib.txt.
   * @param {string} commentKey - Nombre exacto de la gráfica entre corchetes.
   * @param {Object} commentsMap - Diccionario de comentarios cargado.
   * @returns {string} HTML de la caja o cadena vacía.
   */
  function buildCommentaryHTML(commentKey, commentsMap) {
    const text = commentsMap && commentsMap[commentKey] ? commentsMap[commentKey].trim() : "";
    if (!text) return "";

    const paragraphs = text
      .split(/\n+/)
      .map((p) => `<p>${p}</p>`)
      .join("");

    return `
      <aside class="chart-commentary-box" aria-label="Análisis del indicador">
        <span class="chart-commentary-label">Nota de Análisis · Inteligencia Económica</span>
        ${paragraphs}
      </aside>
    `;
  }

  /**
   * Renderiza la Gráfica Combinada de la Sección 7.1 (PIB Real Anual - Gasto):
   * - Barras azules: PIB real en Miles de Millones COP (eje Y izquierdo, etiqueta encima)
   * - Línea roja: Crecimiento YoY % (eje Y derecho en rojo, etiqueta encima con 2 decimales)
   * - Eje X de 2 filas: Año (fila 3) y Presidente (fila 4)
   * - Checkboxes para seleccionar/deseleccionar cada serie
   */
  function renderGeneralAnnualComboChart(containerEl, annualData, commentsMap) {
    const commentKey = "PIB Real Anual - Gasto";
    const labelsTwoRows = annualData.years.map((yr, idx) => [yr, annualData.presidents[idx] || ""]);

    // Estado persistente de visibilidad de las dos series
    const visibilityState = {
      barCop: true,
      lineYoY: true
    };

    containerEl.innerHTML = `
      <article class="chart-panel">
        <div class="chart-panel-header">
          <div>
            <h3 class="chart-panel-title">PIB Real Anual - Gasto</h3>
            <p class="section-description">Series encadenadas de volumen (año de referencia 2015) · Eje horizontal: Año y periodo presidencial</p>
          </div>
          <span class="chart-unit-tag">Miles de Millones COP · Variación Anual (%)</span>
        </div>

        <div class="series-checkbox-toolbar" id="comboCheckboxes">
          <label class="series-checkbox-pill">
            <input type="checkbox" data-series="barCop" checked />
            <span class="series-color-swatch" style="background:#1d4ed8;"></span>
            <span>PIB Real (Miles de Millones COP)</span>
          </label>
          <label class="series-checkbox-pill">
            <input type="checkbox" data-series="lineYoY" checked />
            <span class="series-color-swatch" style="background:#dc2626;"></span>
            <span>Crecimiento YoY (%)</span>
          </label>
        </div>

        <div class="chart-canvas-wrapper" style="height: 460px;">
          <canvas id="canvasGeneralCombo"></canvas>
        </div>
        ${buildCommentaryHTML(commentKey, commentsMap)}
      </article>
    `;

    const ctx = document.getElementById("canvasGeneralCombo").getContext("2d");

    const chartInstance = new Chart(ctx, {
      data: {
        labels: labelsTwoRows,
        datasets: [
          {
            type: "line",
            label: "Crecimiento YoY (%)",
            data: annualData.general.yoy,
            yAxisID: "yRight",
            borderColor: "#dc2626",
            backgroundColor: "#dc2626",
            borderWidth: 2.6,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.2,
            order: 1,
            datalabels: {
              display: true,
              align: "top",
              anchor: "end",
              offset: 4,
              color: "#dc2626",
              font: { weight: "700", size: 10 },
              formatter: (val) => (val !== null ? `${formatNumberCO(val, 2)}%` : "")
            }
          },
          {
            type: "bar",
            label: "PIB Real (Miles de Millones COP)",
            data: annualData.general.cop,
            yAxisID: "yLeft",
            backgroundColor: "rgba(29, 78, 216, 0.84)",
            borderColor: "#1e40af",
            borderWidth: 1,
            borderRadius: 4,
            order: 2,
            datalabels: {
              display: true,
              align: "end",
              anchor: "end",
              offset: 2,
              color: "#1e3a8a",
              rotation: -90,
              font: { weight: "600", size: 9.5 },
              formatter: (val) => (val !== null ? formatNumberCO(Math.round(val), 0) : "")
            }
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        layout: { padding: { top: 28, right: 10, left: 6, bottom: 4 } },
        plugins: {
          legend: { position: "top", labels: { usePointStyle: true, boxWidth: 10 } },
          tooltip: {
            callbacks: {
              title: (items) => {
                const idx = items[0].dataIndex;
                return `${annualData.years[idx]} · Presidente: ${annualData.presidents[idx]}`;
              },
              label: (ctxItem) => {
                const v = ctxItem.parsed.y;
                if (v === null) return `${ctxItem.dataset.label}: N/D`;
                return ctxItem.dataset.yAxisID === "yRight"
                  ? `${ctxItem.dataset.label}: ${formatNumberCO(v, 2)}%`
                  : `${ctxItem.dataset.label}: ${formatNumberCO(v, 1)} Miles de Millones COP`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              maxRotation: 90,
              minRotation: 90,
              autoSkip: false,
              font: { size: 10.5, weight: "600" },
              color: "#0f2338"
            }
          },
          yLeft: {
            type: "linear",
            position: "left",
            title: {
              display: true,
              text: "Miles de Millones COP",
              color: "#1e40af",
              font: { weight: "700", size: 12 }
            },
            ticks: {
              color: "#1e40af",
              callback: (v) => formatNumberCO(v, 0)
            },
            grid: { color: "#e2e8f0" }
          },
          yRight: {
            type: "linear",
            position: "right",
            title: {
              display: true,
              text: "Crecimiento Anual (%)",
              color: "#dc2626",
              font: { weight: "700", size: 12 }
            },
            ticks: {
              color: "#dc2626",
              callback: (v) => `${formatNumberCO(v, 1)}%`
            },
            grid: { drawOnChartArea: false }
          }
        }
      }
    });

    activeCharts["canvasGeneralCombo"] = chartInstance;

    // Vincular checkboxes para mostrar/ocultar barras o línea
    containerEl.querySelectorAll('#comboCheckboxes input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener("change", (e) => {
        const key = e.target.dataset.series;
        visibilityState[key] = e.target.checked;
        // Dataset 0 = línea YoY, Dataset 1 = barras COP
        const dsIndex = key === "lineYoY" ? 0 : 1;
        chartInstance.setDatasetVisibility(dsIndex, visibilityState[key]);
        chartInstance.update();
      });
    });
  }

  /**
   * Renderiza una sección con 1 o más gráficas de líneas apiladas verticalmente,
   * gobernadas por UN SOLO deslizador temporal y checkboxes independientes por gráfica.
   * Al mover el deslizador temporal, se conserva intacta la selección de checkboxes.
   *
   * @param {HTMLElement} containerEl - Contenedor DOM de la sección.
   * @param {Object} options - Configuración de la sección y sus gráficas.
   */
  function renderMultiLineSectionWithSingleSlider(containerEl, options) {
    const {
      sectionTitle,
      sectionBadge,
      sectionSubtitle,
      xLabels,
      charts,
      commentsMap,
      isQuarterly = false
    } = options;

    const totalPoints = xLabels.length;
    let startIdx = 0;
    let endIdx = totalPoints - 1;

    // Estado persistente de selección de series por gráfica (sobrevive al deslizador temporal)
    const selectionStateByChart = {};
    charts.forEach((chartCfg) => {
      selectionStateByChart[chartCfg.id] = {};
      chartCfg.series.forEach((s) => {
        if (Array.isArray(chartCfg.defaultCheckedCodes)) {
          // Comparación flexible por código de Cuentas Nacionales (ej. P.3, P.5, P.7, P.8, B.1b)
          const cleanCode = s.code.replace(/\s+/g, "");
          selectionStateByChart[chartCfg.id][s.label] = chartCfg.defaultCheckedCodes.some(
            (defCode) => cleanCode === defCode.replace(/\s+/g, "")
          );
        } else {
          selectionStateByChart[chartCfg.id][s.label] = true;
        }
      });
    });

    // Construir HTML de la sección + deslizador único + tarjetas verticales de gráficas
    const chartsHtml = charts
      .map(
        (chartCfg) => `
        <article class="chart-panel" id="${chartCfg.anchorId || chartCfg.id}">
          <div class="chart-panel-header">
            <h3 class="chart-panel-title">${chartCfg.title}</h3>
            <span class="chart-unit-tag">${chartCfg.yAxisLabel}</span>
          </div>

          <div class="series-checkbox-toolbar" id="toolbar-${chartCfg.id}">
            <div class="series-toolbar-actions">
              <button type="button" class="btn-mini-filter" data-action="all" data-chart="${chartCfg.id}">Todas</button>
              <button type="button" class="btn-mini-filter" data-action="none" data-chart="${chartCfg.id}">Ninguna</button>
            </div>
            ${chartCfg.series
              .map((s, idx) => {
                const color = SERIES_PALETTE[idx % SERIES_PALETTE.length];
                const isChecked = selectionStateByChart[chartCfg.id][s.label] ? "checked" : "";
                return `
                  <label class="series-checkbox-pill">
                    <input type="checkbox" data-chart="${chartCfg.id}" data-series-label="${s.label.replace(/"/g, "&quot;")}" ${isChecked} />
                    <span class="series-color-swatch" style="background:${color};"></span>
                    <span>${s.label}</span>
                  </label>
                `;
              })
              .join("")}
          </div>

          <div class="chart-canvas-wrapper">
            <canvas id="canvas-${chartCfg.id}"></canvas>
          </div>
          ${buildCommentaryHTML(chartCfg.commentKey, commentsMap)}
        </article>
      `
      )
      .join("");

    containerEl.innerHTML = `
      <div class="section-header-card">
        <h2>${sectionTitle}</h2>
        ${sectionBadge ? `<span class="section-subtitle-badge">${sectionBadge}</span>` : ""}
        ${sectionSubtitle ? `<p class="section-description">${sectionSubtitle}</p>` : ""}
      </div>

      <!-- Control deslizante temporal único para toda la sección -->
      <div class="time-slider-card">
        <div class="time-slider-info">
          <strong>Rango temporal:</strong>
          <span class="time-range-pill" id="rangeDisplayLabel">${xLabels[startIdx]} → ${xLabels[endIdx]}</span>
        </div>
        <div class="dual-range-controls">
          <label class="range-input-group">
            <span>Desde:</span>
            <input type="range" id="rangeStartInput" min="0" max="${totalPoints - 1}" value="0" />
          </label>
          <label class="range-input-group">
            <span>Hasta:</span>
            <input type="range" id="rangeEndInput" min="0" max="${totalPoints - 1}" value="${totalPoints - 1}" />
          </label>
          <button type="button" class="btn-reset-range" id="btnResetRange">Restablecer rango</button>
        </div>
      </div>

      <div class="charts-vertical-stack">
        ${chartsHtml}
      </div>
    `;

    // Instanciar cada gráfica de líneas
    charts.forEach((chartCfg) => {
      const ctx = document.getElementById(`canvas-${chartCfg.id}`).getContext("2d");
      const slicedLabels = xLabels.slice(startIdx, endIdx + 1);

      const datasets = chartCfg.series.map((s, idx) => {
        const color = SERIES_PALETTE[idx % SERIES_PALETTE.length];
        const slicedData = s.values.slice(startIdx, endIdx + 1);
        const isVisible = Boolean(selectionStateByChart[chartCfg.id][s.label]);

        return {
          label: s.label,
          data: slicedData,
          borderColor: color,
          backgroundColor: color,
          borderWidth: s.code === "B.1b" ? 3 : 2,
          pointRadius: isQuarterly ? 2 : 3.2,
          pointHoverRadius: 5,
          tension: 0.18,
          hidden: !isVisible,
          datalabels: {
            // Regla 7 vs 8: En anuales NO mostrar etiquetas; en trimestrales mostrar SOLO en el último trimestre
            display: (context) => {
              if (!chartCfg.showLastPointLabel) return false;
              return context.dataIndex === context.dataset.data.length - 1;
            },
            align: "right",
            anchor: "center",
            offset: 6,
            color: color,
            font: { weight: "700", size: 10.5 },
            formatter: (val) => {
              if (val === null || val === undefined) return "";
              return chartCfg.isPercentage
                ? `${formatNumberCO(val, 2)}%`
                : formatNumberCO(Math.round(val), 0);
            }
          }
        };
      });

      const chartInstance = new Chart(ctx, {
        type: "line",
        data: {
          labels: slicedLabels,
          datasets
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          layout: {
            padding: {
              top: 14,
              right: chartCfg.showLastPointLabel ? 56 : 14,
              left: 6,
              bottom: 4
            }
          },
          plugins: {
            legend: { display: false }, // Los checkboxes superiores cumplen el rol de leyenda interactiva
            tooltip: {
              callbacks: {
                label: (ctxItem) => {
                  const v = ctxItem.parsed.y;
                  if (v === null) return `${ctxItem.dataset.label}: N/D`;
                  return chartCfg.isPercentage
                    ? `${ctxItem.dataset.label}: ${formatNumberCO(v, 2)}%`
                    : `${ctxItem.dataset.label}: ${formatNumberCO(v, 1)} Miles de Millones COP`;
                }
              }
            }
          },
          scales: {
            x: {
              grid: {
                // Regla 8: En PIB trimestral dejar solo una línea vertical por año (trimestre I)
                display: true,
                color: (ctxGrid) => {
                  if (!isQuarterly) return "rgba(226, 232, 240, 0.5)";
                  const lbl = slicedLabels[ctxGrid.index] || "";
                  return lbl.endsWith("- I") ? "#cbd5e1" : "transparent";
                }
              },
              ticks: {
                maxRotation: 90,
                minRotation: 90,
                autoSkip: true,
                maxTicksLimit: isQuarterly ? 24 : 25,
                font: { size: 10.5, weight: "500" },
                color: "#334155"
              }
            },
            y: {
              title: {
                display: true,
                text: chartCfg.yAxisLabel,
                color: "#0f2338",
                font: { weight: "700", size: 12 }
              },
              grid: {
                // Regla 8: Reducir cuadrícula horizontal en trimestral para mayor limpieza visual
                color: isQuarterly ? "rgba(226, 232, 240, 0.45)" : "#e2e8f0",
                tickLength: 4
              },
              ticks: {
                maxTicksLimit: isQuarterly ? 6 : 8,
                callback: (v) =>
                  chartCfg.isPercentage ? `${formatNumberCO(v, 1)}%` : formatNumberCO(v, 0)
              }
            }
          }
        }
      });

      activeCharts[chartCfg.id] = chartInstance;
    });

    /**
     * Actualiza únicamente el recorte temporal de todas las gráficas de la sección
     * preservando intacto el estado de los checkboxes.
     */
    function applyTimeSlice() {
      const slicedLabels = xLabels.slice(startIdx, endIdx + 1);
      document.getElementById("rangeDisplayLabel").textContent = `${xLabels[startIdx]} → ${xLabels[endIdx]}`;

      charts.forEach((chartCfg) => {
        const instance = activeCharts[chartCfg.id];
        if (!instance) return;

        instance.data.labels = slicedLabels;
        chartCfg.series.forEach((s, idx) => {
          instance.data.datasets[idx].data = s.values.slice(startIdx, endIdx + 1);
          // Reaplicar visibilidad desde selectionStateByChart
          instance.setDatasetVisibility(idx, Boolean(selectionStateByChart[chartCfg.id][s.label]));
        });
        instance.update();
      });
    }

    // Eventos del deslizador temporal único
    const startInput = document.getElementById("rangeStartInput");
    const endInput = document.getElementById("rangeEndInput");
    const resetBtn = document.getElementById("btnResetRange");

    startInput.addEventListener("input", () => {
      let val = Number(startInput.value);
      if (val > endIdx) {
        val = endIdx;
        startInput.value = val;
      }
      startIdx = val;
      applyTimeSlice();
    });

    endInput.addEventListener("input", () => {
      let val = Number(endInput.value);
      if (val < startIdx) {
        val = startIdx;
        endInput.value = val;
      }
      endIdx = val;
      applyTimeSlice();
    });

    resetBtn.addEventListener("click", () => {
      startIdx = 0;
      endIdx = totalPoints - 1;
      startInput.value = 0;
      endInput.value = totalPoints - 1;
      applyTimeSlice();
    });

    // Eventos de checkboxes individuales
    containerEl.querySelectorAll('.series-checkbox-pill input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener("change", (e) => {
        const chartId = e.target.dataset.chart;
        const seriesLabel = e.target.dataset.seriesLabel;
        selectionStateByChart[chartId][seriesLabel] = e.target.checked;

        const instance = activeCharts[chartId];
        if (!instance) return;
        const dsIdx = instance.data.datasets.findIndex((ds) => ds.label === seriesLabel);
        if (dsIdx >= 0) {
          instance.setDatasetVisibility(dsIdx, e.target.checked);
          instance.update();
        }
      });
    });

    // Botones "Todas" / "Ninguna" por gráfica
    containerEl.querySelectorAll(".btn-mini-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chartId = btn.dataset.chart;
        const selectAll = btn.dataset.action === "all";
        const instance = activeCharts[chartId];
        if (!instance) return;

        containerEl
          .querySelectorAll(`#toolbar-${chartId} input[type="checkbox"]`)
          .forEach((chk, idx) => {
            chk.checked = selectAll;
            selectionStateByChart[chartId][chk.dataset.seriesLabel] = selectAll;
            instance.setDatasetVisibility(idx, selectAll);
          });
        instance.update();
      });
    });
  }

  return {
    destroyAllCharts,
    renderGeneralAnnualComboChart,
    renderMultiLineSectionWithSingleSlider
  };
})();