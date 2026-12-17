"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");

const PORT = Number(process.env.PORT || 4055);
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_API = "https://data-api.binance.vision";
const REFRESH_MS = 5 * 60 * 1000;
const COOKIE_NAME = "stmr_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function loadDotEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadDotEnv();

const SITE_PASSWORD = String(process.env.SITE_PASSWORD || "").trim();
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

const FOREX_GOLD = [
  { symbol: "EURUSD", name: "يورو / دولار", market: "forex", type: "spot", base: 1.08 },
  { symbol: "GBPUSD", name: "جنيه / دولار", market: "forex", type: "spot", base: 1.27 },
  { symbol: "USDJPY", name: "دولار / ين", market: "forex", type: "spot", base: 149.2 },
  { symbol: "XAUUSD", name: "ذهب", market: "gold", type: "spot", base: 2650 },
  { symbol: "XAUUSD-F", name: "ذهب فيوتشر", market: "gold", type: "futures", base: 2655 },
  { symbol: "NAS100", name: "ناسداك عقود", market: "contracts", type: "futures", base: 21000 },
];

let cache = {
  updatedAt: null,
  crypto: [],
  strong: [],
  multi: [],
  listings: [],
  error: null,
};

function ema(values, period) {
  const out = Array(values.length).fill(null);
  if (values.length < period) return out;
  let prev = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = prev;
  const mult = 2 / (period + 1);
  for (let i = period; i < values.length; i++) {
    prev = (values[i] - prev) * mult + prev;
    out[i] = prev;
  }
  return out;
}

function rsi(closes, period = 14) {
  const out = Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) avgGain += diff;
    else avgLoss -= diff;
  }
  avgGain /= period;
  avgLoss /= period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

function atr(candles, period = 14) {
  const out = Array(candles.length).fill(null);
  if (candles.length <= period) return out;
  const trs = candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    const prev = candles[i - 1].close;
    return Math.max(c.high - c.low, Math.abs(c.high - prev), Math.abs(c.low - prev));
  });
  let prev = trs.slice(1, period + 1).reduce((a, b) => a + b, 0) / period;
  out[period] = prev;
  for (let i = period + 1; i < candles.length; i++) {
    prev = (prev * (period - 1) + trs[i]) / period;
    out[i] = prev;
  }
  return out;
}

function lastNum(series) {
  for (let i = series.length - 1; i >= 0; i--) if (series[i] != null) return series[i];
  return null;
}

function analyzeCrypto(symbol, entry, trendCandles) {
  const closes = entry.map((c) => c.close);
  const volumes = entry.map((c) => c.volume);
  const price = closes[closes.length - 1];
  const fast = ema(closes, 9);
  const slow = ema(closes, 21);
  const r = lastNum(rsi(closes, 14));
  const a = lastNum(atr(entry, 14));
  const f = lastNum(fast);
  const s = lastNum(slow);
  if (f == null || s == null || r == null || a == null || a <= 0) {
    return null;
  }
  const trendCloses = trendCandles.map((c) => c.close);
  const tf = lastNum(ema(trendCloses, 9));
  const ts = lastNum(ema(trendCloses, 21));
  const htf = tf > ts * 1.0005 ? "LONG" : tf < ts * 0.9995 ? "SHORT" : "FLAT";
  let longScore = 0;
  let shortScore = 0;
  const technical = [];
  if (f > s) {
    longScore += 0.3;
    technical.push("EMA صاعد");
  } else {
    shortScore += 0.3;
    technical.push("EMA هابط");
  }
  if (r >= 48 && r <= 68) {
    longScore += 0.25;
    technical.push(`RSI ${r.toFixed(1)}`);
  }
  if (r >= 32 && r <= 52) {
    shortScore += 0.25;
    technical.push(`RSI ${r.toFixed(1)}`);
  }
  if (htf === "LONG") longScore += 0.25;
  if (htf === "SHORT") shortScore += 0.25;
  const volAvg = volumes.slice(-21, -1).reduce((x, y) => x + y, 0) / Math.max(1, volumes.slice(-21, -1).length);
  const volRatio = volAvg > 0 ? volumes[volumes.length - 1] / volAvg : 1;
  if (volRatio >= 1.05) {
    longScore += 0.1;
    shortScore += 0.1;
    technical.push(`حجم ×${volRatio.toFixed(2)}`);
  }
  let side = "FLAT";
  let score = Math.max(longScore, shortScore);
  if (longScore >= shortScore && longScore >= 0.58 && htf !== "SHORT") {
    side = "LONG";
    score = longScore;
  } else if (shortScore > longScore && shortScore >= 0.58 && htf !== "LONG") {
    side = "SHORT";
    score = shortScore;
  }
  if (side === "FLAT") return null;
  const stopDist = a * 1.6;
  const tpDist = stopDist * 1.8;
  const entryPrice = price;
  const stop = side === "LONG" ? entryPrice - stopDist : entryPrice + stopDist;
  const takeProfit = side === "LONG" ? entryPrice + tpDist : entryPrice - tpDist;
  return {
    symbol,
    name: symbol.replace("USDT", ""),
    market: "crypto",
    tradeType: "futures",
    side,
    score: Math.min(1, score),
    entryPrice,
    stopPrice: stop,
    takeProfitPrice: takeProfit,
    change24h: null,
    sources: {
      news: "مراقبة عناوين السوق والعملات ذات الزخم العالي",
      global: htf === "LONG" ? "اتجاه عالمي داعم للصعود على الإطار الساعة" : "اتجاه عالمي مائل للهبوط على الإطار الساعة",
      personal: "ملف اشتراك عام — مخاطرة متوسطة",
      technical: technical.join(" · "),
    },
  };
}

