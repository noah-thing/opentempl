import { describe, expect, it } from 'vitest';
import { parseNumber, parseTable } from '../src/lib/table';
import { replaceStyled } from '../src/text/replace';
import { pptxColor } from '../src/export/pptx';
import { closestRatio, routerBody, usable, type RouterModel } from '../src/generate/openrouter';
import { explainSilence } from '../src/generate/openai';
import { emptyBrief, withExample } from '../src/generate/prompt';
import { newer } from '../src/home/news';
import { addUploadedFont, embeddedFontCss } from '../src/fonts/fonts';
import type { Look } from '../src/generate/looks';

describe('pasted tables', () => {
  it('reads quoted cells with separators, quotes and line breaks inside', () => {
    expect(parseTable('name,note\r\n"Ek, Anna","said ""hi""\nand left"')).toEqual([
      ['name', 'note'],
      ['Ek, Anna', 'said "hi"\nand left'],
    ]);
  });
  it('finds tabs and semicolons, and skips blank rows', () => {
    expect(parseTable('a\tb\n\n1,5\t2')).toEqual([['a', 'b'], ['1,5', '2']]);
    expect(parseTable('a;b\n1,5;2')).toEqual([['a', 'b'], ['1,5', '2']]);
  });
  it('reads numbers the way people write them', () => {
    const cases: [string, number | null][] = [['1,200', 1200], ['1 200', 1200], ['3,5', 3.5], ['1.200,50', 1200.5], ['$1,200.50', 1200.5], ['45%', 45], ['-2', -2], ['0,125', 0.125], ['-', null], ['', null], ['12a', null]];
    for (const [text, n] of cases) expect(parseNumber(text), text).toBe(n);
  });
});

describe('find and replace', () => {
  it('keeps styles on the words around a change', () => {
    const r = replaceStyled('red cat, red dog', [{ start: 13, end: 16, fontWeight: 700 }], /red/gi, 'green');
    expect(r.text).toBe('green cat, green dog');
    expect(r.count).toBe(2);
    expect(r.text.slice(r.runs![0].start, r.runs![0].end)).toBe('dog');
  });
  it('writes dollar signs as they are', () => {
    expect(replaceStyled('price', undefined, /price/g, '$&$1').text).toBe('$&$1');
  });
  it('drops a style whose words are gone', () => {
    expect(replaceStyled('a b', [{ start: 2, end: 3, italic: true }], /b/g, '').runs).toBeUndefined();
  });
});

it('gives PowerPoint six digit colours and keeps them see through', () => {
  expect(pptxColor('#abc')).toEqual({ color: 'AABBCC', transparency: 0 });
  expect(pptxColor('#11223380')).toEqual({ color: '112233', transparency: 50 });
  expect(pptxColor('#112233', 0.25).transparency).toBe(75);
  expect(pptxColor('none').transparency).toBe(100);
});

describe('OpenRouter', () => {
  const model: RouterModel = {
    id: 'a/b',
    name: 'B',
    supported_parameters: { aspect_ratio: { values: ['1:1', '4:5', '9:16', '16:9'] }, resolution: { values: ['1K', '2K'] }, quality: { values: ['low', 'high'] }, output_format: { values: ['png', 'jpeg'] }, input_references: { max: 4 } },
  };
  it('picks the shape nearest to the page', () => {
    const v = ['1:1', '2:3', '4:5', '9:16', '16:9', 'auto'];
    expect(closestRatio(v, 'post')).toBe('4:5');
    expect(closestRatio(v, 'story')).toBe('9:16');
    expect(closestRatio(v, 'square')).toBe('1:1');
  });
  it('sends only what the model takes', () => {
    const body = routerBody(model, 'hi', 'post', 'medium', ['data:x']);
    expect(body).toEqual({ model: 'a/b', prompt: 'hi', aspect_ratio: '4:5', resolution: '2K', output_format: 'jpeg', input_references: [{ type: 'image_url', image_url: { url: 'data:x' } }] });
  });
  it('hides models that cannot take the look as a reference', () => {
    expect(usable(model)).toBe(true);
    expect(usable({ ...model, supported_parameters: { ...model.supported_parameters, input_references: undefined } })).toBe(false);
    expect(usable({ ...model, supported_parameters: { ...model.supported_parameters, output_format: { values: ['svg'] } } })).toBe(false);
  });
});

describe('when OpenAI does not answer', () => {
  const real = globalThis.fetch;
  const answer = (f: () => Promise<unknown>) => (globalThis.fetch = f as unknown as typeof fetch);
  it('says whether it was the key, the connection or something else', async () => {
    answer(async () => ({ status: 401 }));
    expect(await explainSilence('k')).toMatch(/expired/);
    answer(async () => ({ status: 200 }));
    expect(await explainSilence('k')).toMatch(/credit/);
    answer(async () => {
      throw new TypeError('Load failed');
    });
    expect(await explainSilence('k')).toMatch(/online/);
    globalThis.fetch = real;
  });
});

it('uses the example only while nothing has been written', () => {
  const look = { formats: ['post'], example: { subject: 'a theatre', headline: 'Weekend' } } as unknown as Look;
  expect(withExample(look, emptyBrief(look)).headline).toBe('Weekend');
  expect(withExample(look, { ...emptyBrief(look), subject: 'a bakery' }).headline).toBe('');
});

it('knows which version is newer', () => {
  expect(newer('0.1.10', '0.1.9')).toBe(true);
  expect(newer('0.2.0', '0.1.9')).toBe(true);
  expect(newer('0.1.1', '0.1.1')).toBe(false);
  expect(newer('0.1.0', '0.1.1')).toBe(false);
});

it('puts an uploaded font inside the export', async () => {
  const g = globalThis as unknown as Record<string, unknown>;
  g.FileReader ??= class {
    result = '';
    onload = () => {};
    readAsDataURL(b: Blob) {
      b.arrayBuffer().then((a) => {
        this.result = `data:${b.type};base64,${Buffer.from(a).toString('base64')}`;
        this.onload();
      });
    }
  };
  addUploadedFont('My "Own"', new Uint8Array([1, 2, 3]));
  expect(await embeddedFontCss('My "Own"', 'abc')).toBe('@font-face { font-family: "My \\"Own\\""; src: url(data:font/sfnt;base64,AQID); }');
});
