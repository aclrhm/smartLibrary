const {
  withDangerousMod,
} = require('@expo/config-plugins');

const fs = require('fs');
const path = require('path');

module.exports = function withGradleVersion(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const gradleFile = path.join(
        config.modRequest.platformProjectRoot,
        'gradle/wrapper/gradle-wrapper.properties'
      );

      let contents = fs.readFileSync(gradleFile, 'utf8');

      contents = contents.replace(
        /gradle-[0-9.]+-(all|bin)\.zip/,
        'gradle-8.14.9-bin.zip'
      );

      fs.writeFileSync(gradleFile, contents);

      return config;
    },
  ]);
};
