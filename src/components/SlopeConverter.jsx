import { useState } from 'react'
import ModeSwitch from './ModeSwitch.jsx'
import SelectField from './SelectField.jsx'
import ResultTile from './ResultTile.jsx'
import { degToPercent, percentToDeg } from '../utilities/obstacleCalculator.js'
import { CONVERTER_DEGREES, CONVERTER_PERCENTS } from '../utilities/options.js'

const MODES = [
  {
    id: 'degrees',
    label: 'Degrees to %',
    fieldLabel: 'Degrees',
    resultLabel: 'Percent',
    unit: '°',
    resultUnit: '%',
    options: CONVERTER_DEGREES,
    convert: degToPercent,
  },
  {
    id: 'percent',
    label: '% to degrees',
    fieldLabel: 'Percent',
    resultLabel: 'Degrees',
    unit: '%',
    resultUnit: '°',
    options: CONVERTER_PERCENTS,
    convert: percentToDeg,
  },
]

// Show every option to one decimal place, e.g. 1.0° rather than 1°
const withUnit = (values, unit) => values.map((v) => ({ value: v, label: `${v.toFixed(1)}${unit}` }))

function SlopeConverter() {
  const [modeId, setModeId] = useState('degrees')
  // Each direction keeps its own selection
  const [values, setValues] = useState({ degrees: 1, percent: 5 })

  const mode = MODES.find((m) => m.id === modeId)
  const value = values[modeId]
  // Worked to the nearest 0.1 degree / 0.1 percent
  const result = mode.convert(value).toFixed(1)

  return (
    <fieldset className="input-group input-group--converter">
      <legend>Degrees / percent converter</legend>
      <ModeSwitch label="Conversion direction" modes={MODES} value={modeId} onChange={setModeId} />
      <div className="fields">
        <SelectField
          id={`slope-converter-${modeId}`}
          label={mode.fieldLabel}
          value={value}
          options={withUnit(mode.options, mode.unit)}
          onChange={(v) => setValues({ ...values, [modeId]: v })}
        />
      </div>
      <ResultTile label={mode.resultLabel} value={`${result}${mode.resultUnit}`} />
    </fieldset>
  )
}

export default SlopeConverter
