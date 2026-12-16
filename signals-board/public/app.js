(() => {
  const strongList = document.getElementById("strong-list");
  const marketBody = document.getElementById("market-body");
  const meta = document.getElementById("meta");
  const CLIENT_REFRESH_MS = 5 * 60 * 1000;

  function fmt(n, digits = 4) {
    if (n == null || Number.isNaN(n)) return "—";
    const abs = Math.abs(n);
    if (abs >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
    if (abs >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: digits });
    return n.toLocaleString("en-US", { maximumFractionDigits: 6 });
  }

  function pct(n) {
    if (n == null || Number.isNaN(n)) return "—";
    const sign = n > 0 ? "+" : "";
    return `${sign}${n.toFixed(2)}%`;
  }

  function sideLabel(side) {
    if (side === "LONG") return "شراء / LONG";
    if (side === "SHORT") return "بيع / SHORT";
    return "انتظار";
  }

  function sideClass(side) {
    if (side === "LONG") return "long";
    if (side === "SHORT") return "short";
    return "flat";
  }

  function dubaiTime(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString("ar-AE", {
        timeZone: "Asia/Dubai",
        hour12: false,
      });
    } catch {
      return iso;
    }
  }

  function render(data) {
    const strong = data.strong || [];
    const symbols = data.symbols || [];

    meta.innerHTML = `
      <span>آخر تحديث: <strong>${dubaiTime(data.updatedAt)}</strong> (توقيت دبي)</span>
      <span>التحديث التالي كل <strong>5</strong> دقائق</span>
      <span>رموز محلّلة: <strong>${symbols.length}</strong></span>
      ${data.error ? `<span>خطأ: <strong>${data.error}</strong></span>` : ""}
    `;

    if (!strong.length) {
      strongList.innerHTML =
        '<p class="empty">لا توجد صفقات قوية الآن فوق عتبة الثقة. راقب الجدول الكامل أو انتظر التحديث التالي.</p>';
    } else {
      strongList.innerHTML = strong
        .map(
          (t, i) => `
        <article class="trade">
          <div>
            <div class="trade-symbol">#${i + 1} ${t.symbol}</div>
            <div class="badge ${sideClass(t.side)}">${sideLabel(t.side)}</div>
          </div>
          <div>
            <div class="score">${Math.round(t.score * 100)}</div>
            <div style="color:var(--muted);font-size:0.85rem">قوة الإشارة</div>
          </div>
          <div class="levels">
            <div>دخول ≈ <b>${fmt(t.price)}</b></div>
            <div>وقف ≈ <b>${fmt(t.stop)}</b></div>
            <div>هدف ≈ <b>${fmt(t.takeProfit)}</b></div>
            <div>تغيّر 24س: <b class="${t.change24h >= 0 ? "up" : "down"}">${pct(t.change24h)}</b></div>
          </div>
          <p class="reasons">${(t.reasons || []).join(" · ")}</p>
        </article>`
        )
        .join("");
    }

    marketBody.innerHTML = symbols
      .map((t) => {
        const changeClass = t.change24h >= 0 ? "up" : "down";
        return `
        <tr>
          <td class="mono">${t.symbol}</td>
          <td class="mono">${fmt(t.price)}</td>
          <td class="${changeClass}">${pct(t.change24h)}</td>
          <td class="side-${sideClass(t.side)}">${sideLabel(t.side)}</td>
          <td class="mono">${Math.round((t.score || 0) * 100)}</td>
          <td class="mono">${fmt(t.stop)}</td>
          <td class="mono">${fmt(t.takeProfit)}</td>
        </tr>`;
      })
      .join("");
  }

  async function load() {
    try {
      const res = await fetch("/api/signals", { cache: "no-store" });
      const data = await res.json();
      render(data);
    } catch (err) {
      meta.innerHTML = `<span>تعذّر جلب الإشارات: <strong>${String(err)}</strong></span>`;
    }
  }

  load();
  setInterval(load, CLIENT_REFRESH_MS);
})();
