import React, { useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { BlurView } from 'expo-blur';
import { Animated } from 'react-native';
import AppText from '../../../components/Typography/AppText';
import { COLORS, SIZES, FONTS } from '../../../constants/theme';

const TrendingMatchCard = ({ match, onPress }) => {
  // Animation for pulse effect (Live matches)
  const pulseOpacity = React.useRef(new Animated.Value(0.2)).current;
  
  // Animation for card scale on press
  const scale = React.useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (match.status === 'live') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseOpacity, {
            toValue: 0.8,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0.2,
            duration: 1000,
            useNativeDriver: true,
          })
        ])
      ).start();
    }
  }, [match.status]);

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      style={{ marginRight: SIZES.padding }}
    >
      <Animated.View style={[{ width: 280, transform: [{ scale }] }]}>
        <BlurView intensity={20} tint="dark" style={styles.card}>
          {/* Badge Live / Upcoming */}
          {match.status === 'live' ? (
            <View style={styles.liveBadge}>
              <Animated.View style={[styles.pulseDot, { opacity: pulseOpacity }]} />
              <AppText variant="label" style={styles.liveText}>LIVE {match.time}</AppText>
            </View>
          ) : (
            <View style={styles.upcomingBadge}>
              <AppText variant="label" style={styles.upcomingText}>{match.time}</AppText>
            </View>
          )}

          {/* Hot Info Bar */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, marginBottom: 5 }}>
            <View style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 }}>
              <AppText variant="label" color="#ef4444">🔥 Hot Match</AppText>
            </View>
          </View>

          {/* Teams and Score */}
          <View style={styles.matchInfoContainer}>
            {/* Home Team */}
            <View style={styles.teamContainer}>
              <View style={styles.flagContainer}>
                <Image source={{ uri: match.homeFlag }} style={styles.flag} />
              </View>
              <AppText variant="label" color={COLORS.text}>{match.homeTeam}</AppText>
            </View>

            {/* Score or VS */}
            <View style={styles.scoreContainer}>
              {match.status === 'live' ? (
                <>
                  <AppText variant="h2" color={COLORS.primary} style={styles.goldGlow}>
                    {match.homeScore} - {match.awayScore}
                  </AppText>
                  <AppText variant="label" color={COLORS.textSecondary} style={{ marginTop: 4 }}>SCORE</AppText>
                </>
              ) : (
                <>
                  <AppText variant="h3" color={COLORS.text}>VS</AppText>
                </>
              )}
            </View>

            {/* Away Team */}
            <View style={styles.teamContainer}>
              <View style={styles.flagContainer}>
                <Image source={{ uri: match.awayFlag }} style={styles.flag} />
              </View>
              <AppText variant="label" color={COLORS.text}>{match.awayTeam}</AppText>
            </View>
          </View>

          {/* Odds */}
          <View style={styles.oddsContainer}>
            <View style={styles.oddBox}>
              <AppText variant="label" color={COLORS.textSecondary}>1</AppText>
              <AppText variant="body1" color={COLORS.primary} style={{ fontWeight: 'bold' }}>
                {match.odds.home.toFixed(2)}
              </AppText>
            </View>
            <View style={styles.oddBox}>
              <AppText variant="label" color={COLORS.textSecondary}>X</AppText>
              <AppText variant="body1" color={COLORS.text} style={{ fontWeight: 'bold' }}>
                {match.odds.draw.toFixed(2)}
              </AppText>
            </View>
            <View style={styles.oddBox}>
              <AppText variant="label" color={COLORS.textSecondary}>2</AppText>
              <AppText variant="body1" color={COLORS.text} style={{ fontWeight: 'bold' }}>
                {match.odds.away.toFixed(2)}
              </AppText>
            </View>
          </View>
        </BlurView>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
    overflow: 'hidden',
  },
  liveBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderBottomLeftRadius: SIZES.radius,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 10,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
  },
  liveText: {
    color: '#003915',
    fontWeight: 'bold',
  },
  upcomingBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderBottomLeftRadius: SIZES.radius,
    zIndex: 10,
  },
  upcomingText: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  matchInfoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  teamContainer: {
    alignItems: 'center',
    gap: 8,
  },
  flagContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#171f33',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
    overflow: 'hidden',
  },
  flag: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  scoreContainer: {
    alignItems: 'center',
  },
  goldGlow: {
    textShadowColor: 'rgba(250, 204, 21, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  oddsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  oddBox: {
    flex: 1,
    backgroundColor: '#131b2e',
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
    borderRadius: SIZES.radius / 2,
    paddingVertical: 8,
    alignItems: 'center',
  }
});

export default TrendingMatchCard;
