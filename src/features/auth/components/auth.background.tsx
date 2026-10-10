// Thành phần hình nền hiệu ứng ánh sáng gradient khí quyển cho các màn hình xác thực
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, RadialGradient, Stop, Rect, Circle } from 'react-native-svg'

export function AuthBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="topGlow" cx="50%" cy="0%" r="65%">
            <Stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
            <Stop offset="50%" stopColor="#06b6d4" stopOpacity="0.08" />
            <Stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="bottomGlow" cx="80%" cy="100%" r="55%">
            <Stop offset="0%" stopColor="#10b981" stopOpacity="0.10" />
            <Stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#topGlow)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#bottomGlow)" />
        <Circle cx="85%" cy="80" r="140" fill="#10b981" fillOpacity="0.04" />
        <Circle cx="15%" cy="180" r="120" fill="#06b6d4" fillOpacity="0.03" />
      </Svg>
    </View>
  )
}
