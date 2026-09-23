// Cấu hình Babel tích hợp NativeWind v4 cho ứng dụng di động Expo
module.exports = function (api) {
  api.cache(true)
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  }
}
