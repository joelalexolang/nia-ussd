// Offline smoke test with fixture deps: root menu, Kiswahili mirror, emergency.
const { handleUssd } = require('../nia_ussd');
const deps = {
  db: { collection: () => ({ add: async () => ({}), doc: () => ({ get: async () => ({ exists: false }), set: async () => ({}) }), where: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }) }) },
  serverTimestamp: () => new Date(),
  loadDoctors: async () => [{ name: 'Dr Test', fee: 500, id: 'd1' }],
  docFee: () => 500,
  sendSms: async () => true,
};
(async () => {
  let pass = 0, fail = 0;
  const t = async (name, text, want) => {
    const out = await handleUssd({ phoneNumber: '+254700000000', serviceCode: '*384#', networkCode: '63902', text, deps });
    if (String(out).includes(want)) { pass++; console.log('ok -', name); }
    else { fail++; console.error('FAIL -', name, '\n got:', out); }
  };
  await t('root menu', '', 'Karibu M-Kliniki');
  await t('doctors list', '1', 'Dr Test');
  await t('emergency', '5', '999');
  await t('kiswahili', '6', 'Oda zangu');
  console.log(pass + ' passed, ' + fail + ' failed.');
  process.exit(fail ? 1 : 0);
})();
