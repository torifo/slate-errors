/**
 * 日本語の文を、語の途中で折り返さないよう、ひらがな・読点の次で分ける
 * @param {string} text
 * @returns {string[]}
 */
export const phrases = (text) =>
  text.split(/(?<=[ぁ-ん、。])(?=[^ぁ-んー、。）」\s])/);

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
