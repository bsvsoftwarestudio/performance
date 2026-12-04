// A single calculated result in a coloured tile, centred in its block and styled like the speeds.
// `secondary` is an equivalent value shown in brackets, not bold (e.g. feet or percent).
// `className` adds a modifier, e.g. a different colour.
function ResultTile({ label, value, secondary, className }) {
  return (
    <dl className={className ? `result-tile ${className}` : 'result-tile'} aria-live="polite">
      <div>
        <dt>{label}</dt>
        <dd>
          {value}
          {secondary && <span className="result-tile-secondary"> ({secondary})</span>}
        </dd>
      </div>
    </dl>
  )
}

export default ResultTile
