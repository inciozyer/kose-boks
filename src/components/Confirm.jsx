import { useEffect, useState } from 'react'

// Uygulama içi onay penceresi: askConfirm('Silinsin mi?').then(ok => ...)
let listener = null

export function askConfirm(message, okLabel = 'Evet') {
  return new Promise((resolve) => {
    if (listener) listener({ message, okLabel, resolve })
    else resolve(false)
  })
}

export default function ConfirmHost() {
  const [req, setReq] = useState(null)
  useEffect(() => {
    listener = setReq
    return () => { listener = null }
  }, [])
  if (!req) return null
  const close = (ok) => { req.resolve(ok); setReq(null) }
  return (
    <div className="modal-back confirm-back" onMouseDown={(e) => { if (e.target === e.currentTarget) close(false) }}>
      <div className="confirm" role="alertdialog" aria-modal="true">
        <p>{req.message}</p>
        <div className="row gap">
          <button className="btn ghost grow" onClick={() => close(false)}>Vazgeç</button>
          <button className="btn primary grow" autoFocus onClick={() => close(true)}>{req.okLabel}</button>
        </div>
      </div>
    </div>
  )
}
