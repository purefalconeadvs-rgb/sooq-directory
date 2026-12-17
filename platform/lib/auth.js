"use strict";

const crypto = require("crypto");

const COOKIE_NAME = "stmr_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function createAuth({ password, sessionSecret, secureCookies = false }) {
  const loginAttempts = new Map(); // ip -> { count, resetAt }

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
    const sig = crypto.createHmac("sha256", sessionSecret).update(payload).digest("base64url");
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
      .createHmac("sha256", sessionSecret)
      .update(`${ok}.${expStr}`)
      .digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  function isAuthed(req) {
    if (!password) return false;
    const cookies = parseCookies(req);
    return verifyToken(cookies[COOKIE_NAME]);
  }

  function sessionCookie(token) {
    const maxAge = Math.floor(SESSION_TTL_MS / 1000);
    const secure = secureCookies ? "; Secure" : "";
    return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
  }

  function clearSessionCookie() {
    const secure = secureCookies ? "; Secure" : "";
    return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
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

  function clientIp(req) {
    const xf = req.headers["x-forwarded-for"];
    if (typeof xf === "string" && xf.length) return xf.split(",")[0].trim();
    return req.socket.remoteAddress || "unknown";
  }

  function checkRateLimit(req) {
    const ip = clientIp(req);
    const now = Date.now();
    let row = loginAttempts.get(ip);
    if (!row || now > row.resetAt) {
      row = { count: 0, resetAt: now + 15 * 60 * 1000 };
      loginAttempts.set(ip, row);
    }
    if (row.count >= 8) {
      return { ok: false, retryAfterSec: Math.ceil((row.resetAt - now) / 1000) };
    }
    return { ok: true, row };
  }

  function recordFailedLogin(req) {
    const ip = clientIp(req);
    const now = Date.now();
    let row = loginAttempts.get(ip);
    if (!row || now > row.resetAt) {
      row = { count: 0, resetAt: now + 15 * 60 * 1000 };
    }
    row.count += 1;
    loginAttempts.set(ip, row);
  }

  function clearLoginFailures(req) {
    loginAttempts.delete(clientIp(req));
  }

  function issueSession() {
    return signToken(Date.now() + SESSION_TTL_MS);
  }

  return {
    COOKIE_NAME,
    isAuthed,
    sessionCookie,
    clearSessionCookie,
    passwordsMatch,
    checkRateLimit,
    recordFailedLogin,
    clearLoginFailures,
    issueSession,
    passwordConfigured: Boolean(password),
    password,
  };
}

module.exports = { createAuth };
