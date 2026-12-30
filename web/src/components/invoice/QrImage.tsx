'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import QRCode from 'qrcode';

/** Renders the stored Base64 TLV payload as a scannable QR image. */
export default function QrImage({ payload, size = 200 }: { payload: string; size?: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, { margin: 1, width: size })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => setSrc(null));
    return () => {
      active = false;
    };
  }, [payload, size]);

  if (!src) {
    return <div className="print-qr h-[200px] w-[200px] animate-pulse bg-slate-100" aria-hidden />;
  }
  return (
    <Image src={src} alt="QR" width={size} height={size} unoptimized className="print-qr" />
  );
}
