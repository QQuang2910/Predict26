import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../context/AuthContext';
import { MaterialIcons } from '@expo/vector-icons';
import AppText from '../../../components/Typography/AppText';
import { COLORS, SIZES } from '../../../constants/theme';
import TrendingMatchCard from '../components/TrendingMatchCard';
import UpcomingMatchRow from '../components/UpcomingMatchRow';
import { getPredictionsByDate } from '../../../services/apiService';
import { getShortAnalysis } from '../../../services/aiService';
import { getUserStats } from '../../../services/predictionService';

const MatchesScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  const scrollViewRef = React.useRef(null);
  const upcomingLayoutY = React.useRef(0);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        const data = await getPredictionsByDate(today);
        setMatches(data || []);
      } catch (error) {
        console.error("Failed to load matches", error);
      } finally {
        setLoading(false);
      }
    };
    fetchMatches();
    
    // Tự động tải lại dữ liệu mỗi 60 giây
    const interval = setInterval(fetchMatches, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (user && !user.isGuest) {
      getUserStats(user.uid).then(data => setStats(data));
    }
  }, [user]);

  const handleMatchPress = (id) => {
    router.push(`/match/${id}`);
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <AppText variant="body2" color={COLORS.textSecondary} style={{ marginTop: 10 }}>Đang tải dữ liệu bóng đá...</AppText>
      </View>
    );
  }

  // Chỉ lấy các trận sắp diễn ra hoặc đang đá
  const trendingMatches = matches.filter(m => m.status === 'live' || m.status === 'upcoming').slice(0, 3);
  
  // Danh sách các trận sắp diễn ra còn lại
  const upcomingMatches = matches.filter(m => m.status === 'upcoming' && !trendingMatches.find(t => t.id === m.id));

  const handleSeeAll = () => {
    if (scrollViewRef.current && upcomingLayoutY.current) {
      scrollViewRef.current.scrollTo({ y: upcomingLayoutY.current, animated: true });
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <AppText variant="h2" color={COLORS.text}>Hello, {user && !user.isGuest ? (user.name || user.email.split('@')[0]) : 'Guest'}</AppText>
          <AppText variant="body2" color={COLORS.textSecondary}>Ready for today's predictions?</AppText>
        </View>
        {(!user || user.isGuest) ? (
          <TouchableOpacity 
            style={[styles.coinBadge, { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}
            onPress={() => router.push('/(auth)/login')}
          >
            <MaterialIcons name="card-giftcard" size={16} color={COLORS.background} />
            <AppText variant="label" color={COLORS.background} style={{ fontWeight: 'bold' }}>
              Login to get 1000 🪙
            </AppText>
          </TouchableOpacity>
        ) : (
          <View style={styles.coinBadge}>
            <MaterialIcons name="monetization-on" size={16} color={COLORS.primary} />
            <AppText variant="label" color={COLORS.primary} style={{ fontWeight: 'bold' }}>
              {stats?.coins ?? 1000} Coins
            </AppText>
          </View>
        )}
      </View>

      <ScrollView ref={scrollViewRef} style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* Trending Section (Horizontal) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="h3" color={COLORS.text}>Trending Matches</AppText>
            <TouchableOpacity onPress={handleSeeAll}>
              <AppText variant="label" color={COLORS.primary}>SEE ALL</AppText>
            </TouchableOpacity>
          </View>
          <FlatList
            data={trendingMatches}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: SIZES.padding }}
            renderItem={({ item }) => (
              <TrendingMatchCard 
                match={item} 
                onPress={() => handleMatchPress(item.id)} 
              />
            )}
          />
        </View>

        {/* Upcoming Section (Vertical) */}
        <View 
          style={[styles.section, { paddingHorizontal: SIZES.padding }]}
          onLayout={(event) => { upcomingLayoutY.current = event.nativeEvent.layout.y; }}
        >
          <View style={styles.sectionHeader}>
            <AppText variant="h3" color={COLORS.text}>Upcoming Matches</AppText>
            <MaterialIcons name="filter-list" size={24} color={COLORS.textSecondary} />
          </View>
          {upcomingMatches.map((match) => (
            <UpcomingMatchRow key={match.id} match={match} onPress={() => handleMatchPress(match.id)} />
          ))}
        </View>

        {/* Bento Box: Ranking */}
        {user && !user.isGuest && (
          <View style={[styles.section, { paddingHorizontal: SIZES.padding }]}>
            <AppText variant="h3" color={COLORS.text} style={{ marginBottom: 16 }}>Your Ranking</AppText>
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <View style={styles.bentoCard}>
                <AppText variant="label" color={COLORS.textSecondary}>CURRENT RANK</AppText>
                <AppText variant="h1" color={COLORS.primary}>#{stats?.rank ?? '?'}</AppText>
              </View>
              <View style={styles.bentoCard}>
                <AppText variant="label" color={COLORS.textSecondary}>ACCURACY</AppText>
                <AppText variant="h1" color={COLORS.text}>{stats?.accuracy ?? 0}%</AppText>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(51, 65, 85, 0.5)',
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1E293B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.3)',
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    marginBottom: 16,
  },
  bentoCard: {
    flex: 1,
    backgroundColor: '#1E293B',
    padding: 20,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
    justifyContent: 'center',
  }
});

export default MatchesScreen;
