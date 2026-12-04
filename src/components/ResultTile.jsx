// A single calculated result in a coloured tile, centred in its block and styled like the speeds.
// `secondary` is an equivalent value shown in brackets, not bold (e.g. feet or percent).
function ResultTile({ label, value, secondary }) {
  return (
    <dl className="result-tile" aria-live="polite">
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