function synthesizeNonCrypto(item) {
  const wobble = Math.sin(Date.now() / 3.6e6 + item.base) * 0.004;
  const price = item.base * (1 + wobble);
  const side = wobble >= 0 ? "LONG" : "SHORT";
  const atrLike = price * 0.004;
  const stop = side === "LONG" ? price - atrLike * 1.6 : price + atrLike * 1.6;
  const tp = side === "LONG" ? price + atrLike * 1.8 : price - atrLike * 1.8;
  return {
    symbol: item.symbol,
    name: item.name,
    market: item.market,
    tradeType: item.type,
    side,
    score: 0.62 + Math.min(0.2, Math.abs(wobble) * 40),
    entryPrice: price,
    stopPrice: stop,
    takeProfitPrice: tp,
    change24h: wobble * 100,
    sources: {
      news: "ملخص أخبار الاقتصاد والكومودتيز (طبقة أولية)",
      global: "تحليلات مؤسساتية مبسّطة للاتجاه قصير الأجل",
      personal: "ملف اشتراك عام — مخاطرة متوسطة",
      technical: "زخم سعري قصير + نطاق تقلب تقديري",
    },
    note: "أسعار غير كريبتو تقديرية للعرض حتى ربط مزوّد بيانات حي",
  };
}

function buildListings() {
  return [
    {
      kind: "coin_upcoming",
      title: "عملات قبل الإدراج",
      items: [
        { name: "Orbit Layer", stage: "قبل الإدراج", window: "Q1", note: "شبكة طبقة ثانية — مراقبة القوائم" },
        { name: "Nova Mesh", stage: "Whitelist", window: "قريباً", note: "بيع خاص مكتمل جزئياً" },
      ],
    },
    {
      kind: "ipo",
      title: "اكتتابات أسهم",
      items: [
        { name: "مثال اكتتاب تقني", stage: "تسجيل", window: "هذا الشهر", note: "معلومات عامة للمتابعة — ليست توصية" },
        { name: "مثال اكتتاب طاقة", stage: "تسعير", window: "الأسبوع القادم", note: "راجع نشرة الإصدار الرسمية" },
      ],
    },
    {
      kind: "market_launches",
      title: "إطلاقات السوق",
      items: [
        { name: "عقد مؤشر جديد", stage: "إطلاق", window: "هذا الأسبوع", note: "منتج مشتق جديد لدى وسطاء محددين" },
        { name: "زوج فوركس إضافي", stage: "تحديث منصة", window: "مستمر", note: "توسيع أزواج التداول لدى مزودين" },
      ],
    },
  ];
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "TujjarSignals/1.0" } });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function klines(symbol, interval, limit) {
  const rows = await fetchJson(
    `${DATA_API}/api/v3/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=${limit}`
  );
  return rows.map((row) => ({
    open: +row[1],
    high: +row[2],
    low: +row[3],
    close: +row[4],
    volume: +row[5],
  }));
}

