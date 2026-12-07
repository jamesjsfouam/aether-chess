export interface WeatherModifiers {
  particleSpeedMult: number;
  ringRotationMult: number;
  fogDensityMult: number;
  lightPulseMult: number;
  phaseLabel: 'Apertura' | 'Medio Juego' | 'Final' | 'Jaque';
}

export function computeWeatherModifiers(
  plyCount: number,
  isCheck: boolean
): WeatherModifiers {
  let phaseLabel: WeatherModifiers['phaseLabel'] = 'Apertura';
  let base = 1.0;

  if (plyCount >= 38) {
    phaseLabel = 'Final';
    base = 1.55;
  } else if (plyCount >= 14) {
    phaseLabel = 'Medio Juego';
    base = 1.28;
  }

  if (isCheck) {
    phaseLabel = 'Jaque';
    base += 0.35;
  }

  return {
    particleSpeedMult: base,
    ringRotationMult: base,
    fogDensityMult: 0.92 + (base - 1) * 0.25,
    lightPulseMult: base,
    phaseLabel,
  };
}
