import C208B_GroundRoll from './groundroll.js'
import C208B_Corrections from './corrections.js'

// Take-off tab inputs. Kept in App so other tabs (the Obstacles OPS B check) can use the same TORR.
export const DEFAULT_TAKEOFF_INPUTS = {
  weight: 4111, // kg
  temperature: 30, // deg C
  surface: 'tarmac',
  wind: 0, // kt, negative is a tailwind
  inertialSeparator: 'normal',
}

/**
 * Take-off run required (TORR): table ground roll x correction factor.
 * Throws if the conditions are outside the charts.
 * @returns {{ result: object, corrections: object, torr: number }}
 */
export function calculateTakeoffRun({
  weight,
  temperature,
  surface,
  wind,
  inertialSeparator,
  pressureAltitude,
  slopePercent,
  applyWindFactors,
}) {
  const result = C208B_GroundRoll.calculate(weight, pressureAltitude, temperature)
  const corrections = C208B_Corrections.calculate({
    slopeDeg: C208B_Corrections.percentToDegrees(slopePercent),
    headwindKt: Math.max(wind, 0),
    tailwindKt: Math.max(-wind, 0),
    surface,
    inertialSeparatorBypass: inertialSeparator === 'bypass',
    applyWindFactors,
  })
  return { result, corrections, torr: corrections.apply(result.groundRoll) }
}
