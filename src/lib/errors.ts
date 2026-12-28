import { getCollection, type CollectionEntry } from 'astro:content';

export type ErrorEntry = CollectionEntry<'errors'>;
export type Category = ErrorEntry['data']['category'];

/** 分類の見出し。並びは一覧の頁の並びと同じ */
/** place は、解説のたとえの場所（黒板の絵と、番号の色もこれで変わる） */
export const categories: Record<Category, { range: string; name: string; place: string; short: string; nameJa: string }> = {
  client: { range: '4xx', name: 'Client Errors', place: '教室', short: '頼んだ側', nameJa: 'クライアント側のつまずき' },
  server: { range: '5xx', name: 'Server Errors', place: '職員室', short: 'サーバー', nameJa: 'サーバー側のつまずき' },
  informational: { range: '1xx', name: 'Informational', place: '校庭', short: '合図', nameJa: '朝礼の合図' },
  success: { range: '2xx', name: 'Success', place: 'プール', short: '成功', nameJa: '達成の証' },
  redirection: { range: '3xx', name: 'Redirection', place: '渡り廊下', short: '移動', nameJa: '別の場所へ' },
};

/** 解説のたとえに合わせた絵がある番号は、その絵。ほかは分類の場所の絵（ui/Chalk.astro） */
export const drawingOf = ({ data: { code, category } }: ErrorEntry) =>
  ([403, 404, 418, 500, 502, 503] as const).find(c => c === code) ?? category;

/** 4xx・5xx。1xx〜3xx は合図で、直すものではない */
export const isError = (e: ErrorEntry) => e.data.code >= 400;

const isPublishable = (e: ErrorEntry) =>
  !e.data.draft && !e.id.startsWith('_');

export async function getAllErrors(): Promise<ErrorEntry[]> {
  const entries = await getCollection('errors', isPublishable);
  return entries.sort((a, b) => a.data.code - b.data.code);
}

export async function getPopularErrors(): Promise<ErrorEntry[]> {
  const all = await getAllErrors();
  return all.filter(e => e.data.popular);
}

export async function getPrevNext(
  code: number,
): Promise<{ prev?: ErrorEntry; next?: ErrorEntry }> {
  const all = await getAllErrors();
  const idx = all.findIndex(e => e.data.code === code);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? all[idx - 1] : undefined,
    next: idx < all.length - 1 ? all[idx + 1] : undefined,
  };
}

export async function getRelated(codes: number[]): Promise<ErrorEntry[]> {
  const all = await getAllErrors();
  const byCode = new Map(all.map(e => [e.data.code, e]));
  return codes
    .map(c => byCode.get(c))
    .filter((e): e is ErrorEntry => e !== undefined);
}

export function groupByAllCategories(entries: ErrorEntry[]): {
  informational: ErrorEntry[];
  success: ErrorEntry[];
  redirection: ErrorEntry[];
  client: ErrorEntry[];
  server: ErrorEntry[];
} {
  return {
    informational: entries.filter(e => e.data.category === 'informational'),
    success: entries.filter(e => e.data.category === 'success'),
    redirection: entries.filter(e => e.data.category === 'redirection'),
    client: entries.filter(e => e.data.category === 'client'),
    server: entries.filter(e => e.data.category === 'server'),
  };
}
