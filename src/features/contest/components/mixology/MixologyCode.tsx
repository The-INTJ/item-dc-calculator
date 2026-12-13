'use client';

import { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { MaterialSymbol } from '../ui/MaterialSymbol';
import { MixologyArt } from './MixologyArt';

export function MixologyCode({ id, name }: { id: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState('');
  function show() {
    setUrl(new URL('/contest/' + encodeURIComponent(id), window.location.origin).href);
    dialog.current?.showModal();
  }
  return <>
    <button type="button" className="bakery-sound" aria-haspopup="dialog" onClick={show}>
      <MaterialSymbol name="qr_code_2" /> Show QR
    </button>
    <dialog ref={dialog} className="mix-code" aria-label="Join the tasting">
      <div>
        <div><MixologyArt /><h2>{name}</h2><p>Scan to join the tasting</p></div>
        {url && <QRCodeSVG value={url} size={600} level="M" marginSize={4}
          fgColor="#0a2530" title="Scan to join this contest" />}
      </div>
      <button type="button" aria-label="Close QR code" onClick={() => dialog.current?.close()}>
        <MaterialSymbol name="close" />
      </button>
    </dialog>
  </>;
}
