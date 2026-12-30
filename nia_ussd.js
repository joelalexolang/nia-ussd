// nia_ussd.js — Nia's USSD backbone (Africa's Talking USSD callback format).
//
// WHY THIS EXISTS (hybrid architecture): WhatsApp is Nia's smart layer (rich
// media, AI chat); USSD is the resilient backbone that works on any phone,
// with no data bundle, through floods, droughts and network degradation.
// Both speak to the SAME backend and the SAME user identity ('wa:<msisdn>'
// in nia_user_memory), so a chronic patient who enrolls on WhatsApp can pause
// or resume their reminders from a KES-0 feature phone, and vice versa.
//
// PROTOCOL (Africa's Talking): the gateway POSTs application/x-www-form-urlencoded
// fields { sessionId, serviceCode, phoneNumber, networkCode, text } where `text`
// is the caller's input chain joined by '*' (e.g. "1*2"). The response is plain
// text: "CON ..." keeps the session open, "END ..." closes it. Screens must stay
// short (roughly 160 characters) or handsets truncate.
//
// SAFETY: everything here is deterministic menus, no LLM. Health tips are
// generic wellness guidance, never diagnosis. Emergencies always route to 999/112.
'use strict';

const crypto = require('crypto');

const APP_URL = 'https://mkliniki.co.ke/app';
const WA_LINK = 'wa.me/254791881591';

// ---------- copy (EN + SW) ----------
const T = {
  en: {
    root: 'CON Karibu M-Kliniki. I am Nia.\n1. Find a doctor\n2. My orders\n3. Health tips\n4. Chronic care\n5. Emergency\n6. Kiswahili',
    docHead: 'CON Verified doctors (reply number):\n',
    docNone: 'END No doctor is available right now. We will SMS you when one is. You can also dial again later.',
    docSent: (n) => `END We have sent ${n}'s booking details to your phone by SMS. Karibu M-Kliniki.`,
    orderNone: 'END We found no recent order for this number. To order medicine or groceries, use WhatsApp Nia or the M-Kliniki app.',
    order: (s) => `END Your latest order: ${s}`,
    tips: 'CON Health tips:\n1. Clean water\n2. Malaria\n3. Nutrition\n4. Mental health\n5. Heat & drought',
    tip: {
      1: 'END Water: if unsure, boil drinking water for 1 minute or use purification tablets. Store in clean covered containers. Wash hands with soap.',
      2: 'END Malaria: sleep under a treated net every night. Fever, chills or headache? Get a malaria test the same day at your nearest facility.',
      3: 'END Nutrition: half your plate vegetables, quarter protein, quarter starch. For children under 5, attend growth clinics every month.',
      4: 'END Mental health: feeling low for 2 weeks or more is a health issue, not a weakness. Talk to someone you trust. Emergencies: call 1199 (Kenya Red Cross, free).',
      5: 'END Heat and drought: drink water often even without thirst, rest in shade at midday, check on the elderly and children. Danger signs: confusion, no sweat. Seek care.',
    },
    chronic: 'CON Chronic care reminders:\n1. Reminders ON\n2. Reminders OFF\n3. What is this?',
    chronicOn: 'END Reminders are ON. Nia will remind you before your medicine runs out. Manage anytime on WhatsApp or by dialing here.',
    chronicOff: 'END Reminders are OFF. Dial again anytime to turn them back on. Your health record is unchanged.',
    chronicNotEnrolled: 'END You are not enrolled yet. Send Nia your condition on WhatsApp (' + WA_LINK + ') or visit ' + APP_URL + ' and she will look after your refills.',
    chronicWhat: 'END Nia remembers your long-term condition and reminds you before your medicine runs out, so you never miss a dose. Enroll on WhatsApp: ' + WA_LINK,
    emerg: 'END EMERGENCY: call 999 or 112 now. Children in danger: call 116 (free). Ambulance with live tracking: ' + APP_URL,
    bad: 'END Sorry, that choice was not understood. Please dial again.',
  },
  sw: {
    root: 'CON Karibu M-Kliniki. Mimi ni Nia.\n1. Tafuta daktari\n2. Oda zangu\n3. Ushauri wa afya\n4. Magonjwa sugu\n5. Dharura\n0. English',
    docHead: 'CON Madaktari waliothibitishwa (jibu namba):\n',
    docNone: 'END Hakuna daktari kwa sasa. Tutakutumia SMS akipatikana. Jaribu tena baadaye.',
    docSent: (n) => `END Tumekutumia maelezo ya ${n} kwa SMS. Karibu M-Kliniki.`,
    orderNone: 'END Hakuna oda ya hivi karibuni kwa nambari hii. Kuagiza dawa au chakula, tumia WhatsApp Nia au app ya M-Kliniki.',
    order: (s) => `END Oda yako ya mwisho: ${s}`,
    tips: 'CON Ushauri wa afya:\n1. Maji safi\n2. Malaria\n3. Lishe\n4. Afya ya akili\n5. Joto na ukame',
    tip: {
      1: 'END Maji: chemsha maji ya kunywa dakika 1 au tumia vidonge vya kusafisha. Hifadhi kwenye chombo safi kilichofunikwa. Nawa mikono kwa sabuni.',
      2: 'END Malaria: lala ndani ya neti yenye dawa kila usiku. Homa, baridi au kuumwa kichwa? Pima malaria siku hiyo hiyo kituo cha afya.',
      3: 'END Lishe: nusu ya sahani mboga, robo protini, robo wanga. Watoto chini ya miaka 5 wahudhurie kliniki ya ukuaji kila mwezi.',
      4: 'END Afya ya akili: huzuni ya wiki 2 au zaidi ni suala la afya, si udhaifu. Zungumza na unayemwamini. Dharura: piga 1199 (Kenya Red Cross, free).',
      5: 'END Joto na ukame: kunywa maji mara kwa mara, pumzika kivulini mchana, angalia wazee na watoto. Dalili za hatari: kuchanganyikiwa, kutotoka jasho. Tafuta matibabu.',
    },
    chronic: 'CON Vikumbusho vya magonjwa sugu:\n1. Washa vikumbusho\n2. Zima vikumbusho\n3. Hii ni nini?',
    chronicOn: 'END Vikumbusho VIMEWASHWA. Nia atakukumbusha kabla dawa yako haijaisha. Simamia kwenye WhatsApp au kwa kupiga hapa.',
    chronicOff: 'END Vikumbusho VIMEZIMWA. Piga tena wakati wowote kuviwasha. Rekodi yako ya afya haijabadilika.',
    chronicNotEnrolled: 'END Bado hujajiandikisha. Tuma ugonjwa wako kwa Nia kwenye WhatsApp (' + WA_LINK + ') au tembelea ' + APP_URL + ' na atakusimamia.',
    chronicWhat: 'END Nia hukumbuka ugonjwa wako sugu na kukukumbusha kabla dawa haijaisha, usikose dozi. Jiandikishe kwenye WhatsApp: ' + WA_LINK,
    emerg: 'END DHARURA: piga 999 au 112 sasa. Watoto hatarini: piga 116 (bure). Ambulensi na ramani: ' + APP_URL,
    bad: 'END Samahani, chaguo halikueleweka. Tafadhali piga tena.',
  },
};

