"use strict";

/**
 * Forex status. Audit result (2026-12-17): the project has NO forex data provider configured —
 * no forex API client in source and no provider credential in the project environment.
 * Binance spot data is crypto only and is NOT reused for currency pairs.
 * This module therefore reports "not connected" and never returns prices or signals.
 */

function forexStatus() {
  return {
    ok: true,
    market: "forex",
    available: false,
    connected: false,
    provider: null,
    instruments: [],
    signals: [],
    prices: [],
    reason: {
      ar: "لا يوجد مزوّد بيانات فوركس مربوط بهذا المشروع. لا تُعرض أسعار أو توصيات فوركس، ولا تُستخدم أسعار الكريبتو بديلاً.",
      en: "No forex data provider is connected to this project. No forex prices or recommendations are shown, and crypto prices are never substituted.",
    },
    setupRequired: {
      ar: [
        "اختيار مزوّد بيانات فوركس مرخّص (بثّ لحظي أو شموع بطوابع زمنية) والموافقة على تكلفته — قرار المالك.",
        "إضافة مفتاح المزوّد كمتغير بيئة سري في إعدادات Netlify (لا يُكتب في الكود).",
        "ربط عميل بيانات في الخادم وتوثيق الأطر الزمنية وساعات السوق (السوق مغلق في عطلة نهاية الأسبوع).",
        "اختبار المنهجية على أزواج الفوركس قبل عرض أي إشارة؛ تبقى الصفحة على حالة «غير متصل» حتى ذلك.",
      ],
      en: [
        "Choose a licensed forex data provider (streaming or timestamped candles) and approve its cost — owner decision.",
        "Add the provider key as a secret environment variable in Netlify settings (never in code).",
        "Wire a server-side data client and document timeframes and market hours (market closed on weekends).",
        "Validate the methodology on FX pairs before showing any signal; the page stays 'not connected' until then.",
      ],
    },
    checkedAt: new Date().toISOString(),
  };
}

module.exports = { forexStatus };
