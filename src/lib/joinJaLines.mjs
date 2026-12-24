const JA = '\\u3001-\\u30ff\\u3400-\\u9fff\\uff01-\\uff5e';
const GAP = new RegExp(
  `(?<=[${JA}])[ \\n]+(?=[${JA}])|(?<=[、。」）！？：])\\n|\\n(?=[「（])`, 'g',
);

/** 本文（MDX）の日本語の途中にある改行や空白が、画面で隙間になって見えるのを防ぐ remark プラグイン */
export default function joinJaLines() {
  return function walk(node) {
    if (node.type === 'text') node.value = node.value.replace(GAP, '');
    node.children?.forEach((child) => walk(child));
  };
}
