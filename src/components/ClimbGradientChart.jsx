import C208B_ClimbGradient from '../utilities/climbGradient.js'

// Reproduction of the Ops Manual 7.10 "C208/B Vx20 Climb Gradient Graph derived from POH",
// drawn as an SVG from the digitised chart data, with the same layout as the printed graph:
// temperature & altitude on the left, mass guide lines on the right, sharing the gradient axis.

const { pressureAltitudes, temperatures, reference, guideWeights, guideLines, referenceWeight } = C208B_ClimbGradient

// Gradient axis (shared by both panels): 4% at the bottom, 0.5% grid
const Y_BOTTOM = 707
const PX_PER_PCT = 40
const y = (pct) => Y_BOTTOM - (pct - 4) * PX_PER_PCT
const LEFT_TOP_PCT = 18.5
const RIGHT_TOP_PCT = 19

// Left panel: altitude 0-8000 ft
const xFt = (ft) => 28 + (ft / 8000) * 423
// Right panel: mass 3000-4100 kg
const xKg = (kg) => 599 + ((kg - 3000) / 1100) * 718

const steps = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step)
const thousands = (n) => n.toLocaleString('en-US')

// Worked example from the manual: 4000 ft, 20 C, 3970 kg = 8.5%
const EXAMPLE = { pa: 4000, temp: 20, weight: 3970 }
const example = C208B_ClimbGradient.calculate(EXAMPLE.weight, EXAMPLE.pa, EXAMPLE.temp)

// The 0, 20 and 40 C lines are bold and labelled, as on the printed graph
const LABELLED = { 0: -10, 20: 22, 40: 22 }

function ClimbGradientChart() {
  const lastPa = pressureAltitudes.length - 1

  return (
    <div className="reference">
      <p className="reference-note">
        Reference only. Source: Operations Manual Part B C208/B – UGA, 7.10 “C208/B Vx20 Climb Gradient Graph derived
        from POH”. Redrawn from the digitised graph (approximate, about ±0.1%). Example: 4000 ft, 20°C, AUW 3970 kg =
        Vx20 Climb Gradient 8.5%.
      </p>

      <div className="climb-chart-wrap">
        <svg
          className="climb-chart"
          viewBox="0 0 1370 810"
          role="img"
          aria-label="Vx20 climb gradient graph: temperature and altitude panel, and mass panel with guide lines"
        >
          <defs>
            <marker id="climb-chart-arrow" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M10 0 L0 5 L10 10 z" fill="#a6a6a6" />
            </marker>
          </defs>

          <g className="climb-chart-titles">
            <text x="238" y="38">TEMPERATURE &amp; ALTITUDE</text>
            <text x="923" y="38">MASS</text>
            <text x="926" y="96" className="climb-chart-reference-label">
              Reference Line
            </text>
          </g>

          {/* Left panel grid */}
          <g className="climb-chart-grid">
            {steps(0, 8000, 500).map((ft) => (
              <line key={ft} x1={xFt(ft)} x2={xFt(ft)} y1={y(LEFT_TOP_PCT)} y2={y(4)} />
            ))}
            {steps(4, LEFT_TOP_PCT, 0.5).map((p) => (
              <line key={p} x1={xFt(0)} x2={xFt(8000)} y1={y(p)} y2={y(p)} />
            ))}
          </g>

          {/* Right panel grid */}
          <g className="climb-chart-grid">
            {steps(3000, 4100, 100).map((kg) => (
              <line key={kg} x1={xKg(kg)} x2={xKg(kg)} y1={y(RIGHT_TOP_PCT)} y2={y(4)} />
            ))}
            {steps(4, RIGHT_TOP_PCT, 0.5).map((p) => (
              <line key={p} x1={xKg(3000)} x2={xKg(4100)} y1={y(p)} y2={y(p)} />
            ))}
          </g>

          {/* Worked example (grey), drawn under the chart lines as on the printed graph */}
          <polyline
            className="climb-chart-example"
            points={[
              [xFt(EXAMPLE.pa), y(4)],
              [xFt(EXAMPLE.pa), y(example.reference3500)],
              [xKg(referenceWeight), y(example.reference3500)],
              [xKg(EXAMPLE.weight), y(example.exact)],
              [xKg(3000) + 12, y(example.exact)],
            ]
              .map((pt) => pt.join(','))
              .join(' ')}
            markerEnd="url(#climb-chart-arrow)"
          />

          {/* Temperature lines (straight on the printed graph) */}
          {temperatures.map((t, i) => (
            <line
              key={t}
              className={t in LABELLED ? 'climb-chart-line' : 'climb-chart-line climb-chart-line--thin'}
              x1={xFt(0)}
              y1={y(reference[0][i])}
              x2={xFt(8000)}
              y2={y(reference[lastPa][i])}
            />
          ))}
          {temperatures
            .filter((t) => t in LABELLED)
            .map((t) => {
              const i = temperatures.indexOf(t)
              const ft = 6900
              const pct = reference[0][i] + ((reference[lastPa][i] - reference[0][i]) * ft) / 8000
              return (
                <text key={t} x={xFt(ft)} y={y(pct) + LABELLED[t]} className="climb-chart-label">
                  {t} degC
                </text>
              )
            })}

          {/* Mass guide lines */}
          {guideLines.map((line, i) => (
            <polyline
              key={i}
              className="climb-chart-line"
              points={line.map((pct, w) => `${xKg(guideWeights[w])},${y(pct)}`).join(' ')}
            />
          ))}
          <line
            className="climb-chart-reference"
            x1={xKg(referenceWeight)}
            x2={xKg(referenceWeight)}
            y1={y(RIGHT_TOP_PCT)}
            y2={y(4)}
          />

          {/* Axes */}
          <g className="climb-chart-axis">
            {steps(0, 8000, 1000).map((ft) => (
              <text key={ft} x={xFt(ft)} y="740">
                {thousands(ft)}
              </text>
            ))}
            {steps(3000, 4100, 100).map((kg) => (
              <text key={kg} x={xKg(kg)} y="746">
                {thousands(kg)}
              </text>
            ))}
            {steps(4, RIGHT_TOP_PCT, 1).map((p) => (
              <text key={p} x="586" y={y(p) + 7} className="climb-chart-axis-y">
                {p}
              </text>
            ))}
          </g>
          <g className="climb-chart-axis-titles">
            <text x="238" y="782">
              Altitude
            </text>
            <text x="958" y="790">
              Mass Kg
            </text>
            <text x="532" y={y(11.5)} transform={`rotate(-90 532 ${y(11.5)})`}>
              Vx20 Climb Gradient %
            </text>
          </g>
        </svg>
      </div>
    </div>
  )
}

export default ClimbGradientChart
