import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AppText from '../../../components/Typography/AppText';
import { COLORS, SIZES } from '../../../constants/theme';

const UpcomingMatchRow = ({ match, onPress }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={styles.container}
    >
      <View style={styles.leftContent}>
        {/* Overlapping Flags */}
        <View style={styles.flagGroup}>
          <View style={[styles.flagWrapper, { zIndex: 2 }]}>
            <Image source={{ uri: match.homeFlag }} style={styles.flag} />
          </View>
          <View style={[styles.flagWrapper, { zIndex: 1, marginLeft: -12 }]}>
            <Image source={{ uri: match.awayFlag }} style={styles.flag} />
          </View>
        </View>

        {/* Match Info */}
        <View style={styles.infoGroup}>
          <AppText variant="body1" color={COLORS.text} style={{ fontWeight: '600' }}>
            {match.homeTeam} vs {match.awayTeam}
          </AppText>
          <AppText variant="body2" color={COLORS.textSecondary}>
            {match.time}
          </AppText>
          {(match.stage || match.stadium) && (
            <AppText variant="label" color="#64748b" style={{ marginTop: 2, fontSize: 11 }}>
              {[match.stage, match.stadium].filter(Boolean).join(' • ')}
            </AppText>
          )}
        </View>
      </View>

      {/* Action Button */}
      <View style={styles.rightContent}>
        {match.status === 'upcoming' ? (
          <View style={styles.predictBadge}>
            <AppText variant="label" color={COLORS.primary}>DỰ ĐOÁN</AppText>
          </View>
        ) : (
          <View style={[styles.predictBadge, { borderColor: 'rgba(148, 163, 184, 0.2)' }]}>
            <AppText variant="label" color={COLORS.textSecondary}>ĐÃ ĐÓNG</AppText>
          </View>
        )}
        <MaterialIcons name="chevron-right" size={24} color={COLORS.textSecondary} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#171f33',
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.3)',
    marginBottom: 12,
  },
  leftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  flagGroup: {
    flexDirection: 'row',
  },
  flagWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2d3449',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.background,
    overflow: 'hidden',
  },
  flag: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
  },
  infoGroup: {
    flex: 1,
  },
  rightContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  predictBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#2d3449',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.2)',
  }
});

export default UpcomingMatchRow;
