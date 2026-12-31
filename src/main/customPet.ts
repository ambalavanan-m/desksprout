const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set([
  'svg',
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'defs',
  'linearGradient',
  'radialGradient',
  'stop',
  'clipPath',
]);
const SVG_ATTRIBUTES = new Set([
  'xmlns',
  'id',
  'viewBox',
  'width',
  'height',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'd',
  'points',
  'fill',
  'fill-rule',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'opacity',
  'transform',
  'gradientUnits',
  'gradientTransform',
  'spreadMethod',
  'offset',
  'stop-color',
  'stop-opacity',
  'clipPathUnits',
  'clip-path',
  'preserveAspectRatio',
  'vector-effect',
]);
const SVG_REFERENCE_ATTRIBUTES = new Set(['fill', 'stroke', 'clip-path']);
const MAX_SVG_ELEMENTS = 10000;
const MAX_SVG_DEPTH = 64;
const MAX_GRADIENT_STOPS = 128;
const MAX_TRANSFORM_LENGTH = 2048;
const MAX_TRANSFORM_OPERATIONS = 16;

export type CustomSvgResult =
  | { ok: true; svg: string }
  | { ok: false; error: string };

function findTagEnd(svg: string, start: number): number {
  let quote = '';
  for (let index = start; index < svg.length; index += 1) {
    const character = svg[index];
    if (quote) {
      if (character === quote) quote = '';
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === '>') {
      return index;
    } else if (character === '<') {
      return -1;
    }
  }
  return -1;
}

function svgError(svg: string, index: number, tag: string | null, reason: string): CustomSvgResult {
  const line = svg.slice(0, index).split('\n').length;
  const location = tag ? ` <${tag}>` : '';
  return { ok: false, error: `Line ${line}${location}: ${reason}` };
}

function parseAttributes(source: string): Array<[string, string, string]> | null {
  const attributes: Array<[string, string, string]> = [];
  const seen = new Set<string>();
  let index = 0;

  while (index < source.length) {
    while (/\s/.test(source[index] ?? '')) index += 1;
    if (index >= source.length) break;

    const nameMatch = /^[A-Za-z_][A-Za-z0-9_.-]*/.exec(source.slice(index));
    if (!nameMatch) return null;
    const name = nameMatch[0];
    index += name.length;
    while (/\s/.test(source[index] ?? '')) index += 1;
    if (source[index] !== '=') return null;
    index += 1;
    while (/\s/.test(source[index] ?? '')) index += 1;

    const quote = source[index];
    if (quote !== '"' && quote !== "'") return null;
    index += 1;
    const end = source.indexOf(quote, index);
    if (end < 0) return null;
    const value = source.slice(index, end);
    index = end + 1;

    if (
      seen.has(name) ||
      !SVG_ATTRIBUTES.has(name) ||
      /^on/i.test(name) ||
      value.length > 100000 ||
      /[&<\u0000-\u001f]/.test(value)
    ) {
      return null;
    }
    seen.add(name);
    attributes.push([name, value, quote]);
  }

  return attributes;
}

