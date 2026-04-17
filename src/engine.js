// ═══════════════════════════════════════════════════════════
// RAM AUDIT — Motor de Diagnóstico RCM II Determinístico
// Protocolo basado en diagnostico_ts.txt (12 bloques)
// ═══════════════════════════════════════════════════════════

// ── RCM II Consequence Classification (Bloque E, Principio 8) ──
export function rcmConsequence(e) {
  // Cat 1: Seguridad/ambiental
  if (e.c === "Bomba" && e.mf.some(m => m.n.includes("FUGA") || m.n.includes("FILTRACION")))
    return { cat: 1, label: "Seguridad/Ambiental", desc: "Fuga en bomba de proceso — riesgo de derrame ambiental o contacto con fluido peligroso. Tarea mandatoria independiente de costo (RCM II Cat.1).", color: "#C0001E", icon: "🔴", severity: "CRÍTICO" };

  // Cat 2: Operacional — sin redundancia o impacto en línea
  if (e.c === "Molino")
    return { cat: 2, label: "Operacional", desc: "Molino SAG es equipo unitario crítico sin redundancia. Toda detención impacta producción directamente. Costo = reparación + pérdida producción + calidad.", color: "#C0001E", icon: "🔴", severity: "CRÍTICO" };
  if (e.c === "Chancador" && e.disp < 70)
    return { cat: 2, label: "Operacional", desc: `Chancador con disponibilidad ${e.disp}% — detención afecta flujo de proceso completo. Sin redundancia operativa verificada.`, color: "#C0001E", icon: "🔴", severity: "CRÍTICO" };
  if ((e.c === "Bomba") && e.disp < 50)
    return { cat: 2, label: "Operacional", desc: `Bomba con disponibilidad ${e.disp}% — muy por debajo de target operacional (>85%). Cada detención impacta transporte de pulpa/agua de proceso.`, color: "#C0001E", icon: "🔴", severity: "CRÍTICO" };
  if (e.c === "Circuito" || e.c === "Fase")
    return { cat: 2, label: "Operacional", desc: "Sistema completo — detención afecta todos los equipos downstream en cascada.", color: "#A86000", icon: "🟠", severity: "ALTO" };
  if (e.disp < 60)
    return { cat: 2, label: "Operacional", desc: `Disponibilidad ${e.disp}% muy por debajo de target. Impacto directo en producción.`, color: "#C0001E", icon: "🔴", severity: "CRÍTICO" };
  if (e.c === "Alimentador" && e.disp < 70)
    return { cat: 2, label: "Operacional", desc: "Alimentador con disponibilidad sub-óptima — regula flujo de entrada al proceso.", color: "#A86000", icon: "🟠", severity: "ALTO" };
  if (e.c === "Harnero" && e.disp < 75)
    return { cat: 2, label: "Operacional", desc: "Harnero con disponibilidad sub-óptima — clasificación granulométrica afectada.", color: "#A86000", icon: "🟠", severity: "ALTO" };

  // Cat 3: No operacional — redundancia o bajo impacto
  if (e.disp >= 85)
    return { cat: 3, label: "No operacional", desc: `Disponibilidad ${e.disp}% dentro de rango aceptable. Mantención preventiva estándar. Costo tarea justificable ≤ costo reparación directa.`, color: "#22C55E", icon: "🟢", severity: "NORMAL" };
  
  // Default Cat 2 conservador
  return { cat: 2, label: "Operacional (asumida)", desc: `Consecuencia asumida como operacional por ausencia de datos de redundancia (Regla 8, Bloque I). Confirmar si equipo tiene standby operativo.`, color: "#A86000", icon: "🟡", severity: "ALTO" };
}

