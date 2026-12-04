import ResultTile from './ResultTile.jsx'
import C208B_ClimbGradient from '../utilities/climbGradient.js'

const FT_TO_M = 0.3048
const CLEARANCE_FT = 50 // required clearance over the obstacle
const CLEARANCE_M = CLEARANCE_FT * FT_TO_M // 15.24 m
const TORR_FACTOR = 1.1 // TORR x 1.1

const oneDecimal = (n) => n.toFixed(1)

/**
 * OPS B 7.4.3.1 (work in progress): climb gradient required to clear the obstacle by 50 ft.
 *   gradient % = (obstacle height + 50 ft) / (distance to obstacle + (TORA − TORR × 1.1)) × 100
 * All lengths in metres (50 ft = 15.24 m). Information only: no pass/fail.
 * Shown on the Take-off tab for a Vx20 departure: TORA and TORR from the Take-off tab,
 * the obstacle (height and distance) from the Obstacles tab.
 * Also shows the gradient the aircraft can achieve at Vx20 (Ops Manual 7.10 chart) for the
 * take-off weight, pressure altitude and OAT, next to the required gradient for comparison.
 */
function OpsBClimbCard({ height, distance, tora, torr, weight, pressureAltitude, temperature }) {
  const factoredTorr = torr * TORR_FACTOR
  const runwayAfterTorr = tora - factoredTorr
  const groundDistance = distance + runwayAfterTorr
  // Rounded up to the next 0.1%, so the published gradient is never less than required
  const gradient = Math.ceil(((height + CLEARANCE_M) / groundDistance) * 1000 - 1e-9) / 10

  let achievable = null
  let achievableError = null
  try {
    achievable = C208B_ClimbGradient.calculate(weight, pressureAltitude, temperature)
  } catch (e) {
    achievableError = e.message
  }

  const message =
    groundDistance > 0 ? null : `TORR × ${TORR_FACTOR} is longer than TORA plus the distance to the obstacle.`

  return (
    <div className="check check--info" aria-live="polite">
      <p className="check-title">Vx20 departure gradient requirements</p>
      <p className="check-note obstacle-rule">
        Climb gradient required to clear the obstacle by {CLEARANCE_FT} ft.
      </p>
      <p className="check-status check-source">
        Uses the TORA and TORR above, and the obstacle entered on the Obstacles tab.
      </p>

      <dl className="check-figures">
        <div>
          <dt>TORA</dt>
          <dd>{tora} m</dd>
        </div>
        <div>
          <dt>TORR</dt>
          <dd>{torr} m</dd>
        </div>
        <div>
          <dt>Obstacle height</dt>
          <dd>{oneDecimal(height)} m</dd>
        </div>
        <div>
          <dt>Distance from threshold</dt>
          <dd>{distance} m</dd>
        </div>
      </dl>

      {message && (
        <p className="check-status" role="alert">
          {message}
        </p>
      )}

      <div className="result-tiles">
        {!message && (
          <ResultTile label={`Climb gradient to clear by ${CLEARANCE_FT} ft`} value={`${oneDecimal(gradient)}%`} />
        )}
        {achievable && (
          <ResultTile
            label="Achievable Vx20 climb gradient"
            value={`${oneDecimal(achievable.gradient)}%`}
            className="result-tile--achievable"
          />
        )}
      </div>

      {!message && (
        <p className="check-note check-working">
          Required: ({oneDecimal(height)} m + {CLEARANCE_M} m) ÷ ({distance} m + ({tora} m − {TORR_FACTOR} × {torr} m)) × 100
        </p>
      )}
      {achievable ? (
        <p className="check-note">
          Achievable: Vx20 climb gradient chart (Ops Manual 7.10) at {weight} kg, {pressureAltitude} ft PA,{' '}
          {temperature}°C.
        </p>
      ) : (
        <p className="check-note">Achievable Vx20 climb gradient not available: {achievableError}</p>
      )}
      {achievable?.warnings.map((w) => (
        <p key={w} className="check-note">
          {w}
        </p>
      ))}
    </div>
  )
}

export default OpsBClimbCard
