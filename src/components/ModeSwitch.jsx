// Left/right switch between two (or more) ways of entering a value
function ModeSwitch({ label, modes, value, onChange }) {
  return (
    <div className="mode-switch" role="group" aria-label={label}>
      {modes.map((mode) => (
        <button
          key={mode.id}
          type="button"
          className="mode-switch-option"
          aria-pressed={value === mode.id}
          onClick={() => onChange(mode.id)}
        >
          {mode.label}
        </button>
      ))}
    </div>
  )
}

export default ModeSwitch
