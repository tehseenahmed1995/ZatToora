# Lessons - Tasks 2 (money/VAT) + 3 (TLV QR)

## Integer halalas
- JavaScript floats are IEEE-754: `0.1 + 0.2 !== 0.3`. Invoices must never
  carry floats. Every amount is persisted as an integer count of halalas
  (1 SAR = 100); SAR decimals exist only at the input/display edges
  (`api/src/utils/money.ts`).
- Rounding rule: HALF UP to the nearest halala, implemented as
  `Math.floor(value + 0.5)` and documented in `services/vat.ts`. The worked
  example (10 × 120.00 SAR) yields 120000/18000/138000 halalas and is a
  committed test.
- Invoice totals are the sum of already-rounded line values, so printed
  lines always add up to the printed totals.

## ZATCA TLV QR (Phase 1 style)
- Five fields are encoded Tag-Length-Value: byte tag, byte length, UTF-8
  bytes; concatenated then Base64. Tags: 1 seller name, 2 seller VAT number,
  3 ISO-8601 timestamp, 4 total incl. VAT, 5 VAT amount.
- The classic bug: length counts BYTES not characters. Arabic
  "شركة النور للاستشارات" is 21 characters but 40 UTF-8 bytes, so use
  `Buffer.byteLength(value, 'utf8')`, never `value.length`. A regression
  test pins this.
- The golden test reproduces the blueprint payload byte-for-byte, and a
  decode-back test restores all five fields - proving round-trip correctness.
- Interview boundary: this covers Phase-1 generation ideas only. Phase 2
  (Fatoora integration) adds XML UBL, a cryptographic stamp, clearance, and
  reporting - explicitly out of scope, and saying so precisely is a strength.
