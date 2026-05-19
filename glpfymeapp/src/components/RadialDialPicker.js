import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  Dimensions,
} from 'react-native';
import Svg, { Path, Line, Circle } from 'react-native-svg';
import { COLORS, SPACING } from '../theme';

const { width: screenWidth } = Dimensions.get('window');
const DIAL_WIDTH = Math.min(screenWidth - 60, 300);
const DIAL_HEIGHT = 160;
const CENTER_X = DIAL_WIDTH / 2;
const CENTER_Y = 140;
const RADIUS = 110;

const RadialDialPicker = ({
  value,
  onChange,
  min = 30,
  max = 150,
  step = 0.5,
  unit = 'kg',
  color = COLORS.primary,
}) => {
  // Ensure we have a valid initial number
  const numericValue = typeof value === 'number' ? value : parseFloat(value) || min;

  // Calculate angle in radians (from Math.PI on the left to 0 on the right)
  const getAngleFromValue = (val) => {
    const percentage = (val - min) / (max - min);
    // percentage 0 maps to Math.PI (left), 1 maps to 0 (right)
    return Math.PI - percentage * Math.PI;
  };

  const angle = getAngleFromValue(numericValue);

  // Track touches relative to center
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt, gestureState) => {
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
      onPanResponderMove: (evt, gestureState) => {
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
      },
    })
  ).current;

  const handleTouch = (x, y) => {
    // Vector from center (CENTER_X, CENTER_Y) to touch point (x, y)
    const dx = x - CENTER_X;
    const dy = CENTER_Y - y; // Screen Y goes down, Cartesian Y goes up

    let touchAngle = Math.atan2(dy, dx);

    // Keep angle positive and clamped to semi-circle (0 to PI)
    if (touchAngle < 0) {
      touchAngle = dx >= 0 ? 0 : Math.PI;
    }

    // Map angle back to value range
    const percentage = (Math.PI - touchAngle) / Math.PI;
    let newValue = min + percentage * (max - min);

    // Snap to nearest step
    newValue = Math.round(newValue / step) * step;
    newValue = Math.max(min, Math.min(max, newValue));

    // Round to 2 decimal places to prevent JS floating point precision issues
    newValue = parseFloat(newValue.toFixed(2));

    onChange(newValue);
  };

  // Generate calibration marks (ticks) along the semi-circle
  const renderTicks = () => {
    const ticks = [];
    const totalTicks = 25; // 25 calibration ticks along the arc

    for (let i = 0; i <= totalTicks; i++) {
      const tickAngle = Math.PI - (i / totalTicks) * Math.PI;
      const cos = Math.cos(tickAngle);
      const sin = Math.sin(tickAngle);

      // Major ticks are longer
      const isMajor = i % 5 === 0;
      const tickLength = isMajor ? 12 : 6;

      const startX = CENTER_X + RADIUS * cos;
      const startY = CENTER_Y - RADIUS * sin;
      const endX = CENTER_X + (RADIUS - tickLength) * cos;
      const endY = CENTER_Y - (RADIUS - tickLength) * sin;

      ticks.push(
        <Line
          key={`tick-${i}`}
          x1={startX}
          y1={startY}
          x2={endX}
          y2={endY}
          stroke={isMajor ? COLORS.text : COLORS.textMuted}
          strokeWidth={isMajor ? 2 : 1}
          opacity={isMajor ? 0.7 : 0.4}
        />
      );
    }
    return ticks;
  };

  // Calculate coordinates of the active thumb pointer on the arc
  const thumbX = CENTER_X + RADIUS * Math.cos(angle);
  const thumbY = CENTER_Y - RADIUS * Math.sin(angle);

  // SVG Path for the semi-circle arc background
  const arcPath = `M ${CENTER_X - RADIUS} ${CENTER_Y} A ${RADIUS} ${RADIUS} 0 0 1 ${CENTER_X + RADIUS} ${CENTER_Y}`;

  return (
    <View style={styles.container}>
      <View {...panResponder.panHandlers} style={[styles.dialWrapper, { width: DIAL_WIDTH }]}>
        <Svg width={DIAL_WIDTH} height={DIAL_HEIGHT}>
          {/* Main Semi-Circle Arc track */}
          <Path
            d={arcPath}
            fill="none"
            stroke={COLORS.border}
            strokeWidth={6}
            strokeLinecap="round"
          />

          {/* Active colored Arc fill tracking selection */}
          <Path
            d={`M ${CENTER_X - RADIUS} ${CENTER_Y} A ${RADIUS} ${RADIUS} 0 0 1 ${thumbX} ${thumbY}`}
            fill="none"
            stroke={color}
            strokeWidth={6}
            strokeLinecap="round"
          />

          {/* Calibration Tick Ticks */}
          {renderTicks()}

          {/* Glowing Indicator Thumb needle */}
          <Circle
            cx={thumbX}
            cy={thumbY}
            r={10}
            fill={color}
            stroke="#fff"
            strokeWidth={3}
          />
        </Svg>

        {/* Selected Numerical Value display in center */}
        <View style={styles.valueDisplay}>
          <Text style={styles.valueText}>
            {numericValue.toString()}
          </Text>
          <Text style={styles.unitText}>{unit}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.lg,
  },
  dialWrapper: {
    height: DIAL_HEIGHT,
    alignItems: 'center',
    position: 'relative',
  },
  valueDisplay: {
    position: 'absolute',
    bottom: 20,
    alignItems: 'center',
  },
  valueText: {
    color: COLORS.text,
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -1,
  },
  unitText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: -2,
    letterSpacing: 1.5,
  },
});

export default RadialDialPicker;
