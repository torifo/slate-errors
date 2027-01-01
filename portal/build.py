#!/usr/bin/env python3
"""riumu.net に置く頁をまとめて組み立てる。→ portal/site/

入口・運営者・お問い合わせ・プライバシーポリシーと、/slate-errors/ の下に Slate Errors の全頁、/anchor-ports/ に Anchor Ports。
Anchor Ports は隣のフォルダー（torifo/anchor-ports）から組み立てる。場所が違うときは ANCHOR_PORTS_DIR で渡す。
  python3 portal/build.py              広告なし（AdSense のメタタグと ads.txt だけ）
  python3 portal/build.py --auto       エラー番号の記事と Anchor Ports に、自動広告のスクリプトを入れる
  python3 portal/build.py --slot 番号   記事の頁の終わりに広告を 1 枠
  python3 portal/build.py --no-ads     AdSense の印も無し
"""
import html, os, pathlib, re, shutil, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = HERE / "site"
ANCHOR = pathlib.Path(os.environ.get("ANCHOR_PORTS_DIR", ROOT.parent / "anchor-ports"))
ADS = "--no-ads" not in sys.argv
AUTO = "--auto" in sys.argv
SLOT = sys.argv[sys.argv.index("--slot") + 1] if "--slot" in sys.argv else ""
CLIENT = "ca-pub-1249744814796609"
ORIGIN = "https://riumu.net"
ERR = "/slate-errors/errors/"

SYMPTOMS = [
    ("ページが見つからない", [404, 410], "住所の打ち間違いか、リンクが古いときに出ます。二度と戻らないと決めて消した頁なら 410 を返します。"),
    ("入れてもらえない", [401, 403], "相手がだれか確かめられていなければ 401。許可が無くて断られたら 403 です。403 は、許可をもらうか、権限のあるアカウントで入り直します。"),
    ("送りすぎと言われた", [429], "短い間に何度も頼んだため、待つように言われています。待ち時間を 1 秒、2 秒、4 秒と倍に延ばして頼み直します。"),
    ("混み合っている、メンテナンス中", [503], "サーバーは動いていますが、いまは応える余裕がありません。何度も読み込み直さずに待ちます。"),
    ("ゲートウェイと書いてある", [502, 504], "手前の中継役は動いています。奥のサーバーから壊れた返事が来たら 502、返事が来ないまま時間が切れたら 504 です。"),
    ("サーバーのエラーとだけ出る", [500], "サーバーの中で予想外のことが起きました。見る側にできることは少なく、作る側は記録（ログ）から調べます。"),
    ("別の住所へ飛ばされる", [301, 302, 307, 308], "引っ越しが済んだ住所なら 301、一時的な移動なら 302。送り方を変えずに移す場合は 308 と 307 を使います。"),
    ("Wi-Fi につないでも開かない", [511], "カフェや空港の Wi-Fi で、利用の手続きが済んでいないときに返る番号です。先に手続きの頁を開きます。"),
]
LEARN = [
    ("Anchor Ports", "/anchor-ports/", "22・443・3306・8080 など、よく出会うポート番号の用途と危険度を、航海図に見立てて引けます。「使用中」「つながらない」と出たときの確かめ方もここに。"),
    ("HTMX解剖室", "https://http-anatomy.riumu.net/", "ボタンを押すと、どんな通信が飛び、何が返り、画面のどこが書き換わるか。押しながら中身を開いて確かめます。"),
    ("PRISMFLAGS", "https://torifo.github.io/prism-flags/", "同じ -f でも、git push では強制、sed では「ファイルから読む」の意味です。ひとつのフラグを、道具ごとに並べて見比べる事典です。"),
    ("Fudagit Web", "https://torifo.github.io/fudagit-web/", "説明の文が少しずつ浮かび上がる、百人一首ふうの Git コマンドかるたです。覚えたつもりのコマンドを試せます。"),
]
WORKS = [
    ("旅の軌跡", "https://wanderpath-journey.megu.riumu.net/", "旅の予定と行った場所を残して、同行者と分け合う記録"),
    ("FRELOCATOR", "https://app.frelocator.riumu.net/about.html", "やることを、その日の空いている時間に割り振る計画表"),
    ("ReachTrail", "https://app.reachtrail.riumu.net/about.html", "ランチの店までの距離と階数を残す記録"),
    ("フライトレット", "https://flitelet.riumu.net/", "国内線に乗る日の準備と、乗ったあとの記録"),
    ("Plancel", "https://plancel-app.torifo.deno.net/", "宿や交通の予約と、キャンセルの期限をまとめる台帳"),
    ("なんていうごき", "https://name-that-motion.riumu.net/", "動画やアプリで見た動きの名前を、見本から探せる図鑑"),
    ("方言ポーチ", "https://dialect-pouch.riumu.net/", "各地の方言を集めて引ける辞典"),
    ("シクティ", "https://shikuty.opus.riumu.net/", "日本地図のジグソーパズル"),
    ("JGeo", "https://jgeo.opus.riumu.net/", "街角の写真から、47 都道府県のどこかを当てるゲーム"),
    ("三重将棋", "https://torifo.github.io/sanju-shogi-game/", "盤が 3 層に重なった立体の将棋"),
]
NAV = [("/slate-errors/", "エラーを引く"), ("/about/", "運営者"), ("/contact/", "お問い合わせ")]


