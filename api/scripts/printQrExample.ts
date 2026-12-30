import { buildInvoiceQrPayload, decodeTlvPayload } from '../src/services/zatcaQr';
import { sarToHalalas } from '../src/utils/money';

/** Task 3 demo: print the TLV payload for the blueprint worked example and
 * decode it back to the five fields. Run: npm run qr:example */
const payload = buildInvoiceQrPayload({
  sellerName: 'شركة النور للاستشارات',
  sellerVatNumber: '300000000000003',
  issueDate: '2026-12-19T10:30:00Z',
  invoiceTotal: sarToHalalas('1380.00'),
  invoiceVat: sarToHalalas('180.00'),
});

console.log('Base64 TLV payload:');
console.log(payload);
console.log('\nDecoded fields:');
for (const field of decodeTlvPayload(payload)) {
  console.log(`  tag ${field.tag}: ${field.value}`);
}
