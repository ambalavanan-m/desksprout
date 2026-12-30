interface UnitDefinition {
  group: 'length' | 'mass' | 'temperature' | 'time';
  factor?: number;
  canonical: string;
}

const UNITS: Record<string, UnitDefinition> = {
  m: { group: 'length', factor: 1, canonical: 'm' },
  meter: { group: 'length', factor: 1, canonical: 'm' },
  meters: { group: 'length', factor: 1, canonical: 'm' },
  km: { group: 'length', factor: 1000, canonical: 'km' },
  kilometer: { group: 'length', factor: 1000, canonical: 'km' },
  kilometers: { group: 'length', factor: 1000, canonical: 'km' },
  mi: { group: 'length', factor: 1609.344, canonical: 'mi' },
  mile: { group: 'length', factor: 1609.344, canonical: 'mi' },
  miles: { group: 'length', factor: 1609.344, canonical: 'mi' },
  ft: { group: 'length', factor: 0.3048, canonical: 'ft' },
  cm: { group: 'length', factor: 0.01, canonical: 'cm' },
  kg: { group: 'mass', factor: 1, canonical: 'kg' },
  g: { group: 'mass', factor: 0.001, canonical: 'g' },
  lb: { group: 'mass', factor: 0.45359237, canonical: 'lb' },
  lbs: { group: 'mass', factor: 0.45359237, canonical: 'lb' },
  c: { group: 'temperature', canonical: '°C' },
  f: { group: 'temperature', canonical: '°F' },
  min: { group: 'time', factor: 1, canonical: 'min' },
  minute: { group: 'time', factor: 1, canonical: 'min' },
  minutes: { group: 'time', factor: 1, canonical: 'min' },
  h: { group: 'time', factor: 60, canonical: 'h' },
  hr: { group: 'time', factor: 60, canonical: 'h' },
  hour: { group: 'time', factor: 60, canonical: 'h' },
  hours: { group: 'time', factor: 60, canonical: 'h' },
};

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '';
  return String(Number(value.toFixed(6)));
}

function convertValue(value: number, fromInput: string, toInput: string): string | null {
  const from = UNITS[fromInput.toLowerCase()];
  const to = UNITS[toInput.toLowerCase()];
  if (!from || !to || from.group !== to.group) return null;

  let converted: number;
  if (from.group === 'temperature') {
    if (from.canonical === to.canonical) converted = value;
    else if (from.canonical === '°C') converted = (value * 9) / 5 + 32;
    else converted = ((value - 32) * 5) / 9;
  } else {
    converted = (value * (from.factor ?? 1)) / (to.factor ?? 1);
  }
  const formatted = formatNumber(converted);
  return formatted ? `${formatted} ${to.canonical}` : null;
}

function evaluateExpression(source: string): number | null {
  const tokens: string[] = [];
  const tokenPattern = /\s*(?:(\d+(?:\.\d*)?|\.\d+)|([()+\-*/]))/gy;
  let cursor = 0;
  while (cursor < source.length) {
    tokenPattern.lastIndex = cursor;
    const match = tokenPattern.exec(source);
    if (!match) return null;
    tokens.push(match[1] ?? match[2]);
    cursor = tokenPattern.lastIndex;
  }
  if (tokens.length === 0 || tokens.length > 200) return null;

  let index = 0;
  const parseSum = (): number | null => {
    const parsePrimary = (): number | null => {
      const token = tokens[index];
      if (token === '+' || token === '-') {
        index += 1;
        const operand = parsePrimary();
        return operand === null ? null : token === '-' ? -operand : operand;
      }
      if (token === '(') {
        index += 1;
        const value = parseSum();
        if (tokens[index] !== ')') return null;
        index += 1;
        return value;
      }
      if (token === undefined || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) return null;
      index += 1;
      const value = Number(token);
      return Number.isFinite(value) ? value : null;
    };
    const parseProduct = (): number | null => {
      let value = parsePrimary();
      if (value === null) return null;
      while (tokens[index] === '*' || tokens[index] === '/') {
        const operator = tokens[index];
        index += 1;
        const right = parsePrimary();
        if (right === null || (operator === '/' && right === 0)) return null;
        value = operator === '*' ? value * right : value / right;
        if (!Number.isFinite(value)) return null;
      }
      return value;
    };
    let value = parseProduct();
    if (value === null) return null;
    while (tokens[index] === '+' || tokens[index] === '-') {
      const operator = tokens[index];
      index += 1;
      const right = parseProduct();
      if (right === null) return null;
      value = operator === '+' ? value + right : value - right;
      if (!Number.isFinite(value)) return null;
    }
    return value;
  };

  const result = parseSum();
  return result !== null && index === tokens.length ? result : null;
}

export function evaluateQuickInput(input: string): string | null {
  const source = input.trim();
  const conversion = /^(-?(?:\d+(?:\.\d*)?|\.\d+))\s*([a-z]+)\s+to\s+([a-z]+)$/i.exec(source);
  if (conversion) {
    return convertValue(Number(conversion[1]), conversion[2], conversion[3]);
  }
  if (!/[()+\-*/]/.test(source)) return null;
  const result = evaluateExpression(source);
  return result === null ? null : formatNumber(result);
}
