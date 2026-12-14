/* =========================================================
   weather.js: live weather warnings from Open-Meteo
   ---------------------------------------------------------
   Open-Meteo (open-meteo.com) is a free weather API that
   needs NO API key. We ask for a 3-day forecast and turn
   the numbers into warnings using IMD rainfall categories.
   ========================================================= */

window.CC = window.CC || {};

CC.weather = {

  url: function (lat, lng) {
    return 'https://api.open-meteo.com/v1/forecast' +
      '?latitude=' + lat.toFixed(3) + '&longitude=' + lng.toFixed(3) +
      '&current=temperature_2m,precipitation,wind_speed_10m,weather_code' +
      '&daily=precipitation_sum,wind_speed_10m_max,temperature_2m_max' +
      '&timezone=auto&forecast_days=3';
  },

  /* async/await: "await" pauses this function until fetch() gets
     the reply, without freezing the page. */
  get: async function (lat, lng) {
    try {
      var response = await fetch(CC.weather.url(lat, lng));
      if (!response.ok) throw new Error('Weather service replied ' + response.status);
      var data = await response.json();
      var result = CC.weather.analyse(data);
      CC.db.setValue('weatherCache', result);           // save for offline use
      return result;
    } catch (err) {
      var cached = CC.db.getValue('weatherCache', null);
      if (cached) { cached.fromCache = true; return cached; }
      throw err;
    }
  },

  /* Turns raw numbers into simple warnings.
     Thresholds: IMD "heavy rain" = 64.5 mm or more in a day,
     "very heavy" = 115.6 mm or more; gale-force wind starts
     around 62 km/h. */
  analyse: function (data) {
    var days = data.daily.time.map(function (date, i) {
      return {
        date: date,
        rain: data.daily.precipitation_sum[i],
        wind: data.daily.wind_speed_10m_max[i],
        maxTemp: data.daily.temperature_2m_max[i]
      };
    });

    var warnings = [];
    days.forEach(function (day) {
      var when = new Date(day.date + 'T12:00').toLocaleDateString('en-IN', { weekday: 'long' });
      if (day.rain >= 115.6) warnings.push({ type: 'flood', severity: 'critical', title: 'Very heavy rain ' + when, text: day.rain + ' mm expected. Flooding is likely in low-lying areas.' });
      else if (day.rain >= 64.5) warnings.push({ type: 'flood', severity: 'high', title: 'Heavy rain ' + when, text: day.rain + ' mm expected. Avoid underpasses and riverbanks.' });
      if (day.wind >= 62) warnings.push({ type: 'cyclone', severity: 'high', title: 'Gale-force wind ' + when, text: 'Winds up to ' + Math.round(day.wind) + ' km/h. Stay indoors and secure loose objects.' });
      if (day.maxTemp >= 40) warnings.push({ type: 'other', severity: 'moderate', title: 'Extreme heat ' + when, text: 'Up to ' + Math.round(day.maxTemp) + '°C. Drink water and avoid the afternoon sun.' });
    });

    return {
      current: {
        temp: Math.round(data.current.temperature_2m),
        rain: data.current.precipitation,
        wind: Math.round(data.current.wind_speed_10m),
        code: data.current.weather_code
      },
      days: days,
      warnings: warnings,
      fetchedAt: Date.now()
    };
  },

  /* WMO weather code → words (only the common ones) */
  describe: function (code) {
    if (code === 0) return 'Clear sky';
    if (code <= 3) return 'Partly cloudy';
    if (code <= 48) return 'Fog';
    if (code <= 57) return 'Drizzle';
    if (code <= 67) return 'Rain';
    if (code <= 77) return 'Snow';
    if (code <= 82) return 'Rain showers';
    return 'Thunderstorm';
  }
};
