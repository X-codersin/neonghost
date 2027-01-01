export const ADSENSE_PUBLISHER_ID = "ca-pub-9180444071280848";

// Keep serving disabled until a consent solution is configured and tested for
// the site's visitor regions. Do not enable this by adding slot IDs alone.
export const ADSENSE_SERVING_ENABLED = false;

// Replace a value only with the real slot ID created in the AdSense account.
export const AD_SLOTS = {
  homeAfterIndex: "",
  infoAfterContent: "",
  classifiedAfterArchive: "",
  encounterResult: "",
  computerEnding: "",
  surviveEnding: "",
  visitorEnding: "",
  callsEnding: "",
  galleryEnding: "",
  threeAmEnding: "",
} as const;
