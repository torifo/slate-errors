import Fuse from 'fuse.js';
import type { SearchIndexEntry } from '@/lib/search';
import { phrases } from '@/lib/phrases.mjs';
import { url } from '@/lib/url';

let fuse: Fuse<SearchIndexEntry> | null = null;
let loading: Promise<void> | null = null;

const ensureIndex = () =>
  loading ??= fetch(url('search-index.json'))
    .then(r => {
      if (!r.ok) throw new Error(`search-index.json: ${r.status}`);
      return r.json() as Promise<SearchIndexEntry[]>;
    })
    .then(data => {
      fuse = new Fuse(data, {
        keys: [
          { name: 'code', weight: 0.3, getFn: (e) => String(e.code) },
          { name: 'name', weight: 0.15 },
          { name: 'nameJa', weight: 0.4 },
          { name: 'synonyms', weight: 0.1 },
          { name: 'summary', weight: 0.05 },
        ],
        threshold: 0.4,
        ignoreLocation: true,
        minMatchCharLength: 1,
      });
    })
    .catch(e => {
      loading = null; // 次に入力したときに取り直す
      throw e;
    });

const hit = (e: SearchIndexEntry) => `
  <li>
    <a href="${e.url}" class="search-hit chalk-${e.category}">
      <span class="chalk-accent font-display text-lg">${e.code}</span>
      <span>
        <span class="block text-[var(--color-chalk-white)] break-keep wrap-anywhere">${phrases(e.nameJa).join('<wbr>')}</span>
        <span class="block text-sm text-[var(--color-chalk-dust)]">${e.name}</span>
        <span class="block text-sm text-[var(--color-chalk-dust)] break-keep wrap-anywhere">${phrases(e.summary).join('<wbr>')}</span>
      </span>
    </a>
  </li>`;

const debounce = (fn: () => void, ms: number) => {
  let t: number | undefined;
  return () => {
    window.clearTimeout(t);
    t = window.setTimeout(fn, ms);
  };
};

const initForm = (form: HTMLFormElement) => {
  const input = form.querySelector<HTMLInputElement>('[data-search-input]')!;
  const ul = form.querySelector<HTMLElement>('[data-search-results]')!;
  const status = form.querySelector<HTMLElement>('[data-search-status]')!;
  const fallback = form.querySelector<HTMLElement>('[data-search-fallback]')!;
  const links = () => [...ul.querySelectorAll('a')];

  const show = (message: string, results: SearchIndexEntry[] = [], stuck = false) => {
    status.textContent = message;
    ul.innerHTML = results.map(hit).join('');
    fallback.hidden = !stuck;
  };

  const search = async () => {
    const q = input.value.normalize('NFKC').trim(); // 全角の「４０４」でも探せるように
    if (!q) return show('');
    if (!fuse) show('一覧を読み込んでいます…');
    try {
      await ensureIndex();
    } catch (e) {
      console.error('[search]', e);
      return show('一覧を読み込めませんでした。通信を確かめて、もう一度入力してください。', [], true);
    }
    const results = fuse!.search(q, { limit: 10 }).map(r => r.item);
    if (results.length) show(`近い順に ${results.length} 件`, results);
    else show('見つかりませんでした。3 桁の番号か、もっと短い言葉で試してください。', [], true);
  };

  input.addEventListener('input', debounce(search, 100));

  // Enter は送信で受ける（日本語の変換を確定する Enter では起きない）
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const first = links()[0];
    if (first) first.click();
    else search();
  });

  form.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      input.value = '';
      show('');
      input.focus();
      form.closest('dialog')?.close();
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const stops: Element[] = [input, ...links()];
      const next = stops[stops.indexOf(document.activeElement!) + (e.key === 'ArrowDown' ? 1 : -1)];
      if (!next) return;
      e.preventDefault();
      (next as HTMLElement).focus();
    }
  });
};

const initDialog = () => {
  const dialog = document.querySelector<HTMLDialogElement>('[data-search-dialog]');
  document.querySelector<HTMLElement>('[data-search-trigger]')?.addEventListener('click', (e) => {
    if (!dialog || e.metaKey || e.ctrlKey || e.shiftKey) return; // 新しいタブで開く操作は、リンクのまま
    e.preventDefault();
    dialog.showModal();
    dialog.querySelector('input')?.focus();
  });
};

document.querySelectorAll<HTMLFormElement>('[data-search]').forEach(initForm);
initDialog();
