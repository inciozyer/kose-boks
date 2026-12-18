export default function Stepper({ label, value, min, max, step, format, onChange }) {
  const set = (v) => onChange(Math.min(max, Math.max(min, v)))
  return (
    <div className="stepper">
      <span className="stepper-label">{label}</span>
      <div className="stepper-ctl">
        <button type="button" className="step-btn" onClick={() => set(value - step)} disabled={value <= min} aria-label={`${label} azalt`}>−</button>
        <span className="stepper-val">{format(value)}</span>
        <button type="button" className="step-btn" onClick={() => set(value + step)} disabled={value >= max} aria-label={`${label} artır`}>+</button>
      </div>
    </div>
  )
}
