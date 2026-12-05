import C208B_Corrections from './corrections.js'
import { range } from './range.js'
import { degToPercent } from './obstacleCalculator.js'

// Dropdown options shared by the take-off and landing inputs
export const PRESSURE_ALTITUDES = range(0, 8000, 100).reverse() // ft
export const TEMPERATURES = range(10, 40, 1).reverse() // deg C
export const RUNWAY_DISTANCES = [...range(300, 1280, 20), ...range(1300, 2900, 100), ...range(3000, 4000, 200)].reverse() // m
// Slope as reported on airstrip charts, in percent: + upslope, - downslope
export const SLOPES = range(-6, 6, 0.5).map((pct) => {
  const deg = C208B_Corrections.percentToDegrees(Math.abs(pct)).toFixed(2)
  return {
    value: pct,
    label: pct === 0 ? 'Level' : `${Math.abs(pct)}% ${pct > 0 ? 'up' : 'down'} (${deg}°)`,
  }
}).reverse()
// Reported wind component in kt: + headwind, - tailwind
export const WINDS = range(-20, 30, 1).map((kt) => ({
  value: kt,
  label: kt === 0 ? 'Calm' : `${Math.abs(kt)} kt ${kt > 0 ? 'headwind' : 'tailwind'}`,
}))
// Obstacle inclination from the threshold in deg, -2 to 8 in 0.1 steps (built from integers to avoid float drift)
// Inclination to the top of the obstacle: 0.1 degree steps from -2 to 45 degrees
export const OBSTACLE_INCLINATIONS = range(-20, 450, 1).map((n) => {
  const deg = n / 10
  return { value: deg, label: `${deg.toFixed(1)}° (${degToPercent(deg).toFixed(1)}%)` }
}).reverse()
export const OBSTACLE_DISTANCES = range(10, 800, 10).reverse() // m from the threshold
// Obstacle height above the threshold (m): half metres up to 20 m, then whole metres
export const OBSTACLE_HEIGHTS = [...range(0, 20, 0.5), ...range(21, 150, 1)].reverse()
// Degrees/percent converter: 0.1 steps up to 20 degrees and its percent equivalent (tan 20 deg = 36.4%)
const tenths = (max) => range(0, Math.round(max * 10), 1).map((n) => n / 10)
export const CONVERTER_DEGREES = tenths(20).reverse()
export const CONVERTER_PERCENTS = tenths(Math.round(degToPercent(20) * 10) / 10).reverse()
