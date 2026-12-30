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

  while (cursor < svg.length) {
    if (svg[cursor] !== '<') {
      const end = svg.indexOf('<', cursor);
      const text = svg.slice(cursor, end < 0 ? svg.length : end);
      if (text.trim()) return { ok: false, error: 'SVG text content is not supported.' };
      cursor = end < 0 ? svg.length : end;
      continue;
    }

    const end = findTagEnd(svg, cursor + 1);
    if (end < 0) return { ok: false, error: 'SVG markup is invalid or unsupported.' };
    const body = svg.slice(cursor + 1, end).trim();
    cursor = end + 1;
    if (!body || body.startsWith('!') || body.startsWith('?')) {
      return { ok: false, error: 'SVG declarations and comments are not supported.' };
    }

    if (body.startsWith('/')) {
      const closingTag = /^\/([A-Za-z][A-Za-z0-9]*)\s*$/.exec(body);
      if (!closingTag || stack.pop() !== closingTag[1]) {
        return { ok: false, error: 'SVG element nesting is invalid.' };
      }
      output.push(`</${closingTag[1]}>`);
      continue;
    }

    const selfClosing = /\/\s*$/.test(body);
    const openingBody = selfClosing ? body.replace(/\/\s*$/, '').trimEnd() : body;
    const nameMatch = /^([A-Za-z][A-Za-z0-9]*)([\s\S]*)$/.exec(openingBody);
    if (!nameMatch) return { ok: false, error: 'SVG element name is invalid.' };
    const [, name, attributeSource] = nameMatch;
    const attributes = parseAttributes(attributeSource);
    if (
      !SVG_TAGS.has(name) ||
      !attributes ||
      (name === 'svg' && (rootSeen || stack.length > 0)) ||
      (name !== 'svg' && (!rootSeen || stack.length === 0))
    ) {
      return { ok: false, error: 'SVG contains unsupported or unsafe content.' };
    }

    elementCount += 1;
    if (elementCount > MAX_SVG_ELEMENTS) {
      return { ok: false, error: 'SVG contains too many elements.' };
    }

    const attributeMap = new Map(attributes.map(([attribute, value]) => [attribute, value]));
    if (name === 'svg') {
      if (attributeMap.get('xmlns') !== SVG_NAMESPACE) {
        return { ok: false, error: 'SVG must use the standard SVG namespace.' };
      }
      rootSeen = true;
    } else if (attributeMap.has('xmlns')) {
      return { ok: false, error: 'SVG namespace declarations are only allowed on the root.' };
    }

    for (const [attribute, value] of attributes) {
      if (attribute === 'id') {
        if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(value) || ids.has(value)) {
          return { ok: false, error: 'SVG element IDs are invalid or duplicated.' };
        }
        ids.add(value);
      }

      if (attribute === 'xmlns') continue;
      if (/url\s*\(/i.test(value)) {
        const reference = /^url\(\s*#([A-Za-z_][A-Za-z0-9_.-]*)\s*\)$/i.exec(value);
        if (!reference || !SVG_REFERENCE_ATTRIBUTES.has(attribute)) {
          return { ok: false, error: 'SVG external references are not allowed.' };
        }
        references.push(reference[1]);
      } else if (/(?:https?:|\/\/|javascript:|data:|file:|@import|expression\s*\()/i.test(value)) {
        return { ok: false, error: 'SVG external references are not allowed.' };
      }
    }

    output.push(`<${name}${attributes.map(([attribute, value, quote]) =>
      ` ${attribute}=${quote}${value}${quote}`).join('')}${selfClosing ? '/>' : '>'}`);
    if (!selfClosing) stack.push(name);
  }

  if (!rootSeen || stack.length > 0 || !ids.size && references.length > 0) {
    return { ok: false, error: 'SVG document structure is invalid.' };
  }
  if (references.some((reference) => !ids.has(reference))) {
    return { ok: false, error: 'SVG references must point to an element in the same file.' };
  }
  return { ok: true, svg: output.join('') };
}
