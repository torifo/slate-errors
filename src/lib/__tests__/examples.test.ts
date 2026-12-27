import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { examples } from '../examples';

const dir = 'src/content/errors';
const codes = readdirSync(dir).filter(f => /^\d+\.mdx$/.test(f)).map(f => Number(f.slice(0, 3)));

/** 番号ごとに、返事に無いとまちがいになる行（RFC 9110・6585） */
const needs: Record<number, RegExp> = {
  101: /^\*?Upgrade: /m, 206: /^\*?Content-Range: bytes \d/m, 401: /^\*?WWW-Authenticate: /m,
  405: /^\*?Allow: /m, 407: /^\*?Proxy-Authenticate: /m, 416: /^\*?Content-Range: bytes \*\//m, 426: /^\*?Upgrade: /m,
  ...Object.fromEntries([301, 302, 303, 307, 308].map(c => [c, /^\*?Location: /m])),
};

describe('やり取りの例', () => {
  it('62 件の番号に 1 つずつある', () => {
    expect(Object.keys(examples).map(Number)).toEqual(codes);
  });

  it.each(codes)('%i の返事に、その番号と決まりの行がある', (code) => {
    const { response } = examples[code]!;
    expect(response).toMatch(new RegExp(`HTTP/1\\.1 ${code} `));
    if (needs[code]) expect(response).toMatch(needs[code]);
    if ([204, 205, 304].includes(code)) expect(response).not.toContain('\n\n');
  });
});

describe('解説のページ', () => {
  it('4xx・5xx には、ページを見ていて出た人への 1 文がある', () => {
    const missing = codes.filter(c => c >= 400 && !/^visitor: ./m.test(readFileSync(`${dir}/${c}.mdx`, 'utf8')));
    expect(missing).toEqual([]);
  });
});