export function sanitizeCustomPetSvg(input: string): CustomSvgResult {
  if (!input.trim() || input.length > 2 * 1024 * 1024) {
    return { ok: false, error: 'SVG is empty or exceeds the 2 MB limit.' };
  }

  const svg = input.replace(/^\uFEFF/, '');
  const stack: string[] = [];
  const ids = new Set<string>();
  const references: string[] = [];
  const output: string[] = [];
  let cursor = 0;
  let rootSeen = false;
  let elementCount = 0;
  let gradientStopCount = 0;

  while (cursor < svg.length) {
    if (svg[cursor] !== '<') {
      const end = svg.indexOf('<', cursor);
      const text = svg.slice(cursor, end < 0 ? svg.length : end);
      if (text.trim()) return svgError(svg, cursor, stack[stack.length - 1] ?? null, 'Text content is not supported.');
      cursor = end < 0 ? svg.length : end;
      continue;
    }

    const tagStart = cursor;
    const end = findTagEnd(svg, cursor + 1);
    if (end < 0) return svgError(svg, tagStart, null, 'Markup is invalid; check the opening tag and quotes.');
    const body = svg.slice(cursor + 1, end).trim();
    cursor = end + 1;
    if (!body || body.startsWith('!') || body.startsWith('?')) {
      return svgError(svg, tagStart, null, 'Declarations and comments are not supported; remove this markup.');
    }

    if (body.startsWith('/')) {
      const closingTag = /^\/([A-Za-z][A-Za-z0-9]*)\s*$/.exec(body);
      const closingName = closingTag?.[1] ?? null;
      if (!closingTag || stack.pop() !== closingTag[1]) {
        return svgError(svg, tagStart, closingName, 'Closing tag does not match the currently open element.');
      }
      output.push(`</${closingTag[1]}>`);
      continue;
    }

    const selfClosing = /\/\s*$/.test(body);
    const openingBody = selfClosing ? body.replace(/\/\s*$/, '').trimEnd() : body;
    const nameMatch = /^([A-Za-z][A-Za-z0-9]*)([\s\S]*)$/.exec(openingBody);
    if (!nameMatch) return svgError(svg, tagStart, null, 'Element name is invalid.');
    const [, name, attributeSource] = nameMatch;
    const attributes = parseAttributes(attributeSource);
    if (!SVG_TAGS.has(name)) {
      return svgError(svg, tagStart, name, 'This element is not allowed. Use only supported static SVG shapes and gradients.');
    }
    if (!attributes) {
      return svgError(svg, tagStart, name, 'An attribute is malformed, duplicated, or not on the safe allowlist.');
    }
    if ((name === 'svg' && (rootSeen || stack.length > 0)) || (name !== 'svg' && (!rootSeen || stack.length === 0))) {
      return svgError(svg, tagStart, name, 'SVG elements must be inside one root <svg> element.');
    }

    elementCount += 1;
    if (elementCount > MAX_SVG_ELEMENTS) {
      return svgError(svg, tagStart, name, `Maximum of ${MAX_SVG_ELEMENTS} elements exceeded.`);
    }
    if (name === 'stop') {
      gradientStopCount += 1;
      if (gradientStopCount > MAX_GRADIENT_STOPS) {
        return svgError(svg, tagStart, name, `Maximum of ${MAX_GRADIENT_STOPS} gradient stops exceeded.`);
      }
    }
    if (!selfClosing && stack.length >= MAX_SVG_DEPTH) {
      return svgError(svg, tagStart, name, `Nested SVG depth exceeds the limit of ${MAX_SVG_DEPTH}.`);
    }

    const attributeMap = new Map(attributes.map(([attribute, value]) => [attribute, value]));
    if (name === 'svg') {
      if (attributeMap.get('xmlns') !== SVG_NAMESPACE) {
        return svgError(svg, tagStart, name, 'Use the standard SVG namespace on the root element.');
      }
      rootSeen = true;
    } else if (attributeMap.has('xmlns')) {
      return svgError(svg, tagStart, name, 'Namespace declarations are only allowed on the root <svg>.');
    }

    for (const [attribute, value] of attributes) {
      if (attribute === 'id') {
        if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(value) || ids.has(value)) {
          return svgError(svg, tagStart, name, 'IDs must be valid and unique within the file.');
        }
        ids.add(value);
      }

      if (attribute === 'transform' || attribute === 'gradientTransform') {
        const operations = value.match(/[A-Za-z]+\s*\(/g)?.length ?? 0;
        if (value.length > MAX_TRANSFORM_LENGTH || operations > MAX_TRANSFORM_OPERATIONS) {
          return svgError(
            svg,
            tagStart,
            name,
            `Transform chains are limited to ${MAX_TRANSFORM_OPERATIONS} operations and ${MAX_TRANSFORM_LENGTH} characters.`,
          );
        }
      }

      if (attribute === 'xmlns') continue;
      if (/url\s*\(/i.test(value)) {
        const reference = /^url\(\s*#([A-Za-z_][A-Za-z0-9_.-]*)\s*\)$/i.exec(value);
        if (!reference || !SVG_REFERENCE_ATTRIBUTES.has(attribute)) {
          return svgError(svg, tagStart, name, 'Only local url(#id) references are allowed.');
        }
        references.push(reference[1]);
      } else if (/(?:https?:|\/\/|javascript:|data:|file:|@import|expression\s*\()/i.test(value)) {
        return svgError(svg, tagStart, name, 'External URLs and executable references are not allowed.');
      }
    }

    output.push(`<${name}${attributes.map(([attribute, value, quote]) =>
      ` ${attribute}=${quote}${value}${quote}`).join('')}${selfClosing ? '/>' : '>'}`);
    if (!selfClosing) stack.push(name);
  }

  if (!rootSeen || stack.length > 0 || !ids.size && references.length > 0) {
    return svgError(svg, svg.length, stack[stack.length - 1] ?? 'svg', 'Document structure is incomplete or invalid.');
  }
  if (references.some((reference) => !ids.has(reference))) {
    return svgError(svg, svg.length, 'svg', 'Every url(#id) reference must match an ID in the same file.');
  }
  return { ok: true, svg: output.join('') };
}
