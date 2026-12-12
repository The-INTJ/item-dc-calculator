'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { BakeryStamp } from './BakeryStamp';

export function JoinCode() {
  const dialog = useRef<HTMLDialogElement>(null);

  return <>
    <button type="button" className="bakery-sound" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      <MaterialSymbol name="qr_code_2" /> Show QR
    </button>
    <dialog ref={dialog} className="jury-invite" aria-label="Join the gingerbread jury" data-bakery>
      <div className="jury-invite__poster">
        <div className="jury-invite__copy">
          <div className="jury-invite__kicker"><BakeryStamp shape="birthday" /> Gingerbread Birthday</div>
          <h2>Join the jury!</h2>
          <div className="jury-invite__tagline">No baking required. Opinions encouraged.</div>
          <Image src="/contest/gingerbread/birthday-cookie-village.webp" width={1872} height={720} alt="" unoptimized />
        </div>
        <div className="jury-invite__frame">
          <div className="jury-invite__code">
            <Image src="/contest/gingerbread/jury.svg" width={705} height={705} unoptimized
              alt="Scan to open the gingerbread party on your phone" />
          </div>
          <div className="jury-invite__label">Scan to join</div>
          <BakeryStamp shape="cookie" /><BakeryStamp shape="cane" />
          <BakeryStamp shape="star" /><BakeryStamp shape="candy" />
        </div>
      </div>
      <button type="button" className="jury-invite__close" aria-label="Close QR code" onClick={() => dialog.current?.close()}>
        <MaterialSymbol name="close" />
      </button>
    </dialog>
  </>;
}
