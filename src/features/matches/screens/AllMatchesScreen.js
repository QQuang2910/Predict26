import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  View, 
  StyleSheet, 
  SectionList, 
  TouchableOpacity, 
  TextInput,
  RefreshControl,
  Modal,
  TouchableWithoutFeedback,
  ScrollView
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppText from '../../../components/Typography/AppText';
import { COLORS, SIZES } from '../../../constants/theme';
import { getPredictionsByDate } from '../../../services/apiService';
import AllMatchCard from '../components/AllMatchCard';
import AllMatchCardSkeleton from '../components/AllMatchCardSkeleton';

const FILTERS = ['All', 'Today', 'Upcoming', 'Live', 'Finished'];
const SORTS = [
  { id: 'time', label: 'Match Time' },
  { id: 'stage', label: 'Tournament Stage' },
  { id: 'name', label: 'Team Name' }
];

const EmptyState = () => (
  <View style={styles.emptyState}>
    <Ionicons name="calendar-outline" size={64} color={COLORS.textSecondary} style={{ marginBottom: 16 }} />
    <AppText variant="h3" color={COLORS.text} style={{ marginBottom: 8 }}>No matches found</AppText>
    <AppText variant="body2" color={COLORS.textSecondary}>Try changing your search or filters.</AppText>
  </View>
);

