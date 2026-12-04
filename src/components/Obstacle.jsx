import { useState } from 'react'
import SelectField from './SelectField.jsx'
import { calculateObstacleDisplacement, degToPercent, percentToDeg } from '../utilities/obstacleCalculator.js'
import { OBSTACLE_DISTANCES, OBSTACLE_HEIGHTS, OBSTACLE_INCLINATIONS, RUNWAY_DISTANCES } from '../utilities/options.js'
import { TODA_MAX_FACTOR, usableToda } from '../utilities/limits.js'

const round = (m) => Math.round(m)
const toFeet = (m) => Math.round(m / 0.3048)

// What the pilot measured: the inclination (work out the height) or the height (work out the inclination)
const INPUT_MODES = [
  { id: 'inclination', label: 'Measured inclination' },
  { id: 'height', label: 'Measured height' },
]

// Card colour: red when the obstacle uses up the whole runway, amber when a displacement is needed, otherwise green
const cardClass = (remaining, displaced) => {
  if (remaining <= 0) return 'check--fail'
  return displaced ? 'check--caution' : 'check--pass'
}

// Resulting declared distances as coloured blocks, like the speeds on the other tabs
function DistanceGrid({ distances }) {
  return (
    <dl className="distance-grid">
      {distances.map(({ id, label, value, formula }) => (
        <div key={id} className={`distance-${id}`}>
          <dt>{label}</dt>
          <dd>{value} m</dd>
          {formula && <dd className="distance-formula">{formula}</dd>}
        </div>
      ))}
    </dl>
  )
}

// Landing displacement card; the runway length (LDA) is the surveyed length
function LandingCard({ title, rule, displacement, lda }) {
  const displaced = displacement > 0
  const remaining = lda - round(displacement)
  return (
    <div className={`check ${cardClass(remaining, displaced)}`} aria-live="polite">
      <p className="check-title">{title}</p>
      <p className="check-note obstacle-rule">{rule}</p>
      {displaced ? (
        <div className="displacement-box">
          <p className="displacement-box-label">Displacement required</p>
          <p className="displacement-box-value">{round(displacement)} m</p>
        </div>
      ) : (
        <dl className="check-figures">
          <div>
            <dt>Displacement</dt>
            <dd>None</dd>
          </div>
        </dl>
      )}
      {remaining <= 0 ? (
        <p className="check-status" role="alert">
          Warning: the displacement is longer than the runway ({lda} m).
        </p>
      ) : (
        <>
          <p className="check-status">
            {displaced ? 'Displacement required for landing.' : 'No displacement required for landing.'}
          </p>
          <DistanceGrid
            distances={[
              {
                id: 'lda',
                label: 'LDA',
                value: remaining,
                formula: displaced ? `${lda} m − ${round(displacement)} m` : null,
              },
            ]}
          />
        </>
      )}
    </div>
  )
}

