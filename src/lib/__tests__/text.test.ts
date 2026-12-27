import { describe, it, expect } from 'vitest';
import phraseBreaks, { phrases } from '../phrases.mjs';
import joinJaLines from '../joinJaLines.mjs';

describe('phrases()', () => {
  it('splits after hiragana so that words stay whole', () => {
    expect(phrases('アクセスが許可されていません')).toEqual(['アクセスが', '許可されていません']);
    expect(phrases('ゲートウェイから不正な応答')).toEqual(['ゲートウェイから', '不正な', '応答']);
  });

  it('keeps a compound word whole', () => {
    expect(phrases('第二校舎に引っ越した')).toEqual(['第二校舎に', '引っ越した']);
    expect(phrases('不正な応答を受け取りました')).toEqual(['不正な', '応答を', '受け取りました']);
    expect(phrases('正しい使い方を選ぶ')).toEqual(['正しい', '使い方を', '選ぶ']);
  });

  it('keeps every character', () => {
    const text = 'Expect ヘッダの期待が果たせません';
    expect(phrases(text).join('')).toBe(text);
  });
});

describe('phraseBreaks()', () => {
  it('puts a wbr between phrases but leaves code alone', () => {
    const code = { type: 'element', tagName: 'code', children: [{ type: 'text', value: '末尾の値' }] };
    const tree = { type: 'root', children: [{ type: 'text', value: '末尾の値' }, code] };
    phraseBreaks()(tree);
    expect(tree.children.map((c: any) => c.tagName ?? c.value)).toEqual(['末尾の', 'wbr', '値', 'code']);
    expect(code.children).toHaveLength(1);
  });
});

describe('joinJaLines()', () => {
  const run = (value: string) => {
    const tree = { type: 'root', children: [{ type: 'text', value }] };
    joinJaLines()(tree);
    return tree.children[0].value;
  };

  it('removes a line break or space inside Japanese text', () => {
    expect(run('サインです。\n教室で')).toBe('サインです。教室で');
    expect(run('（先生の指示）と サーバー上の')).toBe('（先生の指示）とサーバー上の');
    expect(run('確認します。\nWeb でも')).toBe('確認します。Web でも');
  });

  it('keeps a line break next to Latin words', () => {
    expect(run('リクエストの\nHTTP')).toBe('リクエストの\nHTTP');
    expect(run('Bad\nGateway')).toBe('Bad\nGateway');
  });
});
