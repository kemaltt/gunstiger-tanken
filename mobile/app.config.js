/** Adds the Google Maps key, which only Android needs, to app.json. */
module.exports = ({ config }) => {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  return {
    ...config,
    android: { ...config.android, config: { googleMaps: { apiKey } } },
    extra: { ...config.extra, androidMaps: Boolean(apiKey) },
  };
};
