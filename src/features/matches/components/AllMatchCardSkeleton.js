import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming, withSequence } from 'react-native-reanimated';
import { SIZES } from '../../../constants/theme';

const SkeletonBlock = ({ width, height, borderRadius = 4, style }) => {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 800 }),
        withTiming(0.3, { duration: 800 })
      ),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#334155',
        },
        animatedStyle,
        style,
      ]}
    />
  );
};

const AllMatchCardSkeleton = () => {
  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <View>
          <SkeletonBlock width={100} height={14} style={{ marginBottom: 6 }} />
          <SkeletonBlock width={80} height={12} />
        </View>
        <SkeletonBlock width={60} height={20} borderRadius={6} />
      </View>

      {/* Body */}
      <View style={styles.cardBody}>
        {/* Home */}
        <View style={styles.teamContainer}>
          <SkeletonBlock width={40} height={40} borderRadius={20} style={{ marginBottom: 8 }} />
          <SkeletonBlock width={70} height={14} />
        </View>

        {/* Center */}
        <View style={styles.centerInfo}>
          <SkeletonBlock width={60} height={30} borderRadius={8} />
        </View>

        {/* Away */}
        <View style={styles.teamContainer}>
          <SkeletonBlock width={40} height={40} borderRadius={20} style={{ marginBottom: 8 }} />
          <SkeletonBlock width={70} height={14} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1E293B',
    borderRadius: SIZES.radius,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  cardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teamContainer: {
    flex: 1,
    alignItems: 'center',
  },
  centerInfo: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default AllMatchCardSkeleton;
