// Some phones (MIUI, ColorOS, One UI…) repaint light apps dark on their own, which garbles our colours.
// The app is designed light-only (app.json userInterfaceStyle: "light"), so opt out of that.
const { withAndroidStyles, AndroidConfig } = require("expo/config-plugins");

module.exports = function withNoForceDark(config) {
  return withAndroidStyles(config, (cfg) => {
    const appTheme = AndroidConfig.Styles.getAppThemeGroup(cfg.modResults);
    if (!appTheme) throw new Error("withNoForceDark: AppTheme not found in styles.xml");
    cfg.modResults = AndroidConfig.Styles.assignStylesValue(cfg.modResults, {
      add: true,
      parent: appTheme,
      name: "android:forceDarkAllowed",
      value: "false",
    });
    return cfg;
  });
};
