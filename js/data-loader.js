/**
 * ============================================================================
 * PORTAL MACROECONÓMICO COLOMBIA · INTELIGENCIA ECONÓMICA (IEVV)
 * Autor: Víctor Vásquez
 * Archivo: js/data-loader.js
 * Descripción: Módulo encargado de descargar mediante fetch() el archivo Excel
 *              (data/PIBGastoConstantes.xlsx) y los archivos de texto externos
 *              (entendiendo-el-pib.txt y comentarios-pib.txt), normalizando
 *              filas/columnas de Excel (base 1) a estructuras limpias en JS.
 * ============================================================================
 */

const DataLoader = (() => {
  /**
   * Lee una celda puntual usando coordenadas exactas de Excel (1-indexed).
   * @param {Object} worksheet - Hoja de cálculo de SheetJS.
   * @param {number} excelRow - Número de fila en Excel (empieza en 1).
   * @param {number} excelCol - Número de columna en Excel (A=1, B=2, C=3...).
   * @returns {*} Valor crudo de la celda o null si está vacía.
   */
  function getExcelCell(worksheet, excelRow, excelCol) {
    const cellAddress = XLSX.utils.encode_cell({ r: excelRow - 1, c: excelCol - 1 });
    const cell = worksheet[cellAddress];
    return cell && cell.v !== undefined ? cell.v : null;
  }

  /**
   * Extrae un vector horizontal desde una fila y columna inicial en Excel.
   * @param {Object} worksheet - Hoja de cálculo de SheetJS.
   * @param {number} excelRow - Fila en Excel (1-indexed).
   * @param {number} startCol - Columna inicial en Excel (B=2, C=3...).
   * @param {number} maxCol - Columna final máxima en Excel.
   * @returns {Array} Arreglo con los valores extraídos.
   */
  function extractRowRange(worksheet, excelRow, startCol, maxCol) {
    const values = [];
    for (let col = startCol; col <= maxCol; col++) {
      values.push(getExcelCell(worksheet, excelRow, col));
    }
    return values;
  }

  /**
   * Extrae múltiples series (filas) desde la hoja anual PIB_Real_Gasto_Anual.
   * @param {Object} sheetAnual - Hoja PIB_Real_Gasto_Anual.
   * @param {number} startRow - Fila inicial en Excel.
   * @param {number} endRow - Fila final en Excel.
   * @param {number} maxCol - Última columna con años.
   * @param {boolean} multiplyBy100 - Si es true, convierte decimales (0.019) a % (1.9).
   * @returns {Array<Object>} Lista de series con código, nombre y arreglo numérico.
   */
  function extractAnnualSeriesBlock(sheetAnual, startRow, endRow, maxCol, multiplyBy100 = false) {
    const seriesList = [];
    for (let r = startRow; r <= endRow; r++) {
      const rawLabel = getExcelCell(sheetAnual, r, 1); // Columna A
      if (!rawLabel) continue;

      const labelStr = String(rawLabel).trim();
      const dashIdx = labelStr.indexOf("-");
      const code = dashIdx > 0 ? labelStr.substring(0, dashIdx).trim() : labelStr;

      const rawValues = extractRowRange(sheetAnual, r, 2, maxCol); // Desde columna B
      const numericValues = rawValues.map((val) => {
        if (val === null || val === "" || typeof val !== "number" || Number.isNaN(val)) {
          return null;
        }
        return multiplyBy100 ? Number((val * 100).toFixed(4)) : val;
      });

      seriesList.push({
        rowNumber: r,
        code,
        label: labelStr,
        values: numericValues
      });
    }
    return seriesList;
  }

  /**
   * Construye el eje horizontal trimestral combinando filas 10 (año) y 11 (trimestre)
   * de Cuadro 1 desde la columna C, propagando el año hacia la derecha.
   * @param {Object} sheetCuadro1 - Hoja Cuadro 1.
   * @param {number} maxCol - Última columna con datos.
   * @returns {Object} Etiquetas combinadas y metadatos por columna.
   */
  function buildQuarterlyAxis(sheetCuadro1, maxCol) {
    const labels = [];
    const columnDetails = [];
    let currentYear = "";

    for (let col = 3; col <= maxCol; col++) {
      const yearCell = getExcelCell(sheetCuadro1, 10, col);
      const quarterCell = getExcelCell(sheetCuadro1, 11, col);

      if (yearCell !== null && String(yearCell).trim() !== "") {
        currentYear = String(yearCell).trim();
      }
      const quarterStr = quarterCell !== null ? String(quarterCell).trim() : "";
      const combined = `${currentYear} - ${quarterStr}`;

      labels.push(combined);
      columnDetails.push({
        excelCol: col,
        year: currentYear,
        quarter: quarterStr,
        label: combined
      });
    }

    return { labels, columnDetails };
  }

  /**
   * Extrae un bloque de series trimestrales de la hoja Cuadro 1 (filas 13-21 o 40-48).
   * @param {Object} sheetCuadro1 - Hoja Cuadro 1.
   * @param {number} startRow - Fila inicial en Excel.
   * @param {number} endRow - Fila final en Excel.
   * @param {number} maxCol - Última columna con datos.
   * @returns {Array<Object>} Series trimestrales con código CN, concepto y valores.
   */
  function extractQuarterlySeriesBlock(sheetCuadro1, startRow, endRow, maxCol) {
    const seriesList = [];
    for (let r = startRow; r <= endRow; r++) {
      const codeCell = getExcelCell(sheetCuadro1, r, 1); // Columna A
      const nameCell = getExcelCell(sheetCuadro1, r, 2); // Columna B
      if (!codeCell && !nameCell) continue;

      const code = codeCell ? String(codeCell).trim() : "";
      const name = nameCell ? String(nameCell).trim() : "";
      const label = code ? `${code} · ${name}` : name;

      const rawValues = extractRowRange(sheetCuadro1, r, 3, maxCol); // Desde columna C
      const numericValues = rawValues.map((val) =>
        val === null || val === "" || typeof val !== "number" || Number.isNaN(val) ? null : val
      );

      seriesList.push({
        rowNumber: r,
        code,
        name,
        label,
        values: numericValues
      });
    }
    return seriesList;
  }

  /**
   * Parsea el archivo de texto entendiendo-el-pib.txt estructurado en 3 niveles (#, ##, ###).
   * @param {string} rawText - Contenido plano del archivo TXT.
   * @returns {Array<Object>} Árbol jerárquico listo para renderizar.
   */
  function parseConceptualText(rawText) {
    const lines = rawText.split(/\r?\n/);
    const tree = [];
    let currentL1 = null;
    let currentL2 = null;
    let currentL3 = null;

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      if (trimmed.startsWith("### ")) {
        currentL3 = {
          title: trimmed.replace(/^###\s+/, ""),
          paragraphs: []
        };
        if (currentL2) currentL2.items.push(currentL3);
      } else if (trimmed.startsWith("## ")) {
        currentL2 = {
          title: trimmed.replace(/^##\s+/, ""),
          items: []
        };
        if (currentL1) currentL1.subtopics.push(currentL2);
        currentL3 = null;
      } else if (trimmed.startsWith("# ")) {
        currentL1 = {
          title: trimmed.replace(/^#\s+/, ""),
          subtopics: []
        };
        tree.push(currentL1);
        currentL2 = null;
        currentL3 = null;
      } else if (currentL3) {
        currentL3.paragraphs.push(trimmed);
      }
    });

    return tree;
  }

  /**
   * Parsea data/comentarios-pib.txt agrupando bloques delimitados por [Nombre Gráfica].
   * @param {string} rawText - Contenido plano del archivo de comentarios.
   * @returns {Object<string, string>} Diccionario { "Nombre Gráfica": "Texto comentario" }.
   */
  function parseChartComments(rawText) {
    const lines = rawText.split(/\r?\n/);
    const commentsMap = {};
    let currentKey = null;
    let buffer = [];

    lines.forEach((line) => {
      const trimmed = line.trim();
      const headerMatch = trimmed.match(/^\[(.+)\]$/);

      if (headerMatch) {
        if (currentKey) {
          commentsMap[currentKey] = buffer.join("\n").trim();
        }
        currentKey = headerMatch[1].trim();
        buffer = [];
      } else if (currentKey) {
        buffer.push(line);
      }
    });

    if (currentKey) {
      commentsMap[currentKey] = buffer.join("\n").trim();
    }

    return commentsMap;
  }

  /**
   * Carga completa y paralela de todos los recursos del portal mediante fetch().
   * @returns {Promise<Object>} Objeto maestro con datos anuales, trimestrales, KPIs y textos.
   */
  async function loadAllPortalData() {
    const [excelResp, conceptResp, commentsResp] = await Promise.all([
      fetch(PORTAL_CONFIG.paths.excelFile),
      fetch(PORTAL_CONFIG.paths.conceptTextFile),
      fetch(PORTAL_CONFIG.paths.commentsTextFile)
    ]);

    if (!excelResp.ok) {
      throw new Error(`No se pudo cargar ${PORTAL_CONFIG.paths.excelFile} (HTTP ${excelResp.status})`);
    }

    const arrayBuffer = await excelResp.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: "array" });

    const sheetCuadro1 = workbook.Sheets["Cuadro 1"];
    const sheetAnual = workbook.Sheets["PIB_Real_Gasto_Anual"];

    if (!sheetCuadro1 || !sheetAnual) {
      throw new Error("El archivo Excel no contiene las hojas requeridas ('Cuadro 1' y 'PIB_Real_Gasto_Anual').");
    }

    // Rango de columnas de ambas hojas
    const rangeC1 = XLSX.utils.decode_range(sheetCuadro1["!ref"]);
    const maxColC1 = rangeC1.e.c + 1; // 1-indexed

    const rangeAnual = XLSX.utils.decode_range(sheetAnual["!ref"]);
    const maxColAnual = rangeAnual.e.c + 1; // 1-indexed

    // 1. Metadatos oficiales desde Cuadro 1 (fila 8 y fila 28)
    const referencePeriod = String(getExcelCell(sheetCuadro1, 8, 1) || "").trim();
    const updateDate = String(getExcelCell(sheetCuadro1, 28, 1) || "").trim();

    // 2. Construcción de eje y series trimestrales de Cuadro 1
    const quarterlyAxis = buildQuarterlyAxis(sheetCuadro1, maxColC1);
    const quarterlyCopSeries = extractQuarterlySeriesBlock(sheetCuadro1, 13, 21, maxColC1);
    const quarterlyGrowthSeries = extractQuarterlySeriesBlock(sheetCuadro1, 40, 48, maxColC1);

    // 3. Cálculo de KPIs superiores del último trimestre (Cuadro 1, fila 48 y componentes)
    const lastIdx = quarterlyAxis.labels.length - 1;
    const lastQuarterLabel = quarterlyAxis.labels[lastIdx];

    const pibGrowthRow48 = quarterlyGrowthSeries.find((s) => s.rowNumber === 48);
    const currentPibGrowth = pibGrowthRow48 ? pibGrowthRow48.values[lastIdx] : null;

    // Retroceder 4, 8 y 12 columnas en la fila 48 para obtener los 3 trimestres iguales anteriores
    const prevSameQuarterIndices = [lastIdx - 4, lastIdx - 8, lastIdx - 12].filter((idx) => idx >= 0);
    const prevSameQuarterValues = prevSameQuarterIndices
      .map((idx) => pibGrowthRow48.values[idx])
      .filter((v) => typeof v === "number" && !Number.isNaN(v));

    const avgLast3SameQuarters =
      prevSameQuarterValues.length > 0
        ? prevSameQuarterValues.reduce((acc, v) => acc + v, 0) / prevSameQuarterValues.length
        : null;

    const prevSameQuarterLabels = prevSameQuarterIndices.map((idx) => quarterlyAxis.labels[idx]);

    // 6 tarjetas del bloque derecho (filas 48, 42, 43, 44, 46, 47)
    const kpiComponentRows = [48, 42, 43, 44, 46, 47];
    const rightKpiCards = kpiComponentRows.map((rowNum) => {
      const seriesObj = quarterlyGrowthSeries.find((s) => s.rowNumber === rowNum);
      return {
        rowNumber: rowNum,
        code: seriesObj ? seriesObj.code : "",
        name: seriesObj ? seriesObj.name : "",
        value: seriesObj ? seriesObj.values[lastIdx] : null,
        isPrincipal: rowNum === 48
      };
    });

    // 4. Series anuales desde PIB_Real_Gasto_Anual (nota: fila 1 en blanco)
    // Eje X anual: Fila 3 (años desde col B) y Fila 4 (presidentes desde col B)
    const annualYears = extractRowRange(sheetAnual, 3, 2, maxColAnual).map((y) =>
      y !== null ? String(y).trim() : ""
    );
    const annualPresidents = extractRowRange(sheetAnual, 4, 2, maxColAnual).map((p) =>
      p !== null ? String(p).trim() : ""
    );

    // Sección 7.1: General (Fila 5 Miles de Millones COP, Fila 6 Crecimiento YoY decimal -> %)
    const annualGeneralCop = extractRowRange(sheetAnual, 5, 2, maxColAnual).map((v) =>
      typeof v === "number" ? v : null
    );
    const annualGeneralYoY = extractRowRange(sheetAnual, 6, 2, maxColAnual).map((v) =>
      typeof v === "number" ? Number((v * 100).toFixed(2)) : null
    );

    // Sección 7.2: Clasificación Cuentas Nacionales
    const cnCopSeries = extractAnnualSeriesBlock(sheetAnual, 12, 20, maxColAnual, false);
    const cnWeightSeries = extractAnnualSeriesBlock(sheetAnual, 26, 33, maxColAnual, true);
    const cnVarSeries = extractAnnualSeriesBlock(sheetAnual, 38, 46, maxColAnual, true);

    // Sección 7.3: Consumo final de los hogares por finalidad (12 divisiones)
    const hogaresFinalidadCop = extractAnnualSeriesBlock(sheetAnual, 53, 65, maxColAnual, false);
    const hogaresFinalidadWeight = extractAnnualSeriesBlock(sheetAnual, 71, 82, maxColAnual, true);

    // Sección 7.4: Consumo final de los hogares por durabilidad
    const hogaresDurabilidadCop = extractAnnualSeriesBlock(sheetAnual, 86, 90, maxColAnual, false);
    const hogaresDurabilidadWeight = extractAnnualSeriesBlock(sheetAnual, 95, 98, maxColAnual, true);

    // Sección 7.5: Formación bruta de capital fijo - Tipo de activo
    const fbkfActivoCop = extractAnnualSeriesBlock(sheetAnual, 107, 111, maxColAnual, false);
    const fbkfActivoWeight = extractAnnualSeriesBlock(sheetAnual, 115, 119, maxColAnual, true);

    // Sección 7.6: Comercio exterior - Bienes y servicios
    const comercioExteriorCop = extractAnnualSeriesBlock(sheetAnual, 125, 130, maxColAnual, false);

    // 5. Textos externos (conceptos y comentarios)
    const conceptRaw = conceptResp.ok ? await conceptResp.text() : "";
    const commentsRaw = commentsResp.ok ? await commentsResp.text() : "";

    return {
      meta: {
        referencePeriod,
        updateDate,
        lastQuarterLabel
      },
      kpis: {
        currentPibGrowth,
        avgLast3SameQuarters,
        prevSameQuarterLabels,
        rightKpiCards
      },
      annual: {
        years: annualYears,
        presidents: annualPresidents,
        general: {
          cop: annualGeneralCop,
          yoy: annualGeneralYoY
        },
        cuentasNacionales: {
          cop: cnCopSeries,
          weight: cnWeightSeries,
          variation: cnVarSeries
        },
        hogaresFinalidad: {
          cop: hogaresFinalidadCop,
          weight: hogaresFinalidadWeight
        },
        hogaresDurabilidad: {
          cop: hogaresDurabilidadCop,
          weight: hogaresDurabilidadWeight
        },
        fbkfActivo: {
          cop: fbkfActivoCop,
          weight: fbkfActivoWeight
        },
        comercioExterior: {
          cop: comercioExteriorCop
        }
      },
      quarterly: {
        labels: quarterlyAxis.labels,
        columnDetails: quarterlyAxis.columnDetails,
        copSeries: quarterlyCopSeries,
        growthSeries: quarterlyGrowthSeries
      },
      conceptualTree: parseConceptualText(conceptRaw),
      commentsMap: parseChartComments(commentsRaw)
    };
  }

  return {
    loadAllPortalData
  };
})();