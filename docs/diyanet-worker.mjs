import {DiyanetDay, SolarDay} from './tyme.mjs';

// Month starts depend on all intervening lunations since the 2018 anchor.
self.onmessage = ({data:[year, month, day]}) => {
  const result = DiyanetDay.fromSolarDay(SolarDay.fromYmd(year, month, day));
  self.postMessage([result.toString(), result.getDayCount()]);
};
