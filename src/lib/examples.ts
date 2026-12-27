/**
 * 「実際にはこう見える」に出す、番号ごとのやり取りの例。
 * response の先頭が「*」の行は、見てほしい所として色を付ける。
 * 本文を持てない番号（1xx・204・205・304）には、本文を書かない（RFC 9110 §15.2・§15.3.5・§15.3.6・§15.4.5）。
 */
export interface Example {
  request: string;
  response: string;
  look: string;
}

const html = (title: string, extra = '') => `Content-Type: text/html; charset=utf-8

<!DOCTYPE html>
<html lang="ja"><body><h1>${title}</h1>${extra}</body></html>`;
const json = (body: string) => `Content-Type: application/json

${body}`;
const get = (path: string) => `curl -i https://example.com${path}`;
const send = (method: string, path: string, body: string) =>
  `curl -i -X ${method} https://example.com${path} \\
  -H 'Content-Type: application/json' \\
  -d '${body}'`;

export const examples: Record<number, Example> = {
  100: {
    request: `curl -i https://example.com/photos \\
  -H 'Expect: 100-continue' \\
  --data-binary @photo.jpg`,
    response: `*HTTP/1.1 100 Continue

HTTP/1.1 201 Created
Location: /photos/42
Content-Length: 0`,
    look: '先に 100 だけが届き、写真を送り終えたあとに、最後の返事（ここでは 201）が届きます。',
  },
  101: {
    request: `curl -i --http1.1 https://example.com/chat \\
  -H 'Connection: Upgrade' \\
  -H 'Upgrade: websocket' \\
  -H 'Sec-WebSocket-Version: 13' \\
  -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ=='`,
    response: `HTTP/1.1 101 Switching Protocols
*Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=`,
    look: 'Upgrade の行に、これから使う話し方が書かれています。このあとは HTTP ではなく WebSocket で話します。',
  },
  102: {
    request: `curl -i -X COPY https://example.com/files/ \\
  -H 'Destination: https://example.com/backup/'`,
    response: `*HTTP/1.1 102 Processing

HTTP/1.1 201 Created
Content-Length: 0`,
    look: '「まだ作業中」の 102 が先に届き、写し終えると最後の返事が届きます。',
  },
  103: {
    request: get('/'),
    response: `HTTP/1.1 103 Early Hints
*Link: </style.css>; rel=preload; as=style

HTTP/1.1 200 OK
Link: </style.css>; rel=preload; as=style
${html('放課後の黒板')}`,
    look: 'Link の行が「先に読み込んでおくとよいもの」です。ページ本体は、あとの 200 で届きます。',
  },
  200: {
    request: get('/hello'),
    response: `*HTTP/1.1 200 OK
${html('こんにちは')}`,
    look: '1 行目が結果、続く行が荷札（ヘッダ）、空行の下が中身です。ほかの番号も、この形で届きます（中身の無い番号もあります）。',
  },
  201: {
    request: send('POST', '/notes', '{"title":"放課後の宿題"}'),
    response: `HTTP/1.1 201 Created
*Location: /notes/42
${json('{"id":42,"title":"放課後の宿題"}')}`,
    look: 'Location に、新しくできたものの住所が書かれています。',
  },
  202: {
    request: `curl -i -X POST https://example.com/exports`,
    response: `HTTP/1.1 202 Accepted
${json('*{"status":"waiting","check":"/exports/7"}')}`,
    look: '中身は結果ではなく「受付票」です。check の住所を見に行くと、進み具合が分かる作りです。',
  },
  203: {
    request: get('/news'),
    response: `HTTP/1.1 203 Non-Authoritative Information
*Via: 1.1 proxy.example.net
${html('きょうのお知らせ')}`,
    look: 'Via は、返事が通ってきた中継役の名前です。203 は、途中の中継役が中身に手を加えたという印です。',
  },
  204: {
    request: `curl -i -X DELETE https://example.com/notes/42`,
    response: `*HTTP/1.1 204 No Content
Date: Mon, 28 Dec 2026 06:00:00 GMT`,
    look: '返事はここで終わりです。空行の下の中身はありません。',
  },
  205: {
    request: `curl -i https://example.com/survey -d 'answer=42'`,
    response: `HTTP/1.1 205 Reset Content
*Content-Length: 0`,
    look: '中身の長さが 0 です。入力欄を戻す仕事は、受け取った側がします。',
  },
  206: {
    request: `curl -i https://example.com/hello.txt \\
  -H 'Range: bytes=0-4'`,
    response: `HTTP/1.1 206 Partial Content
*Content-Range: bytes 0-4/12
Content-Length: 5
Content-Type: text/plain

Hello`,
    look: 'Content-Range は「全部で 12 バイトのうち、0〜4 番目」という意味です。',
  },
  207: {
    request: `curl -i -X DELETE https://example.com/files/`,
    response: `HTTP/1.1 207 Multi-Status
Content-Type: application/xml; charset=utf-8

<D:multistatus xmlns:D="DAV:">
 <D:response>
  <D:href>/files/a.txt</D:href>
*  <D:status>HTTP/1.1 423 Locked</D:status>
 </D:response>
</D:multistatus>`,
    look: '結果は 1 行目ではなく、中身の status に 1 件ずつ書かれます。フォルダを消す例では、消せなかったものだけが並びます。',
  },
  208: {
    request: `curl -i -X PROPFIND https://example.com/files/ \\
  -H 'Depth: infinity' -H 'DAV: bind'`,
    response: `HTTP/1.1 207 Multi-Status
Content-Type: application/xml; charset=utf-8

<D:multistatus xmlns:D="DAV:">
 <D:response>
  <D:href>/files/photos/</D:href>
  <D:propstat>
   <D:prop>
    <D:displayname>photos</D:displayname>
   </D:prop>
   <D:status>HTTP/1.1 200 OK</D:status>
  </D:propstat>
 </D:response>
 <D:response>
  <D:href>/files/alias/</D:href>
  <D:propstat>
   <D:prop>
    <D:displayname>photos</D:displayname>
   </D:prop>
*   <D:status>HTTP/1.1 208 Already Reported</D:status>
  </D:propstat>
 </D:response>
</D:multistatus>`,
    look: '208 は 1 行目ではなく、207 の中身に出てきます。photos と alias は同じフォルダの 2 つの名前なので、alias の下は並べません。',
  },
  226: {
    request: `curl -i https://example.com/feed \\
  -H 'A-IM: vcdiff' -H 'If-None-Match: "v1"'`,
    response: `HTTP/1.1 226 IM Used
ETag: "v2"
*IM: vcdiff
Delta-Base: "v1"

（v1 から v2 への差分）`,
    look: 'IM は差分の作り方、Delta-Base は「どの版からの差分か」です。手元の v1 と合わせて v2 を作ります。',
  },
  300: {
    request: get('/guide'),
    response: `HTTP/1.1 300 Multiple Choices
Content-Type: text/html; charset=utf-8

<ul>
*  <li><a href="/guide.ja.html">日本語</a></li>
*  <li><a href="/guide.en.html">English</a></li>
</ul>`,
    look: '中身が候補の一覧です。どれを開くかは、受け取った側が選びます。',
  },
  301: {
    request: get('/old-page'),
    response: `HTTP/1.1 301 Moved Permanently
*Location: https://example.com/new-page
Content-Length: 0`,
    look: 'Location が引っ越し先です。ブラウザは、この住所をすぐに開き直します。',
  },
  302: {
    request: get('/mypage'),
    response: `HTTP/1.1 302 Found
*Location: /login
Content-Length: 0`,
    look: 'Location が一時的な行き先です。元の住所は、これからも使えます。',
  },
  303: {
    request: `curl -i https://example.com/orders -d 'item=chalk'`,
    response: `HTTP/1.1 303 See Other
*Location: /orders/42
Content-Length: 0`,
    look: '注文を受け付けたあと、結果のページを GET で見に行かせます。読み込み直しても、注文は二重になりません。',
  },
  304: {
    request: `curl -i https://example.com/style.css \\
  -H 'If-None-Match: "v1"'`,
    response: `*HTTP/1.1 304 Not Modified
ETag: "v1"
Cache-Control: max-age=3600`,
    look: '中身はありません。手元に取ってある "v1" を、そのまま使ってよいという返事です。',
  },
  305: {
    request: get('/library'),
    response: `HTTP/1.1 305 Use Proxy
*Location: http://proxy.example.com:8080/
Content-Length: 0`,
    look: 'Location に中継役の住所が書かれた、昔の形です。いまのブラウザは従いません。',
  },
  307: {
    request: `curl -i https://example.com/orders -d 'item=chalk'`,
    response: `HTTP/1.1 307 Temporary Redirect
*Location: https://backup.example.com/orders
Content-Length: 0`,
    look: '行き先が変わっても、送り方（POST）と中身（item=chalk）はそのまま送り直します。',
  },
  308: {
    request: `curl -i https://example.com/old-orders -d 'item=chalk'`,
    response: `HTTP/1.1 308 Permanent Redirect
*Location: https://example.com/orders
Content-Length: 0`,
    look: '301 と同じ「ずっと引っ越し」で、送り方（POST）と中身を変えずに送り直します。',
  },
  400: {
    request: send('POST', '/notes', '{"title":"宿題"'),
    response: `HTTP/1.1 400 Bad Request
${json('*{"error":"JSON の終わりの } がありません"}')}`,
    look: '送った JSON の最後の } が抜けています。何が悪いかは、中身に書かれていることが多いです。',
  },
  401: {
    request: get('/api/me'),
    response: `HTTP/1.1 401 Unauthorized
*WWW-Authenticate: Bearer realm="example"
${json('{"error":"ログインが必要です"}')}`,
    look: 'WWW-Authenticate に、どの方法で名乗ればよいかが書かれています。401 には必ず付ける決まりです。',
  },
  402: {
    request: get('/api/reports'),
    response: `HTTP/1.1 402 Payment Required
${json('*{"error":"今月の無料分を使い切りました"}')}`,
    look: '決まった形はありません。何の支払いが要るかは、サービスごとに中身で知らせます。',
  },
  403: {
    request: `curl -i https://example.com/admin \\
  -H 'Authorization: Bearer （生徒のトークン）'`,
    response: `*HTTP/1.1 403 Forbidden
${json('{"error":"先生だけが見られます"}')}`,
    look: 'だれなのかは伝わっています。それでも、この人には見せられないという返事です。',
  },
  404: {
    request: get('/no-such-page'),
    response: `*HTTP/1.1 404 Not Found
${html('ページが見つかりません')}`,
    look: '見た目は各サイトの自由ですが、1 行目の番号は同じです。画面に番号が出ないサイトでも、ここで確かめられます。',
  },
  405: {
    request: `curl -i -X DELETE https://example.com/about`,
    response: `HTTP/1.1 405 Method Not Allowed
*Allow: GET, HEAD
Content-Length: 0`,
    look: 'Allow に、この住所で使える送り方が並びます。405 には必ず付ける決まりです。',
  },
  406: {
    request: `curl -i https://example.com/notes/42 \\
  -H 'Accept: application/xml'`,
    response: `HTTP/1.1 406 Not Acceptable
${json('*{"available":["application/json"]}')}`,
    look: 'XML がほしいと頼みましたが、サーバーは JSON しか用意していません。',
  },
  407: {
    request: `curl -i http://example.com/ \\
  -x http://proxy.example.net:8080`,
    response: `HTTP/1.1 407 Proxy Authentication Required
*Proxy-Authenticate: Basic realm="school-proxy"
Content-Length: 0`,
    look: '断ったのは目的のサイトではなく、途中のプロキシです。名乗り方は Proxy-Authenticate に書かれています。',
  },
  408: {
    request: `curl -i https://example.com/upload \\
  --limit-rate 1 --data-binary @big.zip`,
    response: `HTTP/1.1 408 Request Timeout
*Connection: close
Content-Length: 0`,
    look: 'とてもゆっくり送った例です。待ちきれなくなったサーバーは、接続も閉じます。',
  },
  409: {
    request: send('PUT', '/notes/42', '{"version":3,"title":"宿題"}'),
    response: `HTTP/1.1 409 Conflict
${json('*{"error":"ほかの人が先に書き換えました","version":4}')}`,
    look: '版 3 を元に直そうとしましたが、サーバーはもう版 4 です。',
  },
  410: {
    request: get('/campaign-2020'),
    response: `*HTTP/1.1 410 Gone
${html('このキャンペーンは終わりました')}`,
    look: '見た目は 404 と似ていても、番号で「前はあった。もう戻らない見込み」と伝えます。',
  },
  411: {
    request: `curl -i https://example.com/upload \\
  -H 'Transfer-Encoding: chunked' \\
  --data-binary @notes.txt`,
    response: `*HTTP/1.1 411 Length Required
Content-Length: 0`,
    look: '長さを告げずに小分けで送った例です。Transfer-Encoding の行を外すと、curl が長さ（Content-Length）を付けて送ります。',
  },
  412: {
    request: `curl -i -X PUT https://example.com/notes/42 \\
  -H 'If-Match: "v1"' \\
  --data-binary @note.json`,
    response: `*HTTP/1.1 412 Precondition Failed
${json('{"error":"手元の版が古くなっています"}')}`,
    look: 'If-Match で「"v1" のままなら書き換えて」と頼みましたが、もう "v1" ではありませんでした。',
  },
  413: {
    request: `curl -i https://example.com/upload \\
  --data-binary @movie.mp4`,
    response: `HTTP/1.1 413 Content Too Large
Connection: close
${json('*{"error":"送れるのは 10 MB までです"}')}`,
    look: '上限の大きさは、サーバーごとに違います。中身に書かれていないときは、説明のページで確かめます。',
  },
  414: {
    request: `curl -i "https://example.com/search?q=（9,000 文字）"`,
    response: `*HTTP/1.1 414 URI Too Long
Connection: close
Content-Length: 0`,
    look: '長すぎるのは URL です。サーバーが POST でも受け付ける作りなら、同じ文字を本文に入れて送れます。',
  },
  415: {
    request: `curl -i https://example.com/notes \\
  -H 'Content-Type: text/plain' \\
  -d '放課後の宿題'`,
    response: `HTTP/1.1 415 Unsupported Media Type
*Accept: application/json
Content-Length: 0`,
    look: 'ただの文字を送りました。Accept に、受け取れる形式が書かれています。',
  },
  416: {
    request: `curl -i https://example.com/hello.txt \\
  -H 'Range: bytes=5000-'`,
    response: `HTTP/1.1 416 Range Not Satisfiable
*Content-Range: bytes */12
Content-Length: 0`,
    look: 'Content-Range の 12 が、本当の大きさです。5,000 番目から先は、ありません。',
  },
  417: {
    request: `curl -i https://example.com/photos \\
  -H 'Expect: 100-continue' \\
  --data-binary @photo.jpg`,
    response: `*HTTP/1.1 417 Expectation Failed
Content-Length: 0`,
    look: "Expect の確認に応えられないという返事です。curl なら -H 'Expect:' で外せます。",
  },
  418: {
    request: `curl -i -X BREW https://example.com/pot \\
  -H 'Content-Type: message/coffeepot' \\
  -d 'start'`,
    response: `*HTTP/1.1 418 I'm a teapot
Content-Type: text/plain; charset=utf-8

わたしはティーポットです。`,
    look: 'BREW は「コーヒーを淹れて」と頼む、冗談のメソッドです。頼まれた相手がティーポットだったため、断りました。',
  },
  421: {
    request: `curl -i https://b.example.com/ \\
  --resolve b.example.com:443:192.0.2.10`,
    response: `*HTTP/1.1 421 Misdirected Request
Content-Length: 0`,
    look: 'b あての頼みが、b を受け持たないサーバーに届きました。別の接続でつなぎ直します。',
  },
  422: {
    request: send('POST', '/members', '{"email":"kokuban"}'),
    response: `HTTP/1.1 422 Unprocessable Content
${json('*{"errors":{"email":"メールアドレスの形ではありません"}}')}`,
    look: 'JSON の形は合っていて、読めています。値がおかしいことを、欄の名前つきで知らせています。',
  },
  423: {
    request: `curl -i -X PUT https://example.com/files/a.txt \\
  --data-binary @a.txt`,
    response: `HTTP/1.1 423 Locked
Content-Type: application/xml; charset=utf-8

<D:error xmlns:D="DAV:">
 <D:lock-token-submitted>
*  <D:href>/files/a.txt</D:href>
 </D:lock-token-submitted>
</D:error>`,
    look: 'href のファイルに鍵が掛かっています。自分で掛けた鍵なら、その合言葉（ロックトークン）を添えて送り直します。',
  },
  424: {
    request: `curl -i -X PROPPATCH https://example.com/files/a.txt \\
  -H 'Content-Type: application/xml' \\
  --data-binary @props.xml`,
    response: `HTTP/1.1 207 Multi-Status
Content-Type: application/xml; charset=utf-8

<D:multistatus xmlns:D="DAV:">
 <D:response>
  <D:href>/files/a.txt</D:href>
  <D:propstat>
   <D:prop>
    <D:getetag/>
   </D:prop>
   <D:status>HTTP/1.1 403 Forbidden</D:status>
  </D:propstat>
  <D:propstat>
   <D:prop>
    <D:displayname/>
   </D:prop>
*   <D:status>HTTP/1.1 424 Failed Dependency</D:status>
  </D:propstat>
 </D:response>
</D:multistatus>`,
    look: '2 つの変更をまとめて頼み、片方が 403 で断られたため、もう片方も 424 で取りやめになりました。',
  },
  425: {
    request: `curl -i https://example.com/news \\
  -H 'Early-Data: 1'`,
    response: `*HTTP/1.1 425 Too Early
Content-Length: 0`,
    look: 'Early-Data: 1 は、中継役が付ける「あいさつが済む前に届いた」という印です。あいさつが済んでから、この印の付かない形で送り直すと通ります。',
  },
  426: {
    request: get('/chat'),
    response: `HTTP/1.1 426 Upgrade Required
*Upgrade: websocket
Connection: Upgrade
Content-Length: 0`,
    look: 'Upgrade に、切り替えてほしい話し方が書かれています。426 には必ず付ける決まりです。',
  },
  428: {
    request: send('PUT', '/notes/42', '{"title":"宿題"}'),
    response: `HTTP/1.1 428 Precondition Required
${json('*{"error":"If-Match を付けて送ってください"}')}`,
    look: '「どの版を直すのか」を添えずに送ったため、止められました。If-Match に、取ってきたときの ETag を入れます。',
  },
  429: {
    request: get('/api/search?q=chalk'),
    response: `HTTP/1.1 429 Too Many Requests
*Retry-After: 30
Content-Length: 0`,
    look: 'Retry-After は「30 秒待ってから」という意味です。日時で書かれていることもあります。',
  },
  431: {
    request: `curl -i https://example.com/ -b 'memo=（20,000 文字）'`,
    response: `*HTTP/1.1 431 Request Header Fields Too Large
Connection: close
Content-Length: 0`,
    look: 'Cookie はヘッダに入れて送られます。大きすぎる Cookie を付けたため、断られました。',
  },
  451: {
    request: get('/articles/42'),
    response: `HTTP/1.1 451 Unavailable For Legal Reasons
*Link: <https://authority.example.org/>; rel="blocked-by"
${html('法律上の理由により、表示できません')}`,
    look: 'Link の blocked-by は、止めている組織の住所です。',
  },
  500: {
    request: get('/orders/42'),
    response: `*HTTP/1.1 500 Internal Server Error
${html('サーバーで問題が起きました')}`,
    look: '外から見えるのは、番号と短い文だけです。理由を調べるときは、同じ時刻のサーバーの記録（ログ）を読みます。',
  },
  501: {
    request: `curl -i -X PATCH https://example.com/notes/42`,
    response: `*HTTP/1.1 501 Not Implemented
Content-Length: 0`,
    look: 'PATCH という送り方を、このサーバーは知りません。知っていて、この住所でだけ断るときは 405 です。',
  },
  502: {
    request: get('/'),
    response: `HTTP/1.1 502 Bad Gateway
*Server: nginx
${html('502 Bad Gateway')}`,
    look: 'Server の nginx は中継役の名前です。返事をしたのは中継役で、壊れた返事は奥のサーバーから来ています。',
  },
  503: {
    request: get('/'),
    response: `HTTP/1.1 503 Service Unavailable
*Retry-After: 120
${html('ただいまメンテナンス中です')}`,
    look: 'Retry-After があれば、その秒数（ここでは 2 分）か、書かれた日時まで待ちます。無いこともあります。',
  },
  504: {
    request: get('/reports/yearly'),
    response: `HTTP/1.1 504 Gateway Timeout
*Server: nginx
${html('504 Gateway Time-out')}`,
    look: '中継役の nginx が、奥のサーバーを待ちきれずに返した番号です。nginx は「Gateway Time-out」と書きます。',
  },
  505: {
    request: `curl -i --http1.1 https://example.com/`,
    response: `*HTTP/1.1 505 HTTP Version Not Supported
Content-Type: text/plain; charset=utf-8

HTTP/2 でつないでください。`,
    look: '頼むときの版（ここでは HTTP/1.1）が、受け付けてもらえませんでした。使える版が、中身に書かれていることがあります。',
  },
  506: {
    request: `curl -i https://example.com/guide \\
  -H 'Negotiate: trans'`,
    response: `*HTTP/1.1 506 Variant Also Negotiates
Content-Length: 0`,
    look: '頼み方に問題はありません。サーバーが、選び分けた先でまた選び分ける設定になっています。',
  },
  507: {
    request: `curl -i -X PUT https://example.com/files/photos.zip \\
  --data-binary @photos.zip`,
    response: `*HTTP/1.1 507 Insufficient Storage
Content-Length: 0`,
    look: '送ったファイルを置く場所が足りません。大きさの決まりを超えただけなら 413 です。',
  },
  508: {
    request: `curl -i -X PROPFIND https://example.com/files/ \\
  -H 'Depth: infinity'`,
    response: `*HTTP/1.1 508 Loop Detected
Content-Length: 0`,
    look: 'フォルダの中を最後までたどる頼み（Depth: infinity）で、同じ所に戻ってきてしまいました。',
  },
  510: {
    request: get('/archive'),
    response: `*HTTP/1.1 510 Not Extended
${html('必要な拡張が付いていません')}`,
    look: '何を付ければよいかは、サーバーが知らせるよう勧められています。いまのサイトで見ることは、まずありません。',
  },
  511: {
    request: `curl -i http://example.com/`,
    response: `HTTP/1.1 511 Network Authentication Required
Content-Type: text/html; charset=utf-8

*<p>Wi-Fi を使うには<a href="https://login.example.net/">手続き</a>をしてください。</p>`,
    look: '返事をしたのは example.com ではなく、つないだ Wi-Fi です。リンク先で手続きを済ませます。',
  },
};
