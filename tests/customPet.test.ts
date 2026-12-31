import { describe, expect, it } from 'vitest';
import { sanitizeCustomPetSvg } from '../src/main/customPet';

const SVG_START = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">';

describe('sanitizeCustomPetSvg', () => {
  it('accepts and normalizes safe SVG shape content', () => {
    expect(sanitizeCustomPetSvg(`${SVG_START}<circle cx="5" cy="5" r="4" fill="#22aa77" /></svg>`)).toEqual({
      ok: true,
      svg: `${SVG_START}<circle cx="5" cy="5" r="4" fill="#22aa77"/></svg>`,
    });
  });

  it.each([
    `${SVG_START}<script>alert(1)</script></svg>`,
    `${SVG_START}<path d="M0 0" onload="alert(1)"/></svg>`,
    `${SVG_START}<image href="https://example.com/pet.png"/></svg>`,
    `${SVG_START}<path style="fill:url(https://example.com/p.svg#x)"/></svg>`,
    `<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///secret">]>${SVG_START}</svg>`,
    `${SVG_START}<path></svg>`,
  ])('rejects unsafe or malformed SVG input', (svg) => {
    expect(sanitizeCustomPetSvg(svg)).toMatchObject({ ok: false });
  });

  it('allows only local fragment references that resolve within the SVG', () => {
    const safe = `${SVG_START}<defs><linearGradient id="paint"><stop offset="0" stop-color="#fff"/></linearGradient></defs><path d="M0 0" fill="url(#paint)"/></svg>`;
    expect(sanitizeCustomPetSvg(safe).ok).toBe(true);
    expect(sanitizeCustomPetSvg(`${SVG_START}<path fill="url(#missing)"/></svg>`)).toMatchObject({ ok: false });
  });

  it('reports the source line and rejected tag for unsafe SVG elements', () => {
    const result = sanitizeCustomPetSvg(`${SVG_START}\n<script>alert(1)</script></svg>`);
    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.error).toContain('Line 2 <script>');
    expect(result.error).toContain('not allowed');
  });

  it('enforces bounded nesting, gradient stops, and transform chains', () => {
    const nested = `${SVG_START}${'<g>'.repeat(64)}<path d="M0 0"/>${'</g>'.repeat(64)}</svg>`;
    const stops = `${SVG_START}<defs><linearGradient id="g">${'<stop offset="0"/>'.repeat(129)}</linearGradient></defs></svg>`;
    const transforms = `translate(1 1) ${'scale(1) '.repeat(16)}`;

    expect(sanitizeCustomPetSvg(nested)).toMatchObject({ ok: false });
    expect(sanitizeCustomPetSvg(stops)).toMatchObject({ ok: false });
    expect(sanitizeCustomPetSvg(`${SVG_START}<path transform="${transforms}" d="M0 0"/></svg>`)).toMatchObject({
      ok: false,
    });
  });
});