// ── P-F Interval Calculation (Bloque D + Regla 7) ──
export function calcPF(e) {
  const meses = e.ms.length || 1;
  const evPer30d = Math.round((e.ev / meses) * 10) / 10;
  const hrsPerEv = e.mttr;
  
  let pfDays, stage, desc;
  
  // Classify by event frequency + duration severity
  if (evPer30d > 100 || e.disp < 40) {
    stage = 5; pfDays = 1;
    desc = "Etapa 5 — FALLA CONTINUA. El equipo está en estado de falla funcional permanente. No se trata de un defecto potencial sino de una condición operacional degradada que requiere rediseño o reemplazo mayor.";
  } else if (evPer30d > 30 || e.disp < 55) {
    stage = 4; pfDays = 7;
    desc = "Etapa 4 — CRÍTICO. Frecuencia de falla indica deterioro avanzado o problema sistémico no resuelto. Intervención correctiva urgente ≤7 días. Monitoreo diario obligatorio.";
  } else if (evPer30d > 10 || e.disp < 70) {
    stage = 3; pfDays = 30;
    desc = "Etapa 3 — AVANZADO. Patrón de falla recurrente establecido. Programar intervención correctiva ≤30 días. Investigar causa raíz del modo dominante.";
  } else if (evPer30d > 3 || e.disp < 80) {
    stage = 2; pfDays = 60;
    desc = "Etapa 2 — ESTABLECIDO. Falla ocasional con patrón identificable. Monitoreo semanal + plan preventivo. Oportunidad de intervención antes de degradación severa.";
  } else {
    stage = 1; pfDays = 180;
    desc = "Etapa 1 — INCIPIENTE. Falla esporádica sin patrón claro. Mantención estándar con monitoreo quincenal.";
  }
  
  // Modifiers (Bloque D)
  let mods = [];
  if (e.disp < 50) { pfDays = Math.max(1, Math.round(pfDays * 0.4)); mods.push(`Disponibilidad ${e.disp}% < 50% → comprimir P-F 60%`); }
  else if (e.disp < 65) { pfDays = Math.max(1, Math.round(pfDays * 0.6)); mods.push(`Disponibilidad ${e.disp}% < 65% → comprimir P-F 40%`); }
  if (e.mttr > 20) { pfDays = Math.max(1, Math.round(pfDays * 0.7)); mods.push(`MTTR ${e.mttr.toFixed(1)}h > 20h → comprimir P-F 30%`); }
  if (e.up > 0 && e.pl === 0) { pfDays = Math.max(1, Math.round(pfDays * 0.8)); mods.push("0 mantenciones programadas → comprimir P-F 20%"); }
  
  const monFreq = Math.max(1, Math.round(pfDays / 2));
  
  return { pfDays, stage, desc, monFreq, evPer30d, mods };
}