const AllMatchesScreen = () => {
  const router = useRouter();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // States for Search, Filter, Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [activeSort, setActiveSort] = useState('time');
  const [sortModalVisible, setSortModalVisible] = useState(false);

  const fetchMatches = async () => {
    try {
      const data = await getPredictionsByDate(); // Lấy tất cả trận
      setMatches(data || []);
    } catch (error) {
      console.error("Failed to load matches", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchMatches();
  }, []);

  const handleMatchPress = (id) => {
    router.push(`/match/${id}`);
  };

  // Logic Lọc & Sắp xếp dữ liệu
  const processedData = useMemo(() => {
    if (!matches.length) return [];

    // 1. Lọc theo Search Query (Team name or Match name)
    let filtered = matches.filter(match => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      const home = (match.homeTeam || '').toLowerCase();
      const away = (match.awayTeam || '').toLowerCase();
      return home.includes(q) || away.includes(q) || `${home} vs ${away}`.includes(q);
    });

    // 2. Lọc theo Filter Chip
    const todayStr = new Date().toISOString().split('T')[0];
    filtered = filtered.filter(match => {
      switch (activeFilter) {
        case 'Live': return match.status === 'live';
        case 'Upcoming': return match.status === 'upcoming';
        case 'Finished': return match.status === 'finished';
        case 'Today': 
          // Match time format: HH:mm DD/MM/YYYY
          if (!match.time || match.time === 'TBD') return false;
          const [, datePart] = match.time.split(' ');
          if (!datePart) return false;
          const [d, m, y] = datePart.split('/');
          const matchDateStr = `${y}-${m}-${d}`;
          return matchDateStr === todayStr;
        case 'All':
        default:
          return true;
      }
    });

    // 3. Sắp xếp (Sort)
    filtered.sort((a, b) => {
      if (activeSort === 'name') {
        return a.homeTeam.localeCompare(b.homeTeam);
      } else if (activeSort === 'stage') {
        return (a.stage || '').localeCompare(b.stage || '');
      } else {
        // Mặc định sort theo Time
        if (!a.time || a.time === 'TBD') return 1;
        if (!b.time || b.time === 'TBD') return -1;
        const [tA, dA] = a.time.split(' ');
        const [tB, dB] = b.time.split(' ');
        const dateA = new Date(`${dA.split('/').reverse().join('-')}T${tA}`);
        const dateB = new Date(`${dB.split('/').reverse().join('-')}T${tB}`);
        return dateA - dateB;
      }
    });

    // 4. Gom nhóm theo Stage (Group Matches)
    const grouped = filtered.reduce((acc, match) => {
      const stage = match.stage || 'Unknown Stage';
      if (!acc[stage]) {
        acc[stage] = [];
      }
      acc[stage].push(match);
      return acc;
    }, {});

    // Chuyển object sang array dùng cho SectionList
    const sections = Object.keys(grouped).map(key => ({
      title: key,
      data: grouped[key]
    }));

    return sections;
  }, [matches, searchQuery, activeFilter, activeSort]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <AppText variant="h1" color={COLORS.text}>All Matches</AppText>
        <AppText variant="body2" color={COLORS.textSecondary}>Browse all FIFA World Cup 2026 matches.</AppText>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={COLORS.textSecondary} style={styles.searchIcon} />
        <TextInput 
          style={styles.searchInput}
          placeholder="Search by team name..."
          placeholderTextColor={COLORS.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filters & Sort */}
      <View style={styles.filterSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterContainer}>
          {FILTERS.map(filter => (
            <TouchableOpacity 
              key={filter} 
              style={[styles.filterChip, activeFilter === filter && styles.filterChipActive]}
              onPress={() => setActiveFilter(filter)}
            >
              <AppText variant="label" color={activeFilter === filter ? '#000' : COLORS.text}>
                {filter}
              </AppText>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <TouchableOpacity style={styles.sortButton} onPress={() => setSortModalVisible(true)}>
          <MaterialIcons name="sort" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <Animated.View entering={FadeIn.duration(400)} style={{ flex: 1 }}>
        {loading ? (
          <View style={{ paddingHorizontal: SIZES.padding, paddingTop: 16 }}>
            <AllMatchCardSkeleton />
            <AllMatchCardSkeleton />
            <AllMatchCardSkeleton />
          </View>
        ) : processedData.length === 0 ? (
          <EmptyState />
        ) : (
          <SectionList
            sections={processedData}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            stickySectionHeadersEnabled={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
            }
            renderSectionHeader={({ section: { title } }) => (
              <View style={styles.sectionHeader}>
                <AppText variant="h3" color={COLORS.text}>{title}</AppText>
              </View>
            )}
            renderItem={({ item, index }) => (
              <AllMatchCard match={item} index={index % 10} onPress={() => handleMatchPress(item.id)} />
            )}
          />
        )}
      </Animated.View>

      {/* Sort Modal (Bottom Sheet style) */}
      <Modal visible={sortModalVisible} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setSortModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.bottomSheet}>
                <View style={styles.sheetHeader}>
                  <AppText variant="h3" color={COLORS.text}>Sort By</AppText>
                  <TouchableOpacity onPress={() => setSortModalVisible(false)}>
                    <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>
                {SORTS.map(sort => (
                  <TouchableOpacity 
                    key={sort.id} 
                    style={styles.sortOption}
                    onPress={() => {
                      setActiveSort(sort.id);
                      setSortModalVisible(false);
                    }}
                  >
                    <AppText variant="body1" color={activeSort === sort.id ? COLORS.primary : COLORS.text}>
                      {sort.label}
                    </AppText>
                    {activeSort === sort.id && (
                      <Ionicons name="checkmark" size={20} color={COLORS.primary} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SIZES.padding,
    paddingTop: 16,
    paddingBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    marginHorizontal: SIZES.padding,
    borderRadius: SIZES.radius,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  filterSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    marginBottom: 16,
    gap: 12,
  },
  filterContainer: {
    gap: 8,
    paddingRight: 20, // Extra padding at the end of scroll
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  sortButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  listContent: {
    paddingHorizontal: SIZES.padding,
    paddingBottom: 100, // Safe padding for bottom nav
  },
  sectionHeader: {
    paddingVertical: 12,
    backgroundColor: COLORS.background, // Match background to prevent visual glitch on sticky
    marginTop: 8,
    marginBottom: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SIZES.padding,
    paddingBottom: 40, // Safe area
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
    borderBottomWidth: 0,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sortOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(51, 65, 85, 0.3)',
  }
});

export default AllMatchesScreen;
