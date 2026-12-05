/* Firebase settings for publishing (see README, "Turning on publishing").
   Paste the firebaseConfig object from the Firebase console here. These values are
   not secret: every visitor's browser needs them, and the rules in firestore.rules
   decide what anyone can read or change. Leave it as null to keep publishing off. */
window.FIREBASE_CONFIG = null;

/* pages wait on this; cloud.js settles it with the publishing API, or null when publishing is off or can't load */
window.cloudReady = new Promise(function (resolve) {
  window.__cloudDone = resolve;
  setTimeout(function () { resolve(null); }, 15000);
});
