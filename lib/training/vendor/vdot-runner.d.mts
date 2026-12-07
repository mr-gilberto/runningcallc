declare const vdot: {
  vdotFromRace(distanceMeters: number, timeSeconds: number): number;
  predictTimeDaniels(distanceMeters: number, score: number): number;
  velocityAtPct(score: number, fraction: number): number;
};
export default vdot;
