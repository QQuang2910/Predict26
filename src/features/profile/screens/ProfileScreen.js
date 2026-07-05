import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../context/AuthContext';
import { logoutUser } from '../../../api/authService';
import { getUserStats, getRecentPredictions } from '../../../services/predictionService';
import AppText from '../../../components/Typography/AppText';
import { COLORS, SIZES } from '../../../constants/theme';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { MaterialIcons, FontAwesome5 } from '@expo/vector-icons';

const AnimatedCard = ({ children, delay = 0, style }) => (
  <Animated.View entering={FadeInUp.delay(delay).duration(400)} style={[styles.card, style]}>
    {children}
  </Animated.View>
);

const ProfileScreen = () => {
  const router = useRouter();
  const { user, updateAuthState } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (user && user.uid) {
        try {
          const userStats = await getUserStats(user.uid, user.name, user.email);
          const recentPreds = await getRecentPredictions(user.uid, 5);
          setStats(userStats);
          setRecent(recentPreds);
        } catch (error) {
          console.error(error);
        }
      }
      setLoading(false);
    };
    
    fetchData();
  }, [user]);

  const handleLogout = async () => {
    const { success } = await logoutUser();
    if (success) {
      await updateAuthState();
      router.replace('/(tabs)');
    }
  };

  if (!user || user.isGuest) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <MaterialIcons name="account-circle" size={80} color={COLORS.textSecondary} style={{ opacity: 0.5, marginBottom: 20 }} />
        <AppText variant="h3" style={{ marginBottom: 10 }}>Guest User</AppText>
        <AppText variant="body2" color={COLORS.textSecondary} style={{ textAlign: 'center', paddingHorizontal: 40, marginBottom: 30 }}>
          Sign in to track your predictions, climb the leaderboard, and manage your account.
        </AppText>
        <TouchableOpacity 
          style={styles.loginButton} 
          onPress={() => router.push('/(auth)/login')}
        >
          <AppText variant="h3" color={COLORS.background}>Login / Register</AppText>
        </TouchableOpacity>
      </View>
    );
  }

  const renderHeader = () => {
    const displayName = user.name || user.email.split('@')[0];
    return (
      <Animated.View entering={FadeInUp.duration(400)} style={styles.header}>
        <View style={styles.avatarContainer}>
          <Image 
            source={{ uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=3b82f6&color=fff&size=100` }} 
            style={styles.avatar}
          />
        </View>
        <AppText variant="h2" style={{ marginTop: 12 }}>{displayName}</AppText>
        <AppText variant="body2" color={COLORS.textSecondary}>{user.email}</AppText>
      </Animated.View>
    );
  };

  const renderSummary = () => {
    const coins = stats?.coins ?? 0;
    const rank = stats?.rank ?? 'Unranked';
    
    return (
      <View style={styles.summaryContainer}>
        <AnimatedCard delay={100} style={styles.bentoCard}>
          <MaterialIcons name="monetization-on" size={24} color="#facc15" style={{ marginBottom: 8 }} />
          <AppText variant="label" color={COLORS.textSecondary}>Coins</AppText>
          <AppText variant="h2" color={COLORS.primary}>{coins.toLocaleString()}</AppText>
        </AnimatedCard>
        
        <AnimatedCard delay={200} style={styles.bentoCard}>
          <FontAwesome5 name="trophy" size={20} color="#60a5fa" style={{ marginBottom: 8 }} />
          <AppText variant="label" color={COLORS.textSecondary}>Current Rank</AppText>
          <AppText variant="h2" color={COLORS.text}>{rank}</AppText>
        </AnimatedCard>
      </View>
    );
  };

  const renderPredictionStats = () => {
    const total = stats?.totalPredictions || 0;
    const correct = stats?.correctPredictions || 0;
    const wrong = stats?.wrongPredictions || 0;
    const accuracy = stats?.accuracy || 0;

    return (
      <AnimatedCard delay={300}>
        <AppText variant="h3" style={{ marginBottom: 16 }}>Prediction Statistics</AppText>
        
        {total === 0 ? (
          <View style={styles.emptyState}>
            <AppText variant="body2" color={COLORS.textSecondary}>No predictions yet.</AppText>
          </View>
        ) : (
          <View>
            <View style={styles.statRow}>
              <AppText variant="body1">Total Predictions</AppText>
              <AppText variant="h3">{total}</AppText>
            </View>
            <View style={styles.statRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="check-circle" size={16} color="#22c55e" style={{ marginRight: 8 }} />
                <AppText variant="body1">Correct</AppText>
              </View>
              <AppText variant="h3" color="#22c55e">{correct}</AppText>
            </View>
            <View style={styles.statRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="cancel" size={16} color="#ef4444" style={{ marginRight: 8 }} />
                <AppText variant="body1">Wrong</AppText>
              </View>
              <AppText variant="h3" color="#ef4444">{wrong}</AppText>
            </View>
            
            <View style={{ marginTop: 20 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <AppText variant="label" color={COLORS.textSecondary}>Accuracy</AppText>
                <AppText variant="label" color={COLORS.primary} style={{ fontWeight: 'bold' }}>{accuracy}%</AppText>
              </View>
              {/* Progress Bar */}
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${accuracy}%` }]} />
              </View>
            </View>
          </View>
        )}
      </AnimatedCard>
    );
  };

  const renderRecentPredictions = () => {
    return (
      <AnimatedCard delay={400}>
        <AppText variant="h3" style={{ marginBottom: 16 }}>Recent Predictions</AppText>
        
        {recent.length === 0 ? (
          <View style={styles.emptyState}>
            <AppText variant="body2" color={COLORS.textSecondary}>No recent predictions.</AppText>
          </View>
        ) : (
          recent.map((item, index) => {
            const isCorrect = item.status === 'correct' || item.status === 'won';
            const isPending = item.status === 'pending';
            const iconName = isPending ? "schedule" : (isCorrect ? "check-circle" : "cancel");
            const iconColor = isPending ? COLORS.textSecondary : (isCorrect ? "#22c55e" : "#ef4444");

            return (
              <TouchableOpacity 
                key={item.id} 
                style={[styles.listTile, index === recent.length - 1 && { borderBottomWidth: 0 }]}
                onPress={() => router.push(`/match/${item.matchId}`)}
              >
                <View style={{ flex: 1 }}>
                  <AppText variant="body1" style={{ fontWeight: '600' }}>Match #{item.matchId.length > 5 ? item.matchId.slice(-5) : item.matchId}</AppText>
                  <AppText variant="caption" color={COLORS.textSecondary} style={{ marginTop: 4 }}>
                    Predicted: <AppText variant="caption" color={COLORS.text} style={{ textTransform: 'uppercase', fontWeight: 'bold' }}>{item.predictedResult}</AppText> | Bet: <AppText variant="caption" color="#facc15" style={{ fontWeight: 'bold' }}>{item.betAmount} Coins</AppText>
                  </AppText>
                </View>
                <View style={{ alignItems: 'flex-end', flexDirection: 'row', gap: 12 }}>
                  <View style={{ alignItems: 'flex-end' }}>
                    <MaterialIcons name={iconName} size={20} color={iconColor} />
                    <AppText variant="caption" color={iconColor} style={{ marginTop: 4, textTransform: 'capitalize' }}>
                      {item.status}
                    </AppText>
                  </View>
                  <MaterialIcons name="chevron-right" size={24} color={COLORS.textSecondary} style={{ alignSelf: 'center' }} />
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </AnimatedCard>
    );
  };

  const renderAccountInfo = () => {
    return (
      <AnimatedCard delay={500}>
        <AppText variant="h3" style={{ marginBottom: 16 }}>Account Information</AppText>
        <View style={styles.listTile}>
          <AppText variant="body1" color={COLORS.textSecondary}>Email</AppText>
          <AppText variant="body1">{user.email}</AppText>
        </View>
        <View style={styles.listTile}>
          <AppText variant="body1" color={COLORS.textSecondary}>Role</AppText>
          <AppText variant="body1">User</AppText>
        </View>
        <View style={[styles.listTile, { borderBottomWidth: 0 }]}>
          <AppText variant="body1" color={COLORS.textSecondary}>Status</AppText>
          <View style={styles.statusBadge}>
            <AppText variant="caption" color="#22c55e" style={{ fontWeight: 'bold' }}>ACTIVE</AppText>
          </View>
        </View>
      </AnimatedCard>
    );
  };

  const renderSettings = () => {
    const items = [
      { id: 'about', icon: 'info', title: 'About Predict26' },
      { id: 'privacy', icon: 'privacy-tip', title: 'Privacy Policy' },
      { id: 'terms', icon: 'description', title: 'Terms of Service' },
    ];

    return (
      <AnimatedCard delay={600}>
        {items.map((item, index) => (
          <TouchableOpacity 
            key={item.id} 
            style={[styles.settingTile, index === items.length - 1 && { borderBottomWidth: 0 }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialIcons name={item.icon} size={20} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
              <AppText variant="body1">{item.title}</AppText>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        ))}
      </AnimatedCard>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {renderHeader()}
      {renderSummary()}
      {renderPredictionStats()}
      {renderRecentPredictions()}
      {renderAccountInfo()}
      {renderSettings()}

      {/* Logout Button */}
      <Animated.View entering={FadeInUp.delay(700).duration(400)}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <MaterialIcons name="logout" size={20} color="#ef4444" style={{ marginRight: 8 }} />
          <AppText variant="h3" color="#ef4444">Logout</AppText>
        </TouchableOpacity>
      </Animated.View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SIZES.padding,
    paddingTop: 60, // Safe area equivalent
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    marginBottom: SIZES.padding * 1.5,
  },
  avatarContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: 'rgba(51, 65, 85, 0.5)',
    padding: 2,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 45,
  },
  summaryContainer: {
    flexDirection: 'row',
    gap: SIZES.padding,
    marginBottom: SIZES.padding,
  },
  bentoCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 20,
    marginBottom: 0,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
    // Subtle shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(51, 65, 85, 0.5)',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: 'rgba(51, 65, 85, 0.5)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  listTile: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(51, 65, 85, 0.5)',
  },
  settingTile: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(51, 65, 85, 0.5)',
  },
  statusBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.5)',
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    marginTop: SIZES.padding,
  },
  loginButton: {
    paddingVertical: 14,
    paddingHorizontal: 40,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
  },
  emptyState: {
    paddingVertical: 20,
    alignItems: 'center',
  }
});

export default ProfileScreen;
