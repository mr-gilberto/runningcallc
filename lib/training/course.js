// Minetti et al. (2002), J Appl Physiol 93:1039–1046.
// https://doi.org/10.1152/japplphysiol.01177.2001
// Energy-cost simulation, not a validated prediction of race performance.
export const COURSE_LIMITS = Object.freeze({
  maxBytes: 5 * 1024 * 1024,
  maxPoints: 50000,
  maxResampledSegments: 100000,
  sampleSpacingM: 30,
  elevationDeadbandM: 3,
  maxInputGapM: 500,
  maxSimulationGrade: .08,
  minEnergyFactor: .9,
  maxEnergyFactor: 1.25,
});

const GPX_NAMESPACES = ['', 'http://www.topografix.com/GPX/1/0', 'http://www.topografix.com/GPX/1/1'];
const LABEL = 'Escenario energético para la misma distancia · no es un pronóstico validado';
const NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const NAME = '(?:[A-Za-z_][\\w.-]*:)?[A-Za-z_][\\w.-]*';

/** @typedef {{documentElement: unknown, getElementsByTagName: (name: string) => {length: number}, getElementsByTagNameNS?: (namespace: string, name: string) => {length: number}}} XmlDocument */
/** @typedef {{parseFromString: (text: string, mime: 'application/xml') => XmlDocument}} XmlParser */
/** @typedef {XmlParser | (new () => XmlParser) | null} GpxParser */

function numeric(value, label, min, max) {
  const text = typeof value === 'string' ? value.trim() : '';
  const number = NUMBER.test(text) ? Number(text) : NaN;
  if (!Number.isFinite(number) || number < min || number > max) throw new Error(`${label} no válida en el GPX.`);
  return number;
}

function decodeXml(text) {
  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)/.test(text)) throw new Error('Entidad XML no válida.');
  return text.replace(/&([^;]+);/g, (_, entity) => {
    const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    if (entity in named) return named[entity];
    const code = entity.startsWith('#x') ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    if (!Number.isInteger(code) || code < 1 || code > 0x10ffff || code >= 0xd800 && code <= 0xdfff || code < 32 && ![9, 10, 13].includes(code)) throw new Error('Carácter XML no válido.');
    return String.fromCodePoint(code);
  });
}

/** A bounded GPX/XML reader for Node and browsers, with optional native validation.
 * No DTDs, external entities or network access. Namespace and nesting are checked;
 * only direct GPX trk/trkseg/trkpt/ele children contribute to a route.
 * @param {string} text
 * @param {GpxParser} [parser]
 */
export function parseGpxTrack(text, parser = globalThis.DOMParser) {
  if (typeof text !== 'string') throw new Error('Selecciona un archivo GPX con puntos de recorrido.');
  if (text.length > COURSE_LIMITS.maxBytes || new TextEncoder().encode(text).byteLength > COURSE_LIMITS.maxBytes) throw new Error('El GPX supera el límite de 5 MiB.');
  if (!text.trim()) throw new Error('Selecciona un archivo GPX con puntos de recorrido.');
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('El GPX no puede contener DTD ni entidades externas.');
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) throw new Error('Carácter XML no válido.');
  if (parser) {
    const instance = typeof parser === 'function' ? new parser() : parser;
    if (typeof instance.parseFromString !== 'function') throw new Error('El lector XML no es válido.');
    const document = instance.parseFromString(text, 'application/xml');
    if (!document?.documentElement || document.getElementsByTagName('parsererror').length || document.getElementsByTagNameNS?.('*', 'parsererror').length) throw new Error('El archivo no contiene XML válido.');
  }
  const tracks = [], stack = [];
  let position = 0, rootSeen = false, rootClosed = false, rootNamespace = '', pointCount = 0;
  const tokenPattern = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+/g;
  for (const match of text.matchAll(tokenPattern)) {
    if (match.index !== position) throw new Error('El archivo no contiene XML válido.');
    const token = match[0]; position += token.length;
    if (token.startsWith('<!--')) {
      if (token.slice(4, -3).includes('--')) throw new Error('Comentario XML no válido.');
      continue;
    }
    if (token.startsWith('<?')) {
      if (/^<\?xml\s/i.test(token) && rootSeen) throw new Error('Declaración XML fuera de lugar.');
      continue;
    }
    if (!token.startsWith('<') || token.startsWith('<![CDATA[')) {
      const value = token.startsWith('<![CDATA[') ? token.slice(9, -3) : decodeXml(token);
      if (!stack.length && value.replace(/^\uFEFF/, '').trim()) throw new Error('Texto fuera de la raíz GPX.');
      if (stack.at(-1)?.elevation) stack.at(-1).text += value;
      continue;
    }
    if (token.startsWith('</')) {
      const closing = token.match(new RegExp(`^</(${NAME})\\s*>$`));
      const node = stack.pop();
      if (!closing || !node || node.name !== closing[1]) throw new Error('Etiquetas XML sin cerrar o desordenadas.');
      if (node.elevation) node.point.elevationM = numeric(node.text, 'Altitud', -500, 9000);
      if (!stack.length) rootClosed = true;
      continue;
    }
    const opening = token.match(new RegExp(`^<(${NAME})([\\s\\S]*?)(/?)>$`));
    if (!opening) throw new Error('Etiqueta XML no válida.');
    const [, name, attributeText, selfClosing] = opening;
    const attributes = Object.create(null);
    let remaining = attributeText;
    const attributePattern = new RegExp(`^\\s+(${NAME})\\s*=\\s*("[^"]*"|'[^']*')`);
    while (remaining.trim()) {
      const attribute = remaining.match(attributePattern);
      if (!attribute || attribute[2].includes('<') || attribute[1] in attributes) throw new Error('Atributos XML no válidos.');
      attributes[attribute[1]] = decodeXml(attribute[2].slice(1, -1));
      remaining = remaining.slice(attribute[0].length);
    }
    const parent = stack.at(-1);
    const namespaces = { ...(parent?.namespaces || { xml: 'http://www.w3.org/XML/1998/namespace' }) };
    for (const [key, value] of Object.entries(attributes)) {
      if (key === 'xmlns') namespaces[''] = value;
      else if (key.startsWith('xmlns:')) namespaces[key.slice(6)] = value;
    }
    const parts = name.split(':'), prefix = parts.length === 2 ? parts[0] : '';
    if (prefix && !namespaces[prefix]) throw new Error('Prefijo XML sin espacio de nombres.');
    const namespace = namespaces[prefix] || '', local = parts.at(-1);
    if (!parent) {
      if (rootSeen || rootClosed || local !== 'gpx' || !GPX_NAMESPACES.includes(namespace)) throw new Error('El XML debe tener una única raíz GPX.');
      rootSeen = true; rootNamespace = namespace;
    }
    const isGpx = namespace === rootNamespace;
    const node = { name, local, namespaces, isGpx, track: null, point: null, elevation: false, text: '' };
    if (isGpx && local === 'trkseg' && parent?.isGpx && parent.local === 'trk') {
      node.track = []; tracks.push(node.track);
    } else if (isGpx && local === 'trkpt' && parent?.track) {
      if (++pointCount > COURSE_LIMITS.maxPoints) throw new Error('El GPX supera el límite de 50 000 puntos.');
      node.point = { lat: numeric(attributes.lat, 'Latitud', -90, 90), lon: numeric(attributes.lon, 'Longitud', -180, 180), elevationM: null };
      parent.track.push(node.point);
    } else if (isGpx && local === 'ele' && parent?.point) {
      if (parent.hasElevation) throw new Error('Un punto GPX no puede tener dos altitudes.');
      parent.hasElevation = true; node.point = parent.point; node.elevation = true;
    }
    if (selfClosing) {
      if (node.elevation) throw new Error('La altitud GPX está vacía.');
      if (!parent) rootClosed = true;
    } else stack.push(node);
  }
  if (position !== text.length || stack.length || !rootSeen || !rootClosed) throw new Error('El archivo no contiene XML completo.');
  if (!tracks.some(track => track.length >= 2)) throw new Error('El GPX necesita un trkseg con al menos dos puntos.');
  return tracks;
}

function haversineM(first, second) {
  const radians = degrees => degrees * Math.PI / 180;
  const latitude = radians(second.lat - first.lat), longitude = radians(second.lon - first.lon);
  const a = Math.sin(latitude / 2) ** 2 + Math.cos(radians(first.lat)) * Math.cos(radians(second.lat)) * Math.sin(longitude / 2) ** 2;
  return 6371008.8 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}

export function minettiCost(grade) {
  if (typeof grade !== 'number' || !Number.isFinite(grade) || Math.abs(grade) > .45) throw new Error('La pendiente debe estar entre −45 % y 45 %.');
  return 155.4 * grade ** 5 - 30.4 * grade ** 4 - 43.3 * grade ** 3 + 46.3 * grade ** 2 + 19.5 * grade + 3.6;
}

function resampleElevations(track, cumulative, count, hasElevation) {
  const total = cumulative.at(-1), samples = [];
  let index = 1;
  for (let sample = 0; sample <= count; sample++) {
    const distanceM = total * sample / count;
    while (index < track.length - 1 && cumulative[index] <= distanceM) index++;
    const span = cumulative[index] - cumulative[index - 1];
    const fraction = span > 0 ? (distanceM - cumulative[index - 1]) / span : 0;
    const elevationM = hasElevation ? track[index - 1].elevationM + fraction * (track[index].elevationM - track[index - 1].elevationM) : null;
    samples.push({ distanceM, elevationM });
  }
  // Three-point median suppresses isolated spikes; endpoints stay observed.
  return samples.map((sample, index) => !hasElevation || index === 0 || index === samples.length - 1 ? sample : {
    ...sample, elevationM: [samples[index - 1].elevationM, sample.elevationM, samples[index + 1].elevationM].sort((a, b) => a - b)[1],
  });
}

function elevationTotals(samples) {
  let anchor = samples[0].elevationM, ascentM = 0, descentM = 0;
  for (const { elevationM } of samples.slice(1)) {
    const delta = elevationM - anchor;
    if (Math.abs(delta) >= COURSE_LIMITS.elevationDeadbandM) {
      if (delta > 0) ascentM += delta; else descentM -= delta;
      anchor = elevationM;
    }
  }
  return { ascentM, descentM };
}

/** Distances are horizontal haversine lengths. Interpolation only spans known
 * elevations inside one trkseg; missing elevations are never filled with zero.
 * Filtering, 3 m deadband and eligibility limits are explicit product guards.
 * @param {string} text
 * @param {GpxParser} [parser]
 */
export function analyseGpx(text, parser) {
  const tracks = parseGpxTrack(text, parser), warnings = [], segments = [];
  const pointCount = tracks.reduce((count, track) => count + track.length, 0);
  const hasElevation = tracks.every(track => track.every(point => point.elevationM !== null));
  let distanceM = 0, ascentM = 0, descentM = 0, energy = 0, inputGap = false, steep = false;
  for (const [trackSegment, track] of tracks.entries()) {
    if (track.length < 2) continue;
    const cumulative = [0];
    for (let index = 1; index < track.length; index++) {
      const length = haversineM(track[index - 1], track[index]);
      if (length > COURSE_LIMITS.maxInputGapM) inputGap = true;
      cumulative.push(cumulative.at(-1) + length);
    }
    const total = cumulative.at(-1);
    if (total < .01) continue;
    const count = Math.max(1, Math.round(total / COURSE_LIMITS.sampleSpacingM));
    if (segments.length + count > COURSE_LIMITS.maxResampledSegments) throw new Error('El GPX tiene demasiada distancia para analizarlo con este límite de muestreo.');
    const samples = resampleElevations(track, cumulative, count, hasElevation);
    if (hasElevation) {
      const totals = elevationTotals(samples); ascentM += totals.ascentM; descentM += totals.descentM;
    }
    for (let index = 1; index < samples.length; index++) {
      const length = samples[index].distanceM - samples[index - 1].distanceM;
      const rise = hasElevation ? samples[index].elevationM - samples[index - 1].elevationM : null;
      const grade = hasElevation ? rise / length : null;
      segments.push({ trackSegment, distanceM: length, grade });
      if (hasElevation) {
        if (Math.abs(grade) > COURSE_LIMITS.maxSimulationGrade) steep = true;
        else energy += minettiCost(grade) * Math.hypot(length, rise);
      }
    }
    distanceM += total;
  }
  if (distanceM < 1) throw new Error('El GPX no tiene desplazamiento suficiente para medir un recorrido.');
  if (!hasElevation) warnings.push('Faltan altitudes: D+, D− y escenario energético no están disponibles. No se han completado con cero.');
  else warnings.push('D+ y D− son aproximados: muestreo cercano a 30 m, mediana de tres puntos y umbral de 3 m; pueden omitirse ondulaciones pequeñas.');
  if (tracks.length > 1) warnings.push('Los trkseg se analizan por separado; no se añade distancia ni desnivel entre ellos.');
  if (inputGap) warnings.push('Hay más de 500 m entre lecturas: la resolución es insuficiente para simular el recorrido.');
  if (steep) warnings.push('Hay pendientes superiores al 8 %: quedan fuera del escenario conservador para carretera.');
  let energyFactor = hasElevation && !steep && !inputGap ? energy / (minettiCost(0) * distanceM) : null;
  if (energyFactor !== null && Math.abs(energyFactor - 1) < 1e-12) energyFactor = 1;
  if (energyFactor !== null && (energyFactor < COURSE_LIMITS.minEnergyFactor || energyFactor > COURSE_LIMITS.maxEnergyFactor)) {
    warnings.push('El cambio energético queda fuera del límite del producto (−10 % a +25 %); no se convierte a tiempo.');
    energyFactor = null;
  }
  warnings.push('No se modelan firme, viento, calor, altitud sobre el mar, técnica de bajada ni fatiga. Minetti describe coste energético, no valida un pronóstico individual.');
  return { distanceKm: distanceM / 1000, ascentM: hasElevation ? ascentM : null, descentM: hasElevation ? descentM : null, pointCount, segments, energyFactor, simulationEligible: energyFactor !== null, warnings };
}

/** flatSeconds must describe the same distance. D+ alone cannot identify time. */
export function simulateCourse(flatSeconds, route) {
  if (typeof flatSeconds !== 'number' || !Number.isFinite(flatSeconds) || flatSeconds <= 0) throw new Error('Introduce un tiempo positivo en segundos.');
  if (!route || !Number.isFinite(route.distanceKm) || route.distanceKm <= 0 || !Array.isArray(route.warnings)) throw new Error('Analiza primero un recorrido GPX válido.');
  const factor = route.energyFactor;
  const valid = route.simulationEligible === true && typeof factor === 'number' && Number.isFinite(factor) && factor >= COURSE_LIMITS.minEnergyFactor && factor <= COURSE_LIMITS.maxEnergyFactor;
  return { seconds: valid ? flatSeconds * factor : null, energyFactor: valid ? factor : null, label: LABEL, warnings: [...route.warnings] };
}
