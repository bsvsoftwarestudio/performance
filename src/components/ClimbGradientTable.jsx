import C208B_ClimbGradient from '../utilities/climbGradient.js'

const twoDecimals = (n) => n.toFixed(2)

// Reference tables for the Vx20 climb gradient chart (Ops Manual 7.10), in the same style as
// the ground roll table: the 3500 kg reference gradients, then the mass guide lines.
function ClimbGradientTable() {
  const { pressureAltitudes, temperatures, reference, guideWeights, guideLines, referenceWeight } = C208B_ClimbGradient
  const refIndex = guideWeights.indexOf(referenceWeight)

  return (
    <div className="reference">
      <p className="reference-note">
        Reference only. Source: Operations Manual Part B C208/B – UGA, 7.10 “C208/B Vx20 Climb Gradient Graph
        derived from POH”. Values digitised from the graph (approximate, about ±0.1%). Read the gradient at{' '}
        {referenceWeight} kg from the first table, then follow the guide lines in the second table to the take-off
        weight. Example: 4000 ft, 20°C, 3970 kg = 8.5%.
      </p>

      <div className="reference-tables">
        <div className="reference-table-wrap">
          <table className="reference-table">
            <caption>Gradient [%] at {referenceWeight} kg</caption>
            <thead>
              <tr>
                <th rowSpan={2} scope="col" className="col-pa">
                  PA [ft]
                </th>
                <th colSpan={temperatures.length} scope="colgroup" className="col-temp">
                  Temp
                </th>
              </tr>
              <tr>
                {temperatures.map((t) => (
                  <th key={t} scope="col" className="col-temp">
                    {t}°C
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pressureAltitudes.map((pa, paIndex) => (
                <tr key={pa}>
                  <th scope="row" className="col-pa">
                    {pa}
                  </th>
                  {reference[paIndex].map((g, tIndex) => (
                    <td key={temperatures[tIndex]}>{twoDecimals(g)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="reference-table-wrap">
          <table className="reference-table">
            <caption>Mass guide lines: gradient [%]</caption>
            <thead>
              <tr>
                <th scope="col" className="col-weight">
                  Weight [kg]
                </th>
                {guideLines.map((_, i) => (
                  <th key={i} scope="col" className="col-temp">
                    {i + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {guideWeights.map((w, wIndex) => (
                <tr key={w} className={wIndex === refIndex ? 'reference-row' : undefined}>
                  <th scope="row" className="col-weight">
                    {w}
                  </th>
                  {guideLines.map((line, i) => (
                    <td key={i}>{twoDecimals(line[wIndex])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default ClimbGradientTable
