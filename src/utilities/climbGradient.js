/**
 * C208B Vx20 climb gradient [%] achievable
 * Source: Operations Manual Part B C208/B - UGA, section 7.10
 *         "C208/B Vx20 Climb Gradient Graph derived from POH" (page 7-9)
 *
 * The printed graph is a two-panel reference-line chart. The values below were
 * digitised from it, so treat them as approximate (about +/-0.1%):
 *   1. Temperature & altitude: gradient at the 3500 kg reference line, by pressure
 *      altitude and OAT. The lines on the chart are straight, so 1000 ft steps lose nothing.
 *   2. Mass: guide lines that carry the 3500 kg gradient across to the actual mass.
 * The manual's example (4000 ft, 20 C, 3970 kg = 8.5%) gives 8.5% here.
 *
 * Usage:
 *   const r = C208B_ClimbGradient.calculate(3970, 4000, 20);
 *   r.gradient      -> achievable gradient in % (rounded DOWN to 0.1%)
 *   r.exact         -> interpolated value before rounding
 *   r.reference3500 -> gradient at the 3500 kg reference line
 *   r.warnings      -> notes if an input was outside the chart and was clamped
 *
 * Inputs ABOVE the chart (PA > 8000 ft, OAT > 40 C, weight > 4111 kg) throw.
 * Inputs BELOW the chart are clamped to the chart edge (0 ft, 0 C, 3000 kg), which
 * gives a conservative (lower) gradient, and a warning is added.
 * 4111 kg (MTOW) is just past the chart's 4100 kg edge: the guide lines are extended
 * the last 11 kg along their 4000-4100 kg slope.
 */
const C208B_ClimbGradient = {
  pressureAltitudes: [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000], // ft
  temperatures: [0, 10, 20, 30, 40], // deg C

  // Panel 1: gradient at 3500 kg. reference[paIndex][tempIndex] -> %
  //            0C     10C    20C    30C    40C
  reference: [
    [13.52, 13.24, 12.98, 12.63, 12.15], // 0 ft
    [13.19, 12.88, 12.58, 12.10, 11.52], // 1000 ft
    [12.86, 12.52, 12.18, 11.58, 10.88], // 2000 ft
    [12.53, 12.16, 11.77, 11.05, 10.24], // 3000 ft
    [12.20, 11.80, 11.37, 10.52,  9.61], // 4000 ft
    [11.87, 11.44, 10.97, 10.00,  8.97], // 5000 ft
    [11.54, 11.08, 10.56,  9.47,  8.33], // 6000 ft
    [11.21, 10.72, 10.16,  8.95,  7.70], // 7000 ft
    [10.88, 10.36,  9.76,  8.42,  7.06], // 8000 ft
  ],

  // Panel 2: mass guide lines, highest first. guideLines[line][weightIndex] -> %
  guideWeights: [3000, 3100, 3200, 3300, 3400, 3500, 3600, 3700, 3800, 3900, 4000, 4100], // kg
  referenceWeight: 3500, // kg
  maxWeight: 4111, // kg, MTOW
  //  3000   3100   3200   3300   3400   3500   3600   3700   3800   3900   4000   4100 kg
  guideLines: [
    [18.01, 17.01, 16.07, 15.17, 14.33, 13.53, 12.79, 12.09, 11.45, 10.85, 10.31, 9.81],
    [16.10, 15.17, 14.29, 13.46, 12.68, 11.94, 11.26, 10.62, 10.04,  9.49,  9.00, 8.55],
    [14.16, 13.40, 12.65, 11.93, 11.24, 10.56,  9.91,  9.28,  8.67,  8.09,  7.53, 7.00],
    [12.33, 11.65, 11.00, 10.37,  9.76,  9.18,  8.62,  8.09,  7.57,  7.09,  6.62, 6.18],
    [10.94, 10.31,  9.70,  9.12,  8.55,  8.00,  7.48,  6.98,  6.51,  6.06,  5.63, 5.23],
    [ 9.26,  8.65,  8.08,  7.52,  6.99,  6.49,  6.01,  5.56,  5.14,  4.73,  4.36, 4.01],
  ],

  calculate(weightKg, pressureAltFt, tempC) {
    const check = (name, v) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`Invalid ${name}: ${v}`)
    }
    check('weight', weightKg)
    check('pressure altitude', pressureAltFt)
    check('temperature', tempC)

    const warnings = []
    const clamp = (name, v, lo, hi, unit) => {
      if (v > hi) throw new Error(`${name} ${v} ${unit} is above the Vx20 climb chart maximum of ${hi} ${unit}.`)
      if (v < lo) {
        warnings.push(`${name} ${v} ${unit} is below the Vx20 climb chart - ${lo} ${unit} used (conservative).`)
        return lo
      }
      return v
    }
    const W = this.guideWeights
    const pa = clamp('Pressure altitude', pressureAltFt, 0, 8000, 'ft')
    const t = clamp('Temperature', tempC, 0, 40, '°C')
    const w = clamp('Weight', weightKg, W[0], this.maxWeight, 'kg')

    const lerp = (a, b, f) => a + (b - a) * f
    // Index of the lower bracketing value and the fraction towards the next one.
    // Past the last value the last pair is used (extrapolation, only for 4100-4111 kg).
    const bracket = (arr, v) => {
      let i = 0
      while (i < arr.length - 2 && v > arr[i + 1]) i++
      return { i, f: (v - arr[i]) / (arr[i + 1] - arr[i]) }
    }

    // Panel 1: gradient at the 3500 kg reference line
    const bp = bracket(this.pressureAltitudes, pa)
    const bt = bracket(this.temperatures, t)
    const R = this.reference
    const reference3500 = lerp(
      lerp(R[bp.i][bt.i], R[bp.i][bt.i + 1], bt.f),
      lerp(R[bp.i + 1][bt.i], R[bp.i + 1][bt.i + 1], bt.f),
      bp.f,
    )

    // Panel 2: follow the guide lines from 3500 kg to the actual weight
    const refIndex = W.indexOf(this.referenceWeight)
    const bw = bracket(W, w)
    const atWeight = (line) => lerp(line[bw.i], line[bw.i + 1], bw.f)
    const lines = this.guideLines
    // Guide lines are highest first: find the pair the reference gradient lies between
    let j = 0
    while (j < lines.length - 2 && reference3500 < lines[j + 1][refIndex]) j++
    const upper = lines[j]
    const lower = lines[j + 1]
    const f = (reference3500 - lower[refIndex]) / (upper[refIndex] - lower[refIndex])
    const exact = lerp(atWeight(lower), atWeight(upper), f)

    return {
      // Rounded down, so the achievable gradient is never overstated
      gradient: Math.floor(exact * 10 + 1e-9) / 10,
      exact,
      reference3500,
      warnings,
    }
  },
}

export default C208B_ClimbGradient
