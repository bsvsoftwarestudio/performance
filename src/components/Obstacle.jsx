import { useState } from 'react'
import SelectField from './SelectField.jsx'
import ModeSwitch from './ModeSwitch.jsx'
import SlopeConverter from './SlopeConverter.jsx'
import ResultTile from './ResultTile.jsx'
import { calculateObstacleDisplacement, degToPercent, obstacleInclination } from '../utilities/obstacleCalculator.js'
import { OBSTACLE_DISTANCES, OBSTACLE_HEIGHTS, OBSTACLE_INCLINATIONS, RUNWAY_DISTANCES } from '../utilities/options.js'
import { TODA_MAX_FACTOR } from '../utilities/limits.js'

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

// The obstacle inputs are kept in App so the Take-off tab can use the same obstacle (OPS B climb gradient)
function Obstacle({ obstacleInputs, onObstacleInputChange }) {
  // TORA, TODA and LDA all start from the surveyed length
  const [surveyedLength, setSurveyedLength] = useState(1000)
  const { distance, inputMode, measuredInclination, measuredHeight } = obstacleInputs
  const setDistance = onObstacleInputChange('distance')
  const setInputMode = onObstacleInputChange('inputMode')
  const setMeasuredInclination = onObstacleInputChange('measuredInclination')
  const setMeasuredHeight = onObstacleInputChange('measuredHeight')

  // In height mode the inclination is worked out from the height and distance
  const inclination = obstacleInclination(obstacleInputs)

  let result = null
  let error = null
  try {
    result = calculateObstacleDisplacement(distance, inclination)
  } catch (e) {
    error = e.message
  }

  const takeoff = result?.takeoff
  const takeoffDisplacement = takeoff ? round(takeoff.displacement) : null
  // Displaced: TORA shortened and TODA = TORA (no clearway). Otherwise TORA unchanged and TODA = TORA + clearway
  const obstacleTora = takeoff ? surveyedLength - takeoffDisplacement : null
  // TODA cannot be more than TORA x 1.5, so the clearway is capped at 50% of TORA (the surveyed length)
  const calculatedClearway = takeoff ? round(takeoff.clearway) : null
  const maxClearway = takeoff ? Math.floor(obstacleTora * (TODA_MAX_FACTOR - 1)) : null
  const takeoffClearway = takeoff ? Math.min(calculatedClearway, maxClearway) : null
  const clearwayCapped = takeoff && calculatedClearway > maxClearway
  const obstacleToda = takeoff ? obstacleTora + takeoffClearway : null

  return (
    <section className="phase">
      <div className="input-groups">
        {/* Obstacle first: top left on wide screens and the top card when the cards stack */}
        <fieldset className="input-group input-group--conditions input-group--with-result">
          <legend>Obstacle</legend>
          <ModeSwitch label="Obstacle measurement" modes={INPUT_MODES} value={inputMode} onChange={setInputMode} />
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
          {result &&
            (inputMode === 'inclination' ? (
              <ResultTile
                label="Obstacle height"
                value={`${result.height.toFixed(1)} m`}
                secondary={`${toFeet(result.height)} ft`}
              />
            ) : (
              <ResultTile
                label="Inclination"
                value={`${inclination.toFixed(1)}°`}
                secondary={`${degToPercent(inclination).toFixed(1)}%`}
              />
            ))}
        </fieldset>

        {/* Airstrip dimensions with the degrees/percent converter underneath: right on wide screens, below the obstacle when stacked */}
        <div className="input-column">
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
          <SlopeConverter />
        </div>
      </div>

      {error ? (
        <div className="check check--fail" role="alert">
          <p className="check-status">{error}</p>
        </div>
      ) : (
        <>
          <h3 className="obstacle-heading">Airstrip length reduction for take-off</h3>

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
                  {clearwayCapped && (
                    <dd className="check-formula">
                      Capped at 50% of {surveyedLength} m (calculated {calculatedClearway} m)
                    </dd>
                  )}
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
                        : `${obstacleTora} m + ${takeoffClearway} m`,
                    },
                  ]}
                />
              </>
            )}
          </div>

          <h3 className="obstacle-heading">Airstrip length reductions for landing</h3>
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
