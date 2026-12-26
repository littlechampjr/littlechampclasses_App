// The live class uses LiveKit's native WebRTC module, which has no browser build. In the web preview
// (`expo start --web`) it is swapped for a stand-in so every other screen still opens.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);
const webStub = path.resolve(__dirname, "src/live/livekitWebStub.tsx");
const defaultResolve = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === "web" && moduleName === "@livekit/react-native") return { type: "sourceFile", filePath: webStub };
  return (defaultResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