function Obstacle() {
  // TORA, TODA and LDA all start from the surveyed length
  const [surveyedLength, setSurveyedLength] = useState(1000)
  const [distance, setDistance] = useState(400)
  const [inputMode, setInputMode] = useState('inclination')
  const [measuredInclination, setMeasuredInclination] = useState(1)
  const [measuredHeight, setMeasuredHeight] = useState(7)

  // In height mode the inclination is worked out from the height and distance
  const inclination =
    inputMode === 'height' ? percentToDeg((measuredHeight / distance) * 100) : measuredInclination

  let result = null
  let error = null
  try {
    result = calculateObstacleDisplacement(distance, inclination)
  } catch (e) {
    error = e.message
  }

  const takeoff = result?.takeoff
  const takeoffDisplacement = takeoff ? round(takeoff.displacement) : null
  const takeoffClearway = takeoff ? round(takeoff.clearway) : null
  // Displaced: TORA shortened and TODA = TORA (no clearway). Otherwise TORA unchanged and TODA = TORA + clearway
  const obstacleTora = takeoff ? surveyedLength - takeoffDisplacement : null
  // TODA with the clearway is limited to TORA x 1.5
  const unlimitedToda = takeoff ? obstacleTora + takeoffClearway : null
  const obstacleToda = takeoff ? usableToda(obstacleTora, unlimitedToda) : null
  const todaLimited = takeoff && obstacleToda < unlimitedToda

  return (
    <section className="phase">
      <div className="input-groups">
        <fieldset className="input-group input-group--dimensions">
          <legend>Airstrip dimensions</legend>
          <div className="fields">
            <SelectField
              id="obstacle-surveyed-length"
              label="Surveyed length"
              unit="m"
              value={surveyedLength}
              options={RUNWAY_DISTANCES}
              onChange={setSurveyedLength}
            />
          </div>
          <p className="check-note">
            TORA, TODA and LDA are calculated from the surveyed length
          </p>
        </fieldset>

        <fieldset className="input-group input-group--conditions">
          <legend>Obstacle</legend>
          <div className="mode-switch" role="group" aria-label="Obstacle measurement">
            {INPUT_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                className="mode-switch-option"
                aria-pressed={inputMode === mode.id}
                onClick={() => setInputMode(mode.id)}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <div className="fields">
            <SelectField
              id="obstacle-distance"
              label="Distance from threshold"
              unit="m"
              value={distance}
              options={OBSTACLE_DISTANCES}
              onChange={setDistance}
            />
            {inputMode === 'inclination' ? (
              <SelectField
                id="obstacle-inclination"
                label="Inclination to top of obstacle"
                value={measuredInclination}
                options={OBSTACLE_INCLINATIONS}
                onChange={setMeasuredInclination}
              />
            ) : (
              <SelectField
                id="obstacle-height"
                label="Height of obstacle"
                unit="m"
                value={measuredHeight}
                options={OBSTACLE_HEIGHTS}
                onChange={setMeasuredHeight}
              />
            )}
          </div>
          {result && (
            <p className="obstacle-height" aria-live="polite">
              {inputMode === 'inclination' ? (
                <>
                  Obstacle height: <strong>{result.height.toFixed(1)} m</strong>
                  <span className="obstacle-height-secondary"> ({toFeet(result.height)} ft)</span>
                </>
              ) : (
                <>
                  Inclination: <strong>{inclination.toFixed(1)}°</strong>
                  <span className="obstacle-height-secondary"> ({degToPercent(inclination).toFixed(1)}%)</span>
                </>
              )}
            </p>
          )}
        </fieldset>
      </div>

      {error ? (
        <div className="check check--fail" role="alert">
          <p className="check-status">{error}</p>
        </div>
      ) : (
        <>
          <h3 className="obstacle-heading">Take-off</h3>
          <p className="check-note">OPS B 7.4.3.1: still a work in progress.</p>

          <div className={`check ${cardClass(obstacleTora, takeoff.displacementRequired)}`} aria-live="polite">
            <p className="check-title">OPS C 6.1.5</p>
            <p className="check-note obstacle-rule">
              5% line from the top of the obstacle, then a 2.5% clearway if available.
            </p>
            {takeoff.displacementRequired ? (
              <div className="displacement-box">
                <p className="displacement-box-label">Reduction in Length Required</p>
                <p className="displacement-box-value">{takeoffDisplacement} m</p>
              </div>
            ) : (
              <dl className="check-figures">
                <div>
                  <dt>Reduction</dt>
                  <dd>None</dd>
                </div>
                <div>
                  <dt>Clearway</dt>
                  <dd>{takeoffClearway} m</dd>
                </div>
              </dl>
            )}
            {obstacleTora <= 0 ? (
              <p className="check-status" role="alert">
                Warning: the reduction is longer than the runway ({surveyedLength} m).
              </p>
            ) : (
              <>
                <p className="check-status">
                  {takeoff.displacementRequired
                    ? 'Reduction in length required for take-off. No clearway is available.'
                    : 'No reduction in length required for take-off. A clearway is available.'}
                </p>
                <DistanceGrid
                  distances={[
                    {
                      id: 'tora',
                      label: 'TORA',
                      value: obstacleTora,
                      formula: takeoff.displacementRequired ? `${surveyedLength} m − ${takeoffDisplacement} m` : null,
                    },
                    {
                      id: 'toda',
                      label: 'TODA',
                      value: obstacleToda,
                      formula: takeoff.displacementRequired
                        ? 'TODA = TORA'
                        : todaLimited
                          ? `Limit ${TODA_MAX_FACTOR} × ${obstacleTora} m`
                          : `${obstacleTora} m + ${takeoffClearway} m`,
                    },
                  ]}
                />
              </>
            )}
          </div>

          <h3 className="obstacle-heading">Landing</h3>
          <LandingCard
            title="OPS B 7.9.2 b"
            rule="3.5% line from the top of the obstacle to the runway surface."
            displacement={result.landingOpsB.displacement}
            lda={surveyedLength}
          />
          <LandingCard
            title="OPS C 6.1.4"
            rule="5% line from the top of the obstacle to the end of the clearway (at 2.5%), then adding in the 90m clearway."
            displacement={result.landingOpsC.displacement}
            lda={surveyedLength}
          />
        </>
      )}
    </section>
  )
}

export default Obstacle
