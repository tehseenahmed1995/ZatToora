import { describe, expect, it } from 'vitest';
import {
  QR_TAGS,
  buildInvoiceQrPayload,
  buildTlvPayload,
  decodeTlvPayload,
} from '../services/zatcaQr';
import { sarToHalalas } from '../utils/money';

const SELLER_NAME = 'شركة النور للاستشارات';
const SELLER_VAT = '300000000000003';
const TIMESTAMP = '2026-12-19T10:30:00Z';

/** Golden payload copied verbatim from blueprint section 10.2. */
const GOLDEN_BASE64 =
  'ASjYtNix2YPYqSDYp9mE2YbZiNixINmE2YTYp9iz2KrYtNin2LHYp9iqAg8zMDAwMDAwMDAwMDAwMDMDFDIwMjYtMTItMTlUMTA6MzA6MDBaBAcxMzgwLjAwBQYxODAuMDA=';

describe('ZATCA Phase-1 TLV QR', () => {
  it('encodes the blueprint worked example to the exact golden Base64 payload', () => {
    const payload = buildInvoiceQrPayload({
      sellerName: SELLER_NAME,
      sellerVatNumber: SELLER_VAT,
      issueDate: TIMESTAMP,
      invoiceTotal: sarToHalalas('1380.00'),
      invoiceVat: sarToHalalas('180.00'),
    });
    expect(payload).toBe(GOLDEN_BASE64);
  });

  it('decodes the payload back to exactly the five fields', () => {
    const fields = decodeTlvPayload(GOLDEN_BASE64);
    expect(fields.map((f) => f.tag)).toEqual([1, 2, 3, 4, 5]);
    expect(fields[0]).toEqual({ tag: QR_TAGS.SELLER_NAME, value: SELLER_NAME });
    expect(fields[1]).toEqual({ tag: QR_TAGS.SELLER_VAT_NUMBER, value: SELLER_VAT });
    expect(fields[2]).toEqual({ tag: QR_TAGS.TIMESTAMP, value: TIMESTAMP });
    expect(fields[3]).toEqual({ tag: QR_TAGS.INVOICE_TOTAL, value: '1380.00' });
    expect(fields[4]).toEqual({ tag: QR_TAGS.VAT_AMOUNT, value: '180.00' });
  });

  it('regression: the Arabic seller name length byte counts UTF-8 BYTES (40), not characters (21)', () => {
    expect(SELLER_NAME.length).toBe(21);
    expect(Buffer.byteLength(SELLER_NAME, 'utf8')).toBe(40);

    const payload = buildTlvPayload([{ tag: 1, value: SELLER_NAME }]);
    const raw = Buffer.from(payload, 'base64');
    expect(raw[0]).toBe(1);
    expect(raw[1]).toBe(40); // byte length, never value.length
    expect(raw.length).toBe(2 + 40);

    const decoded = decodeTlvPayload(payload);
    expect(decoded[0].value).toBe(SELLER_NAME);
  });

  it('round-trips every field through encode and decode', () => {
    const fields = [
      { tag: 1, value: 'ACME Consulting' },
      { tag: 2, value: '123456789012345' },
      { tag: 3, value: '2026-01-02T03:04:05Z' },
      { tag: 4, value: '99.99' },
      { tag: 5, value: '13.04' },
    ];
    expect(decodeTlvPayload(buildTlvPayload(fields))).toEqual(fields);
  });

  it('rejects values longer than 255 UTF-8 bytes', () => {
    expect(() => buildTlvPayload([{ tag: 1, value: 'x'.repeat(256) }])).toThrow(/255/);
  });
});