// ── RCM II Task Strategy (Bloque E + H) ──
export function rcmStrategies(e) {
  const s = [];
  const dom = e.mf[0];
  if (!dom) return s;
  const sec = e.mf[1];
  
  // ── Strategies by dominant failure mode ──
  
  if (dom.n.includes("PRESENCIA METAL")) {
    s.push({
      pri: 1, task: "Optimización sistema detección de metales",
      type: "Rediseño", freq: "Inmediato + continuo",
      just: `${dom.c.toLocaleString()} eventos por presencia de metal (${(dom.c/e.ev*100).toFixed(0)}% del total). El detector de metales es una barrera preventiva cuya alta frecuencia de activación indica: (a) fuente de contaminación metálica upstream no controlada, (b) sensibilidad del detector posiblemente excesiva, o (c) proceso de limpieza post-detección ineficiente.`,
      rcm: "RCM II: Tarea de rediseño — la barrera preventiva actual genera más detención que la que previene. Evaluar relación costo-beneficio entre sensibilidad del detector y pérdida de producción.",
      actions: ["Mapear origen de contaminación metálica (desgaste de revestimientos, pernería suelta, material de voladura)", "Calibrar sensibilidad del detector (evaluar si la sensibilidad actual genera falsos positivos)", "Instalar detector secundario upstream para detección temprana", "Implementar protocolo de limpieza rápida post-detección (reducir MTTR)"]
    });
  }
  
  if (dom.n.includes("ENCLAVAMIENTO") || (sec && sec.n.includes("ENCLAVAMIENTO"))) {
    const enc = dom.n.includes("ENCLAVAMIENTO") ? dom : sec;
    s.push({
      pri: dom.n.includes("ENCLAVAMIENTO") ? 1 : 2,
      task: "Revisión integral de lógica de enclavamientos",
      type: "Rediseño + CBM", freq: "Una vez + trimestral",
      just: `${enc.c.toLocaleString()} trips por enclavamiento (${enc.h.toLocaleString()} hrs perdidas). Alta frecuencia de trips indica: (a) setpoints PLC desajustados, (b) sensores entregando señales erróneas, (c) condición de proceso real que activa protecciones legítimamente.`,
      rcm: "RCM II: Si los enclavamientos son legítimos → investigar causa raíz de la condición que los activa. Si son espurios → rediseñar lógica PLC. No deshabilitar enclavamientos sin análisis de consecuencia de seguridad.",
      actions: ["Auditar lógica PLC: documentar cada condición de trip y evaluar si el setpoint es correcto", "Verificar calibración de sensores que disparan enclavamientos", "Analizar historial: ¿los trips ocurren en condiciones específicas (turno, carga, temperatura)?", "Implementar alarma pre-trip (warning antes de shutdown) donde sea factible"]
    });
  }
  
  if (dom.n.includes("SOBRECARGA")) {
    s.push({
      pri: 1, task: "Control predictivo de alimentación",
      type: "CBM + Rediseño", freq: "Continuo",
      just: `${dom.c.toLocaleString()} sobrecargas minerales registradas. La sobrecarga es prevenible con control de alimentación adecuado. Indica: (a) variabilidad granulométrica no controlada, (b) alimentación excesiva, (c) capacidad del equipo insuficiente para la condición de operación.`,
      rcm: "RCM II: Tarea proactiva de monitoreo basado en condición (CBM) — implementar control feedforward que anticipe la sobrecarga.",
      actions: ["Implementar control de carga basado en potencia consumida (kW) con alarma pre-sobrecarga", "Evaluar si la capacidad nominal del equipo es adecuada para el throughput actual", "Instalar sensor de nivel/peso en tolva de alimentación con interlock graduado", "Documentar granulometría de alimentación vs. diseño"]
    });
  }
  
  if (dom.n.includes("DESALINEAMIENTO") || dom.n.includes("DESALINEA")) {
    s.push({
      pri: 1, task: "Programa de alineación de correas",
      type: "Preventiva", freq: "Mensual",
      just: `${dom.c} eventos de desalineamiento (${dom.h.toLocaleString()} hrs). El desalineamiento crónico de cinta indica: (a) desgaste de polines guía, (b) tensión de cinta incorrecta, (c) carga descentrada, (d) estructura con deflexión.`,
      rcm: "RCM II: Tarea preventiva programada — costo de inspección y ajuste mensual << costo de detenciones por desalineamiento.",
      actions: ["Inspección y reemplazo de polines guía desgastados", "Verificar tensión de cinta con tensiómetro", "Evaluar distribución de carga en chute de alimentación", "Instalar sensor de desalineamiento con alarma pre-trip"]
    });
  }
  
  if (dom.n.includes("ATOLLO")) {
    s.push({
      pri: 1, task: "Rediseño de chutes y puntos de transferencia",
      type: "Rediseño", freq: "Proyecto",
      just: `${dom.c} atollos registrados (${dom.h.toLocaleString()} hrs). Atollo recurrente = problema de diseño, no de mantenimiento. Causas típicas: ángulo de chute insuficiente, material húmedo adherente, ausencia de sistemas anti-atollo.`,
      rcm: "RCM II: Rediseño obligatorio cuando la tarea preventiva no puede reducir la frecuencia de falla a niveles aceptables.",
      actions: ["Evaluar ángulo de chutes vs. ángulo de reposo del material", "Instalar revestimientos anti-adherentes (UHMW o cerámicos)", "Implementar sistema de air cannons o vibradores en puntos críticos", "Monitorear humedad de mineral como predictor de atollo"]
    });
  }
  
  if (dom.n.includes("ALTURA CARGA") || dom.n.includes("NIVEL")) {
    s.push({
      pri: 1, task: "Optimización de control de nivel",
      type: "CBM", freq: "Continuo",
      just: `${dom.c} eventos por condición de nivel (${dom.h.toLocaleString()} hrs). Indica control de inventario de proceso deficiente.`,
      rcm: "RCM II: Tarea de monitoreo basado en condición — sensor de nivel con control automático de alimentación.",
      actions: ["Verificar calibración de sensores de nivel", "Implementar control automático de alimentación basado en nivel", "Evaluar capacidad de surge/buffer entre etapas"]
    });
  }
  
  if (dom.n.includes("FALLA ELECTRIC") || dom.n.includes("ELECTRICA")) {
    s.push({
      pri: 1, task: "Programa de mantenimiento eléctrico predictivo",
      type: "CBM", freq: "Mensual",
      just: `${dom.c} fallas eléctricas (${dom.h.toLocaleString()} hrs). Requiere monitoreo de condición eléctrica sistemático.`,
      rcm: "RCM II: Tarea CBM — termografía + megado + análisis de calidad de energía.",
      actions: ["Termografía infrarroja mensual en tableros y conexiones", "Megado de aislación trimestral", "Análisis de calidad de energía (desbalance de tensión, armónicos)", "Inspección de conexiones y apriete de bornes"]
    });
  }
  
  if (dom.n.includes("SIN CARGA") || dom.n.includes("DISPONIBILIDAD")) {
    s.push({
      pri: 2, task: "Análisis de dependencias operacionales",
      type: "Estudio", freq: "Una vez",
      just: `${dom.c} detenciones por condición externa (sin carga / disponibilidad). El equipo no falla — se detiene por problemas upstream o downstream.`,
      rcm: "RCM II: No es falla del equipo. Evaluar buffer, redundancia y coordinación operacional del circuito.",
      actions: ["Mapear dependencias operacionales del equipo en el circuito", "Evaluar capacidad de buffer entre etapas", "Cuantificar impacto de detenciones cascada"]
    });
  }
  
  // ── General strategies based on metrics ──
  if (e.mttr > 15) {
    s.push({
      pri: s.length + 1, task: "Programa de reducción de MTTR",
      type: "Mejora", freq: "Continuo",
      just: `MTTR = ${e.mttr.toFixed(1)} hrs (P90 = ${e.p90} hrs, máximo = ${e.mx} hrs). Tiempos de reparación elevados indican: falta de repuestos disponibles, procedimientos de mantención no estandarizados, acceso difícil al equipo, o falta de personal calificado.`,
      rcm: "RCM II: Mejora de mantenibilidad — no cambia la frecuencia de falla pero reduce la consecuencia.",
      actions: ["Identificar las 3 detenciones más largas y analizar causa de la duración", "Verificar disponibilidad de repuestos críticos en bodega (kit de emergencia)", "Estandarizar procedimientos de intervención con tiempos objetivo", "Pre-posicionar herramientas y equipos de levante"]
    });
  }
  
  if (e.pl === 0 && e.up > 10) {
    s.push({
      pri: s.length + 1, task: "Establecer programa de mantención planificada",
      type: "Preventiva", freq: "Según P-F",
      just: `${e.up} detenciones no planificadas vs. ${e.pl} planificadas (ratio ${e.up}:${e.pl || 1}). Programa 100% reactivo — el peor escenario de mantenimiento.`,
      rcm: "RCM II: Transición a mantención basada en condición. Frecuencia de inspección = P-F/2.",
      actions: ["Establecer ruta de inspección operacional diaria", "Implementar monitoreo básico (vibración, temperatura, corriente)", "Definir frecuencias de mantención preventiva por componente crítico"]
    });
  }
  
  return s;
}

