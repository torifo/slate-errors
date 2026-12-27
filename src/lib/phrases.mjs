// 「引っ越す」「受け取る」「使い方」のように、送りがなの次に漢字が続いて 1 つの語になる所
const COMPOUND = '(?<=[一-鿿][きぎしちびみりえけげべめれ]|[使問食払洗追]い|っ)[一-鿿]';
const BREAK = new RegExp(`(?<=[ぁ-ん、。])(?!${COMPOUND})(?=[^ぁ-んー、。）」\\s])`);

/**
 * 日本語の文を、語の途中で折り返さないよう、ひらがな・読点の次で分ける
 * @param {string} text
 * @returns {string[]}
 */
export const phrases = (text) =>
  text.split(BREAK);

const WBR = { type: 'element', tagName: 'wbr', properties: {}, children: [] };

/** 本文（MDX）を文節の切れ目だけで折り返す rehype プラグイン。CSS の word-break: keep-all と組で使う */
export default function phraseBreaks() {
  return function walk(node) {
    if (!node.children || node.tagName === 'code') return;
    node.children = node.children.flatMap((child) =>
      child.type === 'text'
        ? phrases(child.value).flatMap((value, i) => [...(i ? [WBR] : []), { type: 'text', value }])
        : [child]);
    node.children.forEach((child) => walk(child));
  };
}
