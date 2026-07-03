# Child Safeguarding Statement

nia-child-health exists to protect children. Its design enforces that goal:

1. **Rules, not guesses.** Every clinical output comes from auditable, versioned rules based on WHO IMCI, WHO/Kenya IMAM and the Kenya EPI schedule. No machine learning model makes or shapes a clinical decision.
2. **Fail toward care.** When inputs are incomplete or ambiguous the engine escalates (RED/YELLOW) rather than reassures. A caregiver is always told when to seek a health worker, and danger signs always override everything else.
3. **No data collection.** The engine is a pure function: inputs in, assessment out. It stores nothing, transmits nothing and has zero dependencies. Any data handling belongs to the host application and its jurisdiction's law (in our deployment, Kenya's Data Protection Act 2019).
4. **Offline by design.** Children in climate-stressed, low-connectivity regions are the primary users. The engine runs fully offline on minimal hardware.
5. **Not a doctor.** Outputs are decision support for caregivers and community health workers. Wording must always direct emergencies to local emergency services and encourage professional care. Downstream integrations must preserve this framing.

Deployers integrating this engine into chat or voice products should additionally implement: child-user detection with a child-safe conversation mode, local child helpline signposting (Childline Kenya 116 in our deployment), and crisis language escalation that cannot be suppressed by other features.
