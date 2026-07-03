# nia-ussd

**Open-source USSD backbone for climate-resilient health access.** This module powers the USSD channel of **Nia** (M-Kliniki, Kenya): the same health assistant that runs on WhatsApp, reachable from **any phone, with no internet, no app and no smartphone**, because health access should survive floods, blackouts and empty data bundles.

## Why USSD in 2026

When climate shocks hit, data networks and power go first. USSD (the `*123#` menus) rides the GSM signalling layer: it works on feature phones, during power cuts, with zero data cost to the user. For millions of caregivers in climate-stressed regions it is not retro, it is the most resilient digital channel that exists.

## What it does

A single `handleUssd()` function implements a bilingual (English/Kiswahili) session menu:

1. **Find a doctor** — lists real available doctors, hands off by SMS
2. **My orders** — order status lookup by phone number
3. **Health tips** — safe, non-diagnostic guidance including climate-health (heat, drought, malaria, mental health)
4. **Chronic care** — pause/resume care reminders, synced with the WhatsApp channel via a shared identity
5. **Emergency** — national emergency lines and Childline

Every session is logged **anonymized only** (SHA-256 hashed MSISDN, never the raw number) which yields a real-time demand signal by season and region: exactly the data health systems and funders need, with nobody's identity in it.

## Design

- **Aggregator-standard interface** (Africa's Talking format: `sessionId`, `serviceCode`, `phoneNumber`, `text`; respond `CON …` / `END …`), compatible with most East African USSD gateways.
- **Dependency injection**: the module takes `{ db, loadDoctors, sendSms, … }`, so it binds to any datastore or SMS provider, or to fixtures in tests.
- **Screens under 160 characters**, tested against small-screen feature phones.
- **One backend, two doors**: chronic-care state is shared with the richer WhatsApp channel, so a caregiver can enroll on a smartphone and manage from a feature phone, or vice versa.

## Quickstart

```js
const { handleUssd } = require('./nia_ussd');
// Wire your aggregator's callback to:
app.post('/ussd', express.urlencoded({ extended: false }), async (req, res) => {
  const reply = await handleUssd({
    phoneNumber: req.body.phoneNumber,
    serviceCode: req.body.serviceCode,
    networkCode: req.body.networkCode,
    text: req.body.text,
    deps, // { db, loadDoctors, docFee, sendSms }
  });
  res.set('Content-Type', 'text/plain').send(reply);
});
```

## Licence

MIT. Built by Urban Tech for Hope Ltd (Kenya) as part of the M-Kliniki / Nia platform. Sibling project: [nia-child-health](../nia-child-health) — the offline children's-health decision engine.