// ── Health Index Calculation ──
export function calcHI(e) {
  const d = e.disp;
  if (d >= 90) return Math.min(95, Math.round(d));
  if (d >= 75) return Math.round(60 + ((d - 75) / 15) * 20);
  if (d >= 50) return Math.round(40 + ((d - 50) / 25) * 20);
  return Math.round(Math.max(5, d * 0.8));
}

export const hiColor = v => v >= 80 ? "#22C55E" : v >= 60 ? "#A86000" : v >= 40 ? "#f87171" : "#C0001E";
export const hiLabel = v => v >= 80 ? "NORMAL" : v >= 60 ? "ALERTA" : v >= 40 ? "RIESGO" : "CRÍTICO";

// ── Full diagnostic report generation ──
export function generateDiagnostic(e) {
  const hi = calcHI(e);
  const rcm = rcmConsequence(e);
  const pf = calcPF(e);
  const strategies = rcmStrategies(e);
  
  const totalMfC = e.mf.reduce((s, m) => s + m.c, 0);
  const totalMfH = e.mf.reduce((s, m) => s + m.h, 0);
  
  // Pareto
  let acum = 0;
  const pareto = e.mf.map(m => {
    const pct = m.c / totalMfC * 100;
    acum += pct;
    return { ...m, pct: Math.round(pct * 10) / 10, acum: Math.round(acum * 10) / 10, top80: acum <= 80 };
  });
  
  // Pareto by hours
  let acumH = 0;
  const paretoH = [...e.mf].sort((a, b) => b.h - a.h).map(m => {
    const pct = totalMfH > 0 ? m.h / totalMfH * 100 : 0;
    acumH += pct;
    return { ...m, pctH: Math.round(pct * 10) / 10, acumH: Math.round(acumH * 10) / 10, top80H: acumH <= 80 };
  });
  
  return { hi, rcm, pf, strategies, pareto, paretoH, totalMfC, totalMfH };
}