// Kenyan msisdn normalisation: +2547.. / 2547.. / 07.. -> 2547XXXXXXXX
function msisdn254(raw) {
  let m = String(raw || '').replace(/[^0-9]/g, '');
  if (m.startsWith('0')) m = '254' + m.slice(1);
  return m;
}

// Anonymised usage signal for the funder data loop: hashed number, never raw.
function hashMsisdn(raw) {
  return crypto.createHash('sha256').update('mk-ussd:' + msisdn254(raw)).digest('hex').slice(0, 16);
}

// ---------- main handler ----------
// deps = { db, loadDoctors(), docFee(p), sendSms(phone, msg) } — injected so
// this module stays pure and unit-testable, and reuses the SAME data paths as
// WhatsApp Nia (one backend, two access layers).
async function handleUssd({ phoneNumber, serviceCode, networkCode, text, deps }) {
  const raw = String(text || '').trim();
  let parts = raw === '' ? [] : raw.split('*');

  // Language: default EN; leading '6' switches to SW ('0' inside SW returns EN).
  let lang = 'en';
  if (parts[0] === '6') { lang = 'sw'; parts = parts.slice(1); }
  if (lang === 'sw' && parts[0] === '0') { lang = 'en'; parts = parts.slice(1); }
  const t = T[lang];

  // Fire-and-forget anonymised session log (aggregate demand signal).
  try {
    deps.db.collection('ussd_sessions').add({
      at: deps.serverTimestamp(), path: raw || '(root)', lang,
      msisdn_hash: hashMsisdn(phoneNumber),
      service_code: String(serviceCode || ''), network: String(networkCode || ''),
    }).catch(() => {});
  } catch (_) {}

  if (parts.length === 0) return t.root;

  switch (parts[0]) {
    // ---- 1. Find a doctor ----
    case '1': {
      let docs = [];
      try { docs = (await deps.loadDoctors()).slice(0, 4); } catch (_) {}
      if (!docs.length) return t.docNone;
      if (parts.length === 1) {
        const lines = docs.map((p, i) => {
          const nm = String(p.name || 'Doctor').slice(0, 22);
          const spec = String(p.specialty_name || p.department_name || p.specialty || p.speciality || 'GP').slice(0, 14);
          return `${i + 1}. ${nm} (${spec}) KES ${deps.docFee(p)}`;
        });
        return t.docHead + lines.join('\n');
      }
      const pick = docs[parseInt(parts[1], 10) - 1];
      if (!pick) return t.bad;
      const nm = pick.name || 'Doctor';
      // SMS carries the booking path; USSD screens are too small to transact safely.
      try {
        await deps.sendSms(msisdn254(phoneNumber),
          (lang === 'sw'
            ? `M-Kliniki: ${nm} (KES ${deps.docFee(pick)}). Weka miadi: ${APP_URL} au WhatsApp Nia: https://${WA_LINK} . Malipo hushikiliwa salama hadi uthibitishe.`
            : `M-Kliniki: ${nm} (KES ${deps.docFee(pick)}). Book: ${APP_URL} or WhatsApp Nia: https://${WA_LINK} . Payment is held safely until you confirm.`));
      } catch (_) {}
      return t.docSent(nm);
    }

    // ---- 2. My orders ----
    case '2': {
      const m = msisdn254(phoneNumber);
      const local = '0' + m.slice(3);
      let latest = null;
      for (const coll of ['pharmacy_orders', 'grocery_orders', 'laboratory_orders']) {
        try {
          for (const field of ['phone', 'patient_id']) {
            const val = field === 'phone' ? local : 'wa:' + m;
            const snap = await deps.db.collection(coll).where(field, '==', val).limit(5).get();
            snap.docs.forEach((d) => {
              const o = d.data() || {};
              const ms = o.createdAt && o.createdAt.toMillis ? o.createdAt.toMillis() : 0;
              if (!latest || ms > latest.ms) latest = { ms, coll, o };
            });
          }
        } catch (_) {}
      }
      if (!latest) return t.orderNone;
      const o = latest.o;
      const what = (o.items && o.items[0] && o.items[0].name) ? String(o.items[0].name).slice(0, 24) : latest.coll.replace('_orders', '');
      const status = String(o.fulfillment_status || o.lab_status || o.status || 'processing').replace(/_/g, ' ');
      const paid = (o.payment_status === 'paid' || o.status === 'paid') ? (T[lang] === T.sw ? ', imelipwa' : ', paid') : '';
      return t.order(`${what}: ${status}${paid}.`);
    }

    // ---- 3. Health tips ----
    case '3': {
      if (parts.length === 1) return t.tips;
      const tip = t.tip[parseInt(parts[1], 10)];
      return tip || t.bad;
    }

    // ---- 4. Chronic care (same identity + flags as WhatsApp Nia) ----
    case '4': {
      if (parts.length === 1) return t.chronic;
      const ref = deps.db.collection('nia_user_memory').doc('wa:' + msisdn254(phoneNumber));
      if (parts[1] === '3') return t.chronicWhat;
      let enrolled = false;
      try {
        const s = await ref.get();
        const d = s.exists ? (s.data() || {}) : {};
        enrolled = !!(d.chronic && d.chronic.condition);
      } catch (_) {}
      if (!enrolled) return t.chronicNotEnrolled;
      if (parts[1] === '1') {
        try { await ref.set({ chronic: { paused: false } }, { merge: true }); } catch (_) {}
        return t.chronicOn;
      }
      if (parts[1] === '2') {
        try { await ref.set({ chronic: { paused: true } }, { merge: true }); } catch (_) {}
        return t.chronicOff;
      }
      return t.bad;
    }

    // ---- 5. Emergency ----
    case '5': return t.emerg;

    default: return t.bad;
  }
}

module.exports = { handleUssd, msisdn254, hashMsisdn, T };
