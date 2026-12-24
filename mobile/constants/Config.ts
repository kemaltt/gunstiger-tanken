import Constants from "expo-constants";
import { Platform } from "react-native";

const PROD_URL = "https://tanken.kemaldev.com/api";

// In development the website runs on the same computer as Metro ("npm run dev", port 4000).
const devHost = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";

export default {
  /** On Android, opening a map without a Google Maps key crashes the app. */
  HAS_MAPS: Platform.OS !== "android" || Constants.expoConfig?.extra?.androidMaps === true,
  API_BASE_URL: __DEV__ ? `http://${devHost}:4000/api` : PROD_URL,
};
