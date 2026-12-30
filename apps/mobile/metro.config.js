const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");
const fs = require("fs");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);
config.watchFolders = [monorepoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
];
config.resolver.unstable_enableSymlinks = true;
config.resolver.unstable_enablePackageExports = true;

// Support ESM ".js" relative imports inside @flexicredit/* workspace TypeScript sources
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.endsWith(".js") && moduleName.startsWith(".")) {
    const baseDir = path.dirname(context.originModulePath);
    const tsCandidate = path.resolve(baseDir, moduleName.replace(/\.js$/, ".ts"));
    const tsxCandidate = path.resolve(baseDir, moduleName.replace(/\.js$/, ".tsx"));
    if (fs.existsSync(tsCandidate)) {
      return { filePath: tsCandidate, type: "sourceFile" };
    }
    if (fs.existsSync(tsxCandidate)) {
      return { filePath: tsxCandidate, type: "sourceFile" };
    }
  }
  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
