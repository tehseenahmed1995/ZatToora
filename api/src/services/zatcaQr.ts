/**
 * ZATCA Phase-1-style QR payload (blueprint section 10.2).
 *
 * Five fields are encoded as Tag-Length-Value: one byte for the tag, one
 * byte for the value's length IN UTF-8 BYTES, then the UTF-8 value bytes.
 * The five encoded fields are concatenated and Base64-encoded; that Base64
 * text is what the QR image contains.
 *
 * Common bug: the length byte counts BYTES, not characters. An Arabic
 * seller name can be 21 characters but 40 UTF-8 bytes. Always use
 * Buffer.byteLength(value, 'utf8'), never value.length.
 *
 * Phase 2 (cryptographic stamp, XML, clearance) is intentionally out of
 * scope: this project follows Phase-1 generation ideas only.
 */
import { halalasToSarString } from '../utils/money';

export interface QrField {
  tag: number;
  value: string;
}

export const QR_TAGS = {
  SELLER_NAME: 1,
  SELLER_VAT_NUMBER: 2,
  TIMESTAMP: 3,
  INVOICE_TOTAL: 4,
  VAT_AMOUNT: 5,
} as const;

export interface InvoiceQrInput {
  sellerName: string;
  sellerVatNumber: string;
  /** ISO 8601 date-time of issue. */
  issueDate: string;
  /** integer halalas */
  invoiceTotal: number;
  /** integer halalas */
  invoiceVat: number;
}

function encodeField(field: QrField): Buffer {
  const valueBytes = Buffer.from(field.value, 'utf8');
  const length = Buffer.byteLength(field.value, 'utf8');
  if (length > 255) {
    throw new Error(`QR field ${field.tag} exceeds 255 UTF-8 bytes`);
  }
  return Buffer.concat([Buffer.from([field.tag, length]), valueBytes]);
}

export function buildTlvPayload(fields: QrField[]): string {
  return Buffer.concat(fields.map(encodeField)).toString('base64');
}

export function decodeTlvPayload(base64: string): QrField[] {
  const buffer = Buffer.from(base64, 'base64');
  const fields: QrField[] = [];
  let offset = 0;
  while (offset < buffer.length) {
    const tag = buffer[offset];
    const length = buffer[offset + 1];
    const start = offset + 2;
    const end = start + length;
    if (tag === undefined || length === undefined || end > buffer.length) {
      throw new Error('Malformed TLV payload');
    }
    fields.push({ tag, value: buffer.subarray(start, end).toString('utf8') });
    offset = end;
  }
  return fields;
}

export function buildInvoiceQrPayload(input: InvoiceQrInput): string {
  return buildTlvPayload([
    { tag: QR_TAGS.SELLER_NAME, value: input.sellerName },
    { tag: QR_TAGS.SELLER_VAT_NUMBER, value: input.sellerVatNumber },
    { tag: QR_TAGS.TIMESTAMP, value: input.issueDate },
    { tag: QR_TAGS.INVOICE_TOTAL, value: halalasToSarString(input.invoiceTotal) },
    { tag: QR_TAGS.VAT_AMOUNT, value: halalasToSarString(input.invoiceVat) },
  ]);
}