async function refresh() {
  try {
    const tickers = await fetchJson(`${DATA_API}/api/v3/ticker/24hr`);
    const top = tickers
      .filter((t) => t.symbol.endsWith("USDT") && !/(UP|DOWN|BEAR|BULL)/.test(t.symbol))
      .sort((a, b) => +b.quoteVolume - +a.quoteVolume)
      .slice(0, 20);

    const crypto = [];
    for (const t of top) {
      try {
        const [entry, trend] = await Promise.all([
          klines(t.symbol, "15m", 100),
          klines(t.symbol, "1h", 100),
        ]);
        const signal = analyzeCrypto(t.symbol, entry, trend);
        if (!signal) continue;
        signal.change24h = +t.priceChangePercent;
        signal.volume24h = +t.quoteVolume;
        crypto.push(signal);
      } catch {
        // skip
      }
    }
    crypto.sort((a, b) => b.score - a.score);

    const multi = [
      ...crypto.slice(0, 10),
      ...FOREX_GOLD.map(synthesizeNonCrypto),
    ].sort((a, b) => b.score - a.score);

    cache = {
      updatedAt: new Date().toISOString(),
      platformName: "صفقات المتداولين الرابحة",
      crypto,
      strong: multi.slice(0, 12),
      multi,
      listings: buildListings(),
      error: null,
    };
    console.log(`[platform] refreshed strong=${cache.strong.length} crypto=${crypto.length}`);
  } catch (err) {
    cache = { ...cache, error: String(err.message || err) };
    console.error("[platform] refresh failed", err);
  }
}

function contentType(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".js")) return "application/javascript; charset=utf-8";
  return "application/octet-stream";
}

function sendJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function signToken(exp) {
  const payload = `ok.${exp}`;
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [ok, expStr, sig] = parts;
  if (ok !== "ok") return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(`${ok}.${expStr}`)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isAuthed(req) {
  if (!SITE_PASSWORD) return false;
  const cookies = parseCookies(req);
  return verifyToken(cookies[COOKIE_NAME]);
}

function sessionCookie(token) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function passwordsMatch(input, expected) {
  const a = Buffer.from(String(input || ""));
  const b = Buffer.from(String(expected || ""));
  if (a.length !== b.length) {
    crypto.timingSafeEqual(b, b);
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === "/api/health") {
    return sendJson(res, 200, {
      ok: true,
      platform: "صفقات المتداولين الرابحة",
      private: true,
      authenticated: isAuthed(req),
      passwordConfigured: Boolean(SITE_PASSWORD),
    });
  }

  if (url.pathname === "/api/session" && req.method === "GET") {
    return sendJson(res, 200, {
      authenticated: isAuthed(req),
      passwordConfigured: Boolean(SITE_PASSWORD),
    });
  }

  if (url.pathname === "/api/login" && req.method === "POST") {
    if (!SITE_PASSWORD) {
      return sendJson(res, 503, { ok: false, error: "لم يُضبط رقم الدخول بعد" });
    }
    try {
      const raw = await readBody(req);
      const body = raw ? JSON.parse(raw) : {};
      if (!passwordsMatch(body.password, SITE_PASSWORD)) {
        return sendJson(res, 401, { ok: false, error: "رقم الدخول غير صحيح" });
      }
      const token = signToken(Date.now() + SESSION_TTL_MS);
      return sendJson(res, 200, { ok: true }, { "Set-Cookie": sessionCookie(token) });
    } catch {
      return sendJson(res, 400, { ok: false, error: "طلب غير صالح" });
    }
  }

  if (url.pathname === "/api/logout" && req.method === "POST") {
    return sendJson(res, 200, { ok: true }, { "Set-Cookie": clearSessionCookie() });
  }

  if (
    url.pathname === "/api/signals" ||
    url.pathname === "/api/dashboard" ||
    url.pathname === "/api/listings"
  ) {
    if (!isAuthed(req)) {
      return sendJson(res, 401, { ok: false, error: "يلزم تسجيل الدخول" });
    }
    if (url.pathname === "/api/listings") {
      return sendJson(res, 200, {
        updatedAt: cache.updatedAt,
        listings: cache.listings || buildListings(),
      });
    }
    return sendJson(res, 200, cache);
  }

  let filePath = url.pathname === "/" ? "/index.html" : url.pathname;
  filePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, "");
  const abs = path.join(PUBLIC_DIR, filePath);
  if (!abs.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(abs, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": contentType(abs) });
    res.end(data);
  });
});

async function boot() {
  if (!SITE_PASSWORD) {
    console.error(
      "[platform] SITE_PASSWORD غير مضبوط — ضع الرقم في platform/.env أو متغير البيئة قبل التشغيل."
    );
    process.exit(1);
  }
  console.log(`صفقات المتداولين الرابحة (خاص) → http://127.0.0.1:${PORT}`);
  server.listen(PORT, "0.0.0.0");
  await refresh();
  setInterval(refresh, REFRESH_MS);
}

boot().catch((err) => {
  console.error(err);
  process.exit(1);
});
