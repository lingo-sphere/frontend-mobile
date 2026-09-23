// Cấu hình Metro bundler tích hợp NativeWind v4 cho dự án frontend-mobile
const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')

const config = getDefaultConfig(__dirname)

module.exports = withNativeWind(config, { input: './global.css' })
