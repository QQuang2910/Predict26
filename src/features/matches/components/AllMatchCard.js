import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import AppText from '../../../components/Typography/AppText';
import { COLORS, SIZES } from '../../../constants/theme';

const AllMatchCard = ({ match, onPress, index = 0 }) => {
  const [countdown, setCountdown] = useState('');

  // Tự động tính toán Countdown
  useEffect(() => {
    if (match.status !== 'upcoming') return;

    const calculateTime = () => {
      // Giả sử match.time format là "HH:mm DD/MM/YYYY"
      if (!match.time || match.time === 'TBD') return;
      
      const [timePart, datePart] = match.time.split(' ');
      if (!timePart || !datePart) return;

      const [hh, mm] = timePart.split(':');
      const [day, month, year] = datePart.split('/');
      
      const matchDate = new Date(year, month - 1, day, hh, mm);
      const now = new Date();
      
      const diffMs = matchDate - now;
      if (diffMs <= 0) {
        setCountdown('');
        return;
      }

      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const diffHrs = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

      if (diffDays > 1) {
        setCountdown(`In ${diffDays} days`);
      } else if (diffDays === 1) {
        setCountdown('Tomorrow');
      } else {
        setCountdown(`Starts in ${diffHrs}h ${diffMins}m`);
      }
    };

    calculateTime();
    // Cập nhật mỗi phút
    const interval = setInterval(calculateTime, 60000);
    return () => clearInterval(interval);
  }, [match.time, match.status]);

  // Xác định màu sắc Badge
  const getBadgeStyle = () => {
    switch (match.status) {
      case 'live':
        return { bg: 'rgba(239, 68, 68, 0.15)', text: '#ef4444', label: 'LIVE' };
      case 'finished':
        return { bg: 'rgba(148, 163, 184, 0.15)', text: '#94a3b8', label: 'FINISHED' };
      case 'upcoming':
      default:
        return { bg: 'rgba(56, 189, 248, 0.15)', text: '#38bdf8', label: 'UPCOMING' };
    }
  };

  const badge = getBadgeStyle();

  return (
    <Animated.View entering={FadeInUp.delay(index * 50).duration(400)}>
      <TouchableOpacity 
        style={styles.card} 
        onPress={onPress}
        activeOpacity={0.7}
      >
        {/* Header: Stage, Stadium, Badge */}
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            {match.stage && (
              <AppText variant="label" color={COLORS.textSecondary} style={{ marginBottom: 2 }}>
                {match.stage}
              </AppText>
            )}
            {match.stadium && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="location-outline" size={12} color={COLORS.textSecondary} />
                <AppText variant="label" color={COLORS.textSecondary} style={{ fontSize: 10 }}>
                  {match.stadium}
                </AppText>
              </View>
            )}
          </View>
          <View style={[styles.badge, { backgroundColor: badge.bg }]}>
            {match.status === 'live' && <View style={styles.liveDot} />}
            <AppText variant="label" color={badge.text} style={{ fontSize: 10, fontWeight: 'bold' }}>
              {badge.label}
            </AppText>
          </View>
        </View>

        {/* Body: Teams & Score/VS */}
        <View style={styles.cardBody}>
          {/* Home Team */}
          <View style={styles.teamContainer}>
            <Image source={{ uri: match.homeFlag }} style={styles.flag} />
            <AppText variant="body2" color={COLORS.text} numberOfLines={1} style={styles.teamName}>
              {match.homeTeam}
            </AppText>
          </View>

          {/* Center Info: Score or VS or Time */}
          <View style={styles.centerInfo}>
            {match.status === 'finished' || match.status === 'live' ? (
              <View style={styles.scoreContainer}>
                <AppText variant="h2" color={COLORS.primary}>{match.homeScore}</AppText>
                <AppText variant="body2" color={COLORS.textSecondary}> - </AppText>
                <AppText variant="h2" color={COLORS.primary}>{match.awayScore}</AppText>
              </View>
            ) : (
              <View style={styles.timeContainer}>
                <AppText variant="body1" color={COLORS.text} style={{ fontWeight: 'bold' }}>
                  {match.time?.split(' ')[0] || 'TBD'} {/* Only Time */}
                </AppText>
                <AppText variant="label" color={COLORS.textSecondary} style={{ fontSize: 10, marginTop: 2 }}>
                  {match.time?.split(' ')[1] || ''} {/* Only Date */}
                </AppText>
              </View>
            )}
          </View>

          {/* Away Team */}
          <View style={styles.teamContainer}>
            <Image source={{ uri: match.awayFlag }} style={styles.flag} />
            <AppText variant="body2" color={COLORS.text} numberOfLines={1} style={styles.teamName}>
              {match.awayTeam}
            </AppText>
          </View>
        </View>

        {/* Footer: Countdown */}
        {countdown ? (
          <View style={styles.cardFooter}>
            <MaterialIcons name="timer" size={14} color="#38bdf8" />
            <AppText variant="label" color="#38bdf8" style={{ fontSize: 11 }}>
              {countdown}
            </AppText>
          </View>
        ) : null}
      </TouchableOpacity>
    </Animated.View>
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
    marginBottom: 16,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ef4444',
  },
  cardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teamContainer: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  flag: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  teamName: {
    fontWeight: '500',
    textAlign: 'center',
  },
  centerInfo: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  timeContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(51, 65, 85, 0.3)',
  }
});

export default AllMatchCard;
