/**
 * Signs release builds with the Play upload key, read from a properties file kept outside the repo:
 *   $LCJ_SIGNING_PROPERTIES, or ~/.lcj/keystore.properties
 *   storeFile=/absolute/path/upload-keystore.jks
 *   storePassword=…
 *   keyAlias=upload
 *   keyPassword=…
 * Without that file, release builds fall back to the debug key (fine for testing, refused by Play).
 */
const { withAppBuildGradle } = require("expo/config-plugins");

const MARK = "// lcj-release-signing";

const LOADER = `${MARK}
def lcjSigning = new Properties()
def lcjSigningFile = file(System.getenv("LCJ_SIGNING_PROPERTIES") ?: "\${System.getProperty('user.home')}/.lcj/keystore.properties")
if (lcjSigningFile.exists()) { lcjSigningFile.withInputStream { lcjSigning.load(it) } }
`;

const RELEASE_CONFIG = `
        release {
            if (lcjSigningFile.exists()) {
                storeFile file(lcjSigning['storeFile'])
                storePassword lcjSigning['storePassword']
                keyAlias lcjSigning['keyAlias']
                keyPassword lcjSigning['keyPassword']
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes(MARK)) return cfg;
    src = src.replace(/^android \{/m, `${LOADER}\nandroid {`);
    src = src.replace(/(signingConfigs \{\n\s*debug \{[\s\S]*?\n\s{8}\})/, `$1${RELEASE_CONFIG}`);
    // Only the release build type: debug builds keep the debug key.
    src = src.replace(
      /(buildTypes \{\n\s*debug \{[\s\S]*?\n\s{8}\}\n\s*release \{[\s\S]*?)signingConfig signingConfigs\.debug/,
      "$1signingConfig lcjSigningFile.exists() ? signingConfigs.release : signingConfigs.debug",
    );
    if (!src.includes("signingConfig lcjSigningFile.exists()")) throw new Error("withReleaseSigning: build.gradle layout changed");
    cfg.modResults.contents = src;
    return cfg;
  });
};