def page(path, title, desc, body):
    # 日本語の文が語の途中で折れないように、文節の切れ目だけで折る（portal.css の keep-all と組）
    body = re.sub(r">([^<]+)", lambda m: ">" + re.sub(r"(?<=[ぁ-ん、。])(?=[^ぁ-んー、。・）」\s])", "<wbr>", m[1]), body)
    nav = "".join(f'<a href="{u}"{" aria-current=page" if u == path else ""}>{t}</a>' for u, t in NAV)
    ads = f'<meta name="google-adsense-account" content="{CLIENT}">' if ADS else ""
    out = OUT / path.strip("/") / "index.html" if not path.endswith(".html") else OUT / path.strip("/")
    out.parent.mkdir(parents=True, exist_ok=True)
    index = '<meta name="robots" content="noindex">' if path == "/404.html" else f'<link rel="canonical" href="{ORIGIN}{path}">'
    out.write_text(f"""<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#122313">
{index}
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:image" content="{ORIGIN}/slate-errors/og.jpg">
<meta property="og:url" content="{ORIGIN}{path}">
{ads}
<link rel="icon" href="/slate-errors/favicon.ico" sizes="48x48">
<link rel="icon" href="/slate-errors/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Finger+Paint&amp;family=Kiwi+Maru:wght@400;500&amp;display=swap">
<link rel="stylesheet" href="/portal.css">
</head>
<body>
<a class="skip" href="#main">本文へ</a>
<header><div class="wrap bar"><a class="brand" href="/">riumu.net</a><nav aria-label="サイト内">{nav}</nav></div></header>
<main id="main" class="wrap">
{body}
</main>
<footer><div class="wrap">
<nav aria-label="サイトについて"><a href="/">トップ</a><a href="/about/">運営者</a><a href="/contact/">お問い合わせ</a><a href="/privacy/">プライバシーポリシー</a></nav>
<p>© 2026 torifo</p>
</div></footer>
</body>
</html>
""", encoding="utf-8")


def links(codes):
    return "".join(f'<a class="code" href="{ERR}{c}/">{c}</a>' for c in codes)


