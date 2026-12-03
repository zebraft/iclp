// Public release information. Personal contact details come from runtime settings.
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths = new Set(['/', '/support', '/privacy', '/terms']);
const pair = (zh, en) => `<p lang="zh-Hant">${zh}</p><p lang="en" class="english">${en}</p>`;
const section = (title, zh, en) => `<section><h2>${title}</h2>${pair(zh, en)}</section>`;

export function publicInformation(request, env) {
  const path = new URL(request.url).pathname;
  if (env.RELEASE_CHANNEL !== 'public') return null;
  if (path === '/.well-known/openai-apps-challenge') {
    const headers = {'Content-Type':'text/plain;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
    if (!['GET','HEAD'].includes(request.method)) return new Response(null, {status:405,headers:{...headers,Allow:'GET, HEAD'}});
    const challenge = env.OPENAI_APPS_CHALLENGE;
    if (typeof challenge !== 'string' || !/^[A-Za-z0-9_-]{16,256}$/.test(challenge)) return new Response(null, {status:404,headers});
    return new Response(request.method === 'HEAD' ? null : challenge, {headers});
  }
  if (!paths.has(path)) return null;
  const headers = {'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
  if (!['GET','HEAD'].includes(request.method)) return new Response(null, {status:405,headers:{...headers,Allow:'GET, HEAD'}});
  const publisher = env.PUBLIC_PUBLISHER_NAME;
  const email = env.PUBLIC_SUPPORT_EMAIL;
  if (!publisher || !email || !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(email)) return new Response('Public information configuration is incomplete.', {status:503,headers});
  const name = escape(publisher), contact = `<a href="mailto:${escape(email)}">${escape(email)}</a>`;
  const endpoint = escape(new URL('/public-mcp', request.url).href);
  const owner = pair(`本服務由 ${name} 以個人名義維護；不是中央研究院、中國文哲研究所、OCLC 或 OpenAI 的官方服務或背書。`, `Personally maintained by ${name}. This is not an official service of, or an endorsement by, Academia Sinica, ICLP, OCLC, or OpenAI.`);
  const pages = {
    '/': {
      title:'ICLP Library Lookup',
      content:pair('學術書目與館藏查詢工具', 'Academic catalogue discovery and holdings evidence.') + owner
        + section('功能 / What it does', '查詢書籍及其他編目資料、探索期刊論文候選資料、查核館藏與位置、比較書單及匯出所選書目。預設查詢中央研究院館藏範圍（AAE）；使用者明確要求時，可搜尋全球 WorldCat。', 'Search books and other catalogued materials, discover article candidates, inspect holdings and locations, compare bibliographies, and export selected records. The default library scope is Academia Sinica (AAE); worldwide WorldCat discovery is available on explicit request.')
        + section('連線 / Connect', `公開 MCP 位址：<code>${endpoint}</code>。使用不需登入的連線方式；請勿輸入 OCLC 金鑰。`, `Public MCP endpoint: <code>${endpoint}</code>. No end-user authentication is required. Do not enter an OCLC API key.`)
        + section('範圍與限制 / Scope and limits', '書目與館藏僅提供查核依據。請覆核版本、載體、冊次與分館；期刊館藏不代表特定文章的全文使用權。服務不提供讀者帳戶、借閱狀態、電子郵件寄送、採購或薦購送件。', 'Catalogue results are evidence for review. Check editions, formats, volumes and branches; journal holdings do not prove full-text access to an article. The service has no patron accounts, circulation status, email sending, purchasing or recommendation-submission tools.')
        + section('費用與支援 / Cost and support', `使用本工具免費，沒有付款或購買流程。查詢受共用額度與速率限制。支援：${contact}。`, `The tool is free, with no payment or purchasing workflow. Shared quotas and rate limits apply. Support: ${contact}.`)
    },
    '/support': {
      title:'使用支援 / Support',
      content:owner + section('聯絡維護者 / Contact the maintainer', `請寄信至 ${contact}。請附工具名稱、發生時間、公開書目或 OCLC 編號，以及已遮蔽敏感資訊的錯誤訊息。請勿寄送密碼、API 金鑰或私人研究者資料。`, `Email ${contact}. Include the tool name, time, public bibliography or OCLC number, and a redacted error message. Do not send passwords, API keys or private researcher information.`)
        + section('館藏查詢問題 / Catalogue questions', '找不到書目不代表全院沒有館藏；API 失敗代表無法查證。請附原始題名、作者、ISBN、版本或載體，並以館藏目錄及圖書館提供的資訊覆核。', 'A bounded no-match does not establish absence across the institution. An API failure means unable to verify. Include the original title, author, ISBN, edition or format, and confirm evidence against the catalogue and library information.')
        + section('額度限制 / Query limits', '服務目前限制每個來源每分鐘 20 次館藏相關工具呼叫，共用每日 200 次。一次工具呼叫可能包含多次上游查詢。遇到額度限制時，請稍後再試；請勿繞過限制。', 'The current limits are 20 catalogue-related tool calls per source per minute and 200 shared calls per day. A tool call can make several upstream queries. Retry later after a quota response; do not bypass the limits.')
    },
    '/privacy': {
      title:'隱私權政策 / Privacy policy',
      content:pair('生效日期：2026 年 12 月 2 日。', 'Effective date: 2 December 2026.') + owner
        + section('處理的資料與用途 / Data and purposes', '本服務接收 MCP 工具呼叫中的查詢字串、書目欄位、選取的書目編號，以及連線的技術資料，用於執行查詢、整理書單、匯出 CSV、維持服務安全及限制流量。本服務不主動讀取完整對話或讀者帳戶。', 'The service receives search strings, bibliographic fields, selected record IDs and connection metadata in MCP requests. These support catalogue queries, list preparation, CSV export, service security and rate limits. It does not independently retrieve entire conversations or patron accounts.')
        + section('服務提供者 / Service providers', '查詢條件及必要的書目識別碼會傳送至 OCLC；連線由 Cloudflare 處理。本服務不把使用者的原始 IP 位址加入 OCLC 查詢。使用者選用的 ChatGPT 或其他 MCP 用戶端，會依其自己的政策處理資料。', 'Query terms and necessary bibliographic identifiers are sent to OCLC, and Cloudflare processes the connection. The application does not add the caller’s raw IP address to OCLC queries. ChatGPT or another MCP client processes data under its own policies.')
        + section('儲存與保留 / Storage and retention', '本應用程式不建立持久的搜尋紀錄、選書紀錄、研究者個人檔案或 CSV 檔案。書目查詢與結果可暫存在伺服器記憶體中；一般結果最多重用五分鐘，零筆結果最多重用一分鐘，並於快取汰換或執行個體結束時移除。速率限制使用每日變動的 IP 衍生雜湊值與計數，不儲存原始 IP 或查詢文字；逾期計數依每小時排程清理。', 'The application does not create persistent search histories, selection histories, researcher profiles or CSV files. Catalogue queries and results can be cached in server memory; ordinary results are reused for up to five minutes and empty results for up to one minute, with removal on cache eviction or instance termination. Rate limiting stores daily changing IP-derived hashes and counters, not raw IP addresses or query text; expired counters are cleaned on an hourly schedule.')
        + section('其他資料處理 / Other processing', '應用程式本身不加入追蹤 Cookie、廣告追蹤或分析程式碼，也不主動記錄查詢內容。Cloudflare、OCLC 與用戶端可能依各自政策保留技術或服務紀錄；本政策不替第三方承諾其保留期限。', 'The application adds no tracking cookies, advertising trackers or analytics scripts, and does not deliberately log query contents. Cloudflare, OCLC and the client may retain technical or service records under their own policies; this policy does not promise a retention period on their behalf.')
        + section('支援與資料請求 / Support and data requests', `寄給維護者的支援郵件，僅保留至處理請求所需的期間及履行法律義務所需的期間。如需詢問資料處理或請求刪除維護者持有的支援資料，請聯絡 ${contact}。本服務無法代為刪除其他提供者持有的資料。請勿在工具輸入或郵件中提供秘密或不必要的個人資料。`, `Support emails are retained only as long as needed to resolve the request and meet legal obligations. Contact ${contact} about processing or deletion of support data held by the maintainer. The service cannot delete data held by other providers. Do not submit secrets or unnecessary personal information in tool inputs or email.`)
        + `<p><a href="https://policies.oclc.org/en/privacy/privacy-statement.html">OCLC 隱私權政策 / OCLC privacy statement</a> · <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare 隱私權政策 / Cloudflare privacy policy</a></p>`
    },
    '/terms': {
      title:'使用條款 / Terms of use',
      content:pair('生效日期：2026 年 12 月 2 日。', 'Effective date: 2 December 2026.') + owner
        + section('服務內容 / Service', '本工具免費提供學術書目探索、館藏查核依據、書單整理及 CSV 匯出。不提供付款、購買、借閱或機構薦購送件。工具名稱、館藏機構名稱及資料來源不代表官方背書。', 'This free tool provides academic discovery, holdings evidence, bibliography preparation and CSV export. It does not provide payments, purchasing, circulation or institutional recommendation submission. Its name, configured library and data sources do not imply official endorsement.')
        + section('使用責任 / Responsible use', '請依適用法規與資料來源的使用條件使用本服務及其資料。請勿提交秘密或不必要的個人資料、繞過額度限制、干擾服務，或嘗試存取讀者帳戶或非公開館藏欄位。', 'Use the service and returned data consistently with applicable law and data-source terms. Do not submit secrets or unnecessary personal information, bypass limits, disrupt the service, or attempt access to patron accounts or nonpublic holdings fields.')
        + section('結果與可用性 / Results and availability', '編目與館藏涵蓋範圍可能不完整，且可能隨時間變動。使用前請覆核題名、版本、載體、冊次、位置與目錄連結；未查得資料及服務錯誤不等於沒有館藏。服務按可用狀態提供，可能受維護、提供者變更與共用額度影響。', 'Catalogue and holdings coverage can be incomplete and can change. Verify titles, editions, formats, volumes, locations and catalogue links before relying on results. No-match results and service errors do not establish absence of holdings. Availability is subject to maintenance, provider changes and shared quotas.')
        + section('資料權利與聯絡 / Data rights and contact', `書目與來源資料的權利仍屬各權利人；本服務不授予額外的全文或資料再利用權利。資料處理方式請參閱隱私權政策。服務與條款更新將公布於此網站。問題或更正請聯絡 ${contact}。`, `Rights in catalogue and source data remain with their respective holders; this service grants no additional full-text or data-reuse rights. See the privacy policy for data practices. Service and terms updates will be posted on this site. Contact ${contact} for questions or corrections.`)
    }
  };
  const page = pages[path];
  const html = `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${page.title} · ICLP Library Lookup</title><style>body{margin:0;background:#f7f6f2;color:#173437;font:17px/1.7 system-ui,sans-serif}main{max-width:840px;margin:auto;padding:32px 24px 64px}nav{display:flex;flex-wrap:wrap;gap:18px;border-bottom:1px solid #d8dfdb;padding-bottom:18px}a{color:#005b57}h1{font-size:2.1rem;line-height:1.25;margin-top:32px}h2{font-size:1.2rem;margin:0 0 12px}section{background:#fff;padding:24px;margin:20px 0;border:1px solid #d8dfdb;border-radius:12px}p{margin:10px 0}.english{color:#425e61}code{font-size:.9rem;overflow-wrap:anywhere}footer{margin-top:32px;font-size:.9rem}</style><main><nav aria-label="主要導覽 / Main navigation"><a href="/">ICLP Library Lookup</a><a href="/support">支援 / Support</a><a href="/privacy">隱私權 / Privacy</a><a href="/terms">條款 / Terms</a></nav><h1>${page.title}</h1>${page.content}<footer>${name} · ${contact}</footer></main></html>`;
  return new Response(request.method === 'HEAD' ? null : html, {headers});
}
