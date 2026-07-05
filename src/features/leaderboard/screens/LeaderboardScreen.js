import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, TextInput, ActivityIndicator, RefreshControl, ScrollView } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import { getLeaderboard } from '../../../services/predictionService';
import AppText from '../../../components/Typography/AppText';
import { COLORS, SIZES } from '../../../constants/theme';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import { MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

const AnimatedCard = ({ children, delay = 0, style }) => (
  <Animated.View entering={FadeInUp.delay(delay).duration(400)} style={[styles.card, style]}>
    {children}
  </Animated.View>
);

const SkeletonItem = () => (
  <View style={styles.skeletonContainer}>
    <View style={styles.skeletonAvatar} />
    <View style={{ flex: 1, marginLeft: 16 }}>
      <View style={styles.skeletonLine} />
      <View style={[styles.skeletonLine, { width: '50%', marginTop: 8 }]} />
    </View>
  </View>
);

const LeaderboardScreen = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastVisible, setLastVisible] = useState(null);

  const [activeTab, setActiveTab] = useState('Global');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('coins'); // coins, accuracy, predictions

  // Lazy load search (Debounce)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500); // Đợi 500ms sau khi ngừng gõ mới search
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const fetchLeaderboard = async (isLoadMore = false) => {
    if (isLoadMore && !lastVisible) return;

    if (isLoadMore) setLoadingMore(true);
    else if (!refreshing) setLoading(true);

    const result = await getLeaderboard(20, isLoadMore ? lastVisible : null, sortBy);

    if (isLoadMore) {
      setUsers(prev => [...prev, ...result.users]);
    } else {
      setUsers(result.users);
      setTotalPlayers(result.totalPlayers);
    }

    setLastVisible(result.lastVisible);

    setLoading(false);
    setRefreshing(false);
    setLoadingMore(false);
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [sortBy]); // Refetch when sort changes

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchLeaderboard(false);
  }, [sortBy]);

  const handleLoadMore = () => {
    if (!loadingMore && lastVisible) {
      fetchLeaderboard(true);
    }
  };

  const TABS = ['Global', 'Friends', 'Weekly', 'Monthly', 'All Time'];

  const currentUserRank = users.findIndex(u => u.id === user?.uid);
  const currentUserData = currentUserRank !== -1 ? users[currentUserRank] : null;

  const top3 = users.slice(0, 3);
  const remainingList = users.slice(3);

  const renderTabs = () => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsContainer} contentContainerStyle={{ paddingHorizontal: SIZES.padding }}>
      {TABS.map((tab) => (
        <TouchableOpacity
          key={tab}
          style={[styles.tab, activeTab === tab && styles.activeTab, tab !== 'Global' && { opacity: 0.5 }]}
          onPress={() => tab === 'Global' && setActiveTab(tab)}
        >
          <AppText variant="label" color={activeTab === tab ? COLORS.background : COLORS.text}>{tab}</AppText>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderStats = () => (
    <AnimatedCard delay={100} style={styles.statsContainer}>
      <View style={styles.statBox}>
        <AppText variant="h3" color={COLORS.primary}>{totalPlayers}</AppText>
        <AppText variant="caption" color={COLORS.textSecondary}>Total Players</AppText>
      </View>
      <View style={styles.statDivider} />
      <View style={styles.statBox}>
        <AppText variant="h3" color={COLORS.primary}>{users.reduce((acc, curr) => acc + curr.totalPredictions, 0)}+</AppText>
        <AppText variant="caption" color={COLORS.textSecondary}>Predictions</AppText>
      </View>
      <View style={styles.statDivider} />
      <View style={styles.statBox}>
        <AppText variant="h3" color={COLORS.primary}>{top3[0]?.accuracy || 0}%</AppText>
        <AppText variant="caption" color={COLORS.textSecondary}>Top Accuracy</AppText>
      </View>
    </AnimatedCard>
  );

  const renderCurrentUserCard = () => {
    if (!user || user.isGuest) return null;

    // If user is not in the fetched list yet, we might show a placeholder or skip.
    // Assuming they are fetched if they have played, else they might not be in DB.
    if (!currentUserData) return null;

    return (
      <AnimatedCard delay={200} style={[styles.currentUserCard, { borderColor: COLORS.primary }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.rankBadge}>
            <AppText variant="label" color={COLORS.background} style={{ fontWeight: 'bold' }}>#{currentUserRank + 1}</AppText>
          </View>
          <Image
            source={{ uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUserData.name)}&background=3b82f6&color=fff&size=50` }}
            style={styles.listAvatar}
          />
          <View style={{ flex: 1, marginLeft: 12 }}>

            <AppText variant="body2" color={COLORS.textSecondary}>{currentUserData.name}</AppText>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AppText variant="h3" color={COLORS.primary} style={{ marginRight: 4 }}>{currentUserData.coins}</AppText>
              <MaterialIcons name="monetization-on" size={16} color="#facc15" />
            </View>
            <AppText variant="caption" color={COLORS.textSecondary}>Accuracy: {currentUserData.accuracy}%</AppText>
          </View>
        </View>
      </AnimatedCard>
    );
  };

  const renderPodium = () => {
    if (top3.length === 0) return null;

    const PodiumItem = ({ data, rank, height, color, icon }) => {
      if (!data) return <View style={{ flex: 1 }} />;
      return (
        <View style={styles.podiumItemContainer}>
          <AppText style={{ fontSize: 24, marginBottom: 8 }}>{icon}</AppText>
          <Image
            source={{ uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(data.name)}&background=1e293b&color=fff&size=60` }}
            style={[styles.podiumAvatar, { borderColor: color }]}
          />
          <View style={[styles.podiumBar, { height, backgroundColor: color }]}>
            <AppText variant="label" color="#1E293B" style={{ fontWeight: 'bold', marginTop: 8 }}>#{rank}</AppText>
            <AppText variant="caption" color="#1E293B" numberOfLines={1} style={{ textAlign: 'center', marginTop: 4, paddingHorizontal: 4 }}>
              {data.name}
            </AppText>
            <View style={styles.podiumCoinBadge}>
              <MaterialIcons name="monetization-on" size={12} color="#facc15" style={{ marginRight: 2 }} />
              <AppText variant="caption" color={COLORS.text} style={{ fontSize: 10 }}>{data.coins}</AppText>
            </View>
          </View>
        </View>
      );
    };

    return (
      <Animated.View entering={FadeInUp.delay(300).duration(400)} style={styles.podiumContainer}>
        <PodiumItem data={top3[1]} rank={2} height={120} color="#94a3b8" icon="🥈" />
        <PodiumItem data={top3[0]} rank={1} height={160} color="#facc15" icon="🥇" />
        <PodiumItem data={top3[2]} rank={3} height={100} color="#b45309" icon="🥉" />
      </Animated.View>
    );
  };

  const renderSearchAndFilter = () => (
    <Animated.View entering={FadeInUp.delay(400).duration(400)} style={styles.searchContainer}>
      <View style={styles.searchBar}>
        <MaterialIcons name="search" size={20} color={COLORS.textSecondary} />
        <TextInput
          placeholder="Search player..."
          placeholderTextColor={COLORS.textSecondary}
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>
      <TouchableOpacity style={styles.filterButton} onPress={() => {
        // Simple toggle for now, in a real app this would open a menu
        setSortBy(prev => prev === 'coins' ? 'accuracy' : 'coins');
      }}>
        <MaterialIcons name="sort" size={20} color={COLORS.text} />
      </TouchableOpacity>
    </Animated.View>
  );

  const renderListItem = ({ item, index }) => {
    // Offset rank because top3 is removed from the remaining list
    const actualRank = index + 4;
    const isMe = item.id === user?.uid;

    // Filter by search query (sử dụng debouncedSearch để khỏi lag)
    if (debouncedSearch && !item.name.toLowerCase().includes(debouncedSearch.toLowerCase())) {
      return null;
    }

    return (
      <Animated.View entering={FadeIn.delay(index * 50).duration(300)}>
        <TouchableOpacity style={[styles.listItem, isMe && styles.meListItem]}>
          <AppText variant="h3" color={COLORS.textSecondary} style={{ width: 30, textAlign: 'center' }}>
            {actualRank}
          </AppText>
          <Image
            source={{ uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(item.name)}&background=3b82f6&color=fff&size=40` }}
            style={styles.listAvatarSmall}
          />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <AppText variant="body1" style={{ fontWeight: isMe ? 'bold' : 'normal' }}>
              {item.name} {isMe && '(You)'}
            </AppText>
            <AppText variant="caption" color={COLORS.textSecondary}>
              {item.totalPredictions} Predictions • {item.accuracy}% Acc
            </AppText>
          </View>
          <View style={{ alignItems: 'flex-end', flexDirection: 'row' }}>
            <AppText variant="body1" color={COLORS.primary} style={{ marginRight: 4, fontWeight: 'bold' }}>
              {item.coins}
            </AppText>
            <MaterialIcons name="monetization-on" size={16} color="#facc15" />
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderEmptyState = () => {
    return null;
  };

  const renderHeaderComponent = () => (
    <View style={{ paddingBottom: SIZES.padding }}>
      {renderTabs()}
      {renderStats()}
      {renderCurrentUserCard()}
      {renderPodium()}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AppText variant="h1" color={COLORS.primary}>Leaderboard</AppText>
        <AppText variant="body2" color={COLORS.textSecondary}>Compete with other predictors around the world.</AppText>
      </View>

      {/* Search Bar dời lên trên cùng và nằm ngoài FlatList để cố định */}
      {renderSearchAndFilter()}

      {loading && !refreshing ? (
        <View style={{ padding: SIZES.padding }}>
          <SkeletonItem /><SkeletonItem /><SkeletonItem />
        </View>
      ) : (
        <FlatList
          data={remainingList}
          keyExtractor={item => item.id}
          renderItem={renderListItem}
          ListHeaderComponent={renderHeaderComponent()} // Gọi hàm trực tiếp để tránh unmount
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={loadingMore ? <ActivityIndicator size="small" color={COLORS.primary} style={{ margin: 20 }} /> : null}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    paddingBottom: 100,
  },
  header: {
    paddingHorizontal: SIZES.padding,
    paddingTop: 60,
    marginBottom: SIZES.padding,
  },
  tabsContainer: {
    marginBottom: SIZES.padding,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeTab: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginHorizontal: SIZES.padding,
    marginBottom: SIZES.padding,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(51, 65, 85, 0.5)',
  },
  currentUserCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
  },
  rankBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  listAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 12,
  },
  podiumContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    height: 250,
    marginHorizontal: SIZES.padding,
    marginBottom: SIZES.padding,
  },
  podiumItemContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  podiumAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 3,
    marginBottom: -25,
    zIndex: 1,
    backgroundColor: '#1E293B',
  },
  podiumBar: {
    width: '100%',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    alignItems: 'center',
    paddingTop: 30,
  },
  podiumCoinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.padding,
    marginBottom: SIZES.padding,
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: SIZES.radius,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    marginLeft: 8,
    fontFamily: 'Inter-Regular',
  },
  filterButton: {
    width: 48,
    height: 48,
    backgroundColor: '#1E293B',
    borderRadius: SIZES.radius,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: SIZES.padding,
    backgroundColor: '#1E293B',
    marginHorizontal: SIZES.padding,
    marginBottom: 8,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  meListItem: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
  },
  listAvatarSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginLeft: 8,
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  skeletonContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#1E293B',
    marginHorizontal: SIZES.padding,
    marginBottom: 12,
    borderRadius: SIZES.radius,
    opacity: 0.5,
  },
  skeletonAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(51, 65, 85, 0.8)',
  },
  skeletonLine: {
    height: 12,
    backgroundColor: 'rgba(51, 65, 85, 0.8)',
    borderRadius: 6,
  }
});

export default LeaderboardScreen;