def build():
    shutil.rmtree(OUT, ignore_errors=True)
    env = dict(os.environ, SITE_URL=ORIGIN, BASE_PATH="/slate-errors")
    if ADS:
        env["PUBLIC_ADSENSE_CLIENT"] = CLIENT
        env["PUBLIC_ADSENSE_SLOT"] = SLOT
        env["PUBLIC_ADSENSE_AUTO"] = "1" if AUTO else ""
    for src, name in ((ROOT, "slate-errors"), (ANCHOR, "anchor-ports")):
        subprocess.run(["node_modules/.bin/astro", "build", "--outDir", str(OUT / name)], cwd=src, env=env, check=True, stdout=subprocess.DEVNULL)
    shutil.copy(HERE / "portal.css", OUT / "portal.css")

    rows = "".join(f'<li><h3>{t}</h3><p>{d}</p><div class="codes">{links(c)}</div></li>' for t, c, d in SYMPTOMS)
    learn = "".join(f'<li><a href="{u}"><strong>{n}</strong><span>{d}</span></a></li>' for n, u, d in LEARN)
    works = "".join(f'<li><a href="{u}"><strong>{n}</strong><span>{d}</span></a></li>' for n, u, d in WORKS)
    page("/", "riumu.net｜Web のしくみを、つまずいた所から学ぶ",
         "404 や 503 などのエラー番号を、画面に出た言葉から引ける学習サイトです。ポート番号、HTTP、Git の教材と、個人開発の作品も置いています。", f"""
<section class="board hero">
<h1><span>Web のしくみを、</span><span>つまずいた所から</span></h1>
<p>エラーの番号、ポート、HTTP、Git。困ったときに引けて、読めば次から自分で直せる学習ページを置いています。</p>
<p><a class="btn" href="/slate-errors/">エラーの番号を引く</a></p>
</section>
<section aria-labelledby="s1"><h2 id="s1">画面に、こう出たら</h2>
<p class="lead">番号が分からなくても、出ている言葉から探せます。番号を押すと、原因と直し方を順に読めます。</p>
<ul class="symptoms">{rows}</ul>
<p><a class="more" href="/slate-errors/errors/">番号の一覧をぜんぶ見る</a></p></section>
<section aria-labelledby="s2"><h2 id="s2">ほかの学習ページ</h2><ul class="cards">{learn}</ul></section>
<section aria-labelledby="s3"><h2 id="s3">作ったもの</h2><ul class="cards">{works}</ul>
<p><a class="more" href="https://portorifo.riumu.net/">作品をもっと見る（ポートフォリオ）</a></p></section>
""")
    page("/about/", "運営者｜riumu.net", "riumu.net を作っている torifo と、学習ページの作り方の説明です。", """
<article class="prose"><h1>運営者</h1>
<p>riumu.net は、個人開発者の torifo が作って運営しています。学習ページのほかに、地図のパズルや方言の辞典など、ブラウザで動く作品を公開しています。</p>
<h2>学習ページの作り方</h2>
<p>エラー番号の解説は、HTTP の仕様書（RFC）と MDN を元にしています。どの頁にも、元にした資料へのリンクを付けました。仕様の言葉をそのまま写さず、教室と職員室のたとえに置き換えて、原因と直し方の順に書いています。</p>
<p>まちがいを見つけたら、<a href="/contact/">お問い合わせ</a>から教えてください。確かめて直します。</p>
<h2>ほかの場所</h2>
<ul><li><a href="https://portorifo.riumu.net/">ポートフォリオ</a>（作品と旅の記録）</li>
<li><a href="https://github.com/torifo">GitHub</a>（作品のコード）</li>
<li><a href="https://zenn.dev/torifo">Zenn</a>（作った理由と、つまずいた所）</li>
<li><a href="https://qiita.com/qiitarium">Qiita</a>（試せる手順）</li>
<li><a href="https://x.com/140rium">X（Twitter）</a>（作品と記事のお知らせ）</li></ul></article>""")
    page("/contact/", "お問い合わせ・不具合の報告｜riumu.net", "riumu.net と torifo の作品の、不具合の報告とお問い合わせの送り先です。", """
<article class="prose"><h1>お問い合わせ</h1>
<p>学習ページと作品の、どれについてでも送ってください。メールで受け付けています。</p>
<p><a class="btn" href="mailto:progbot.clover@gmail.com?subject=riumu.net%20%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6">メールを書く</a></p>
<p>宛先：progbot.clover@gmail.com</p>
<h2>不具合を見つけたら</h2>
<p>次の 3 つのうち、分かる所だけ書いてください。確かめて直します。</p>
<ul><li>どの作品か（名前か、頁の住所）</li>
<li>起きたことと、その前にしたこと</li>
<li>お使いの端末とブラウザ</li></ul>
<p>GitHub を使っている方は、<a href="https://github.com/torifo?tab=repositories">作品のリポジトリ</a>の Issues へ書いても届きます。</p>
<h2>解説のまちがい</h2>
<p>頁の住所か番号（404 など）を書いてもらえると、早く直せます。</p>
<h2>感想とご要望</h2>
<p>ご要望のすべてには応えられませんが、どれも目を通します。</p></article>""")
    ads_section = """<h2>広告</h2>
<p>エラー番号とポート番号の解説の頁には、Google AdSense の広告を出すことがあります。Google を含む第三者配信事業者は、Cookie を使って、当サイトやほかのサイトを過去に見た記録に基づく広告を表示します。</p>
<p>Google が広告 Cookie を使うことで、Google とそのパートナーは、当サイトやほかのサイトへのアクセスの記録に基づいて広告を表示できます。</p>
<p>一人ひとりに合わせた広告は、<a href="https://www.google.com/settings/ads">Google の広告設定</a>で止められます。ほかの事業者の Cookie は、<a href="https://www.aboutads.info/">aboutads.info</a> で止められます。</p>
<p>Google が受け取る情報と使いみちは、<a href="https://policies.google.com/technologies/partner-sites?hl=ja">Google のサービスを使うサイトから集めた情報の扱い</a>に書かれています。</p>
""" if ADS else ""
    cookie = "当サイト自身は Cookie を使いません。広告を出す頁では、下の「広告」に書いた事業者が Cookie を使います。" if ADS else "当サイトは Cookie を使いません。"
    page("/privacy/", "プライバシーポリシー｜riumu.net", "riumu.net での、アクセスの記録・Cookie・広告の扱いです。", f"""
<article class="prose"><h1>プライバシーポリシー</h1><p class="date">最終更新：2026 年 12 月 26 日</p>
<p>riumu.net（https://riumu.net/ の頁）での、見る人の情報の扱いです。riumu.net の下にある別の作品には、それぞれの決まりがあります。</p>
<h2>アクセスの記録</h2>
<p>サーバーは、アクセスの日時・IP アドレス・ブラウザの種類・どこから来たかを記録します。不具合の調査と、不正なアクセスを防ぐためだけに使います。</p>
<h2>Cookie</h2><p>{cookie}</p>
{ads_section}<h2>文字の表示</h2>
<p>文字の形（フォント）を Google Fonts から読み込みます。そのとき、IP アドレスなどが Google に送られます。</p>
<h2>お問い合わせの内容</h2>
<p>メールの内容とアドレスは、返事と対応のためだけに使います。法令に基づく求めがあった場合を除き、ほかの人には渡しません。</p>
<h2>変更</h2><p>内容を変えたときは、この頁を書き換えて、最終更新の日付を直します。</p>
<h2>連絡先</h2><p><a href="/contact/">お問い合わせ</a>からご連絡ください。</p></article>""")
    page("/404.html", "ページが見つかりません｜riumu.net", "お探しのページは見つかりませんでした。", """
<article class="prose"><h1>ページが見つかりません</h1>
<p>住所が変わったか、消えたようです。この番号の意味は、<a href="/slate-errors/errors/404/">404 の頁</a>で読めます。</p>
<p><a class="btn" href="/">トップへ戻る</a></p></article>""")

    if ADS:
        (OUT / "ads.txt").write_text(f"google.com, {CLIENT[3:]}, DIRECT, f08c47fec0942fa0\n")
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {ORIGIN}/sitemap.xml\n")
    urls = ["/", "/about/", "/contact/", "/privacy/", "/anchor-ports/"] + sorted("/" + str(p.parent.relative_to(OUT)) + "/" for p in (OUT / "slate-errors").rglob("index.html"))
    (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{ORIGIN}{u}</loc></url>\n" for u in urls) + "</urlset>\n")


def check():
    """中のリンク切れ・題名の重複・canonical・広告のタグの場所を確かめる。"""
    titles, bad = {}, []
    pages = list(OUT.rglob("*.html"))
    for p in pages:
        s = p.read_text(encoding="utf-8")
        for u in re.findall(r'(?:href|src)="(/[^"#?]*)', s):
            if u.startswith("//"):
                continue
            t = OUT / html.unescape(u).lstrip("/")
            if not (t.is_file() or (t / "index.html").is_file()):
                bad.append((str(p.relative_to(OUT)), u))
        titles.setdefault(re.search(r"<title>(.*?)</title>", s)[1], []).append(p)
        article = bool(re.search(r"slate-errors/errors/\d+/", str(p.relative_to(OUT))))
        port = p == OUT / "anchor-ports/index.html"
        assert ("ad-slot" in s) == bool(ADS and SLOT and article), p
        assert ("adsbygoogle.js" in s) == bool(ADS and (SLOT and article or AUTO and (article or port))), p
        assert ("google-adsense-account" in s) == ADS, p
        assert not re.search(r"github\.io/(slate-errors|anchor-ports)", s), p
    assert not bad, bad
    assert all(len(v) == 1 for v in titles.values()), [k for k, v in titles.items() if len(v) > 1]
    print(len(pages), "頁。リンク切れ 0、題名の重複 0。", "記事の頁だけに 1 枠。" if SLOT else "", "自動広告のスクリプトは記事と Anchor Ports だけ。" if AUTO else "", "" if SLOT or AUTO else "広告の枠とスクリプトは 0")


build()
check()
