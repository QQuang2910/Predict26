import { useLocalSearchParams } from 'expo-router';
import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import MatchDetailScreen from '../../src/features/matches/screens/MatchDetailScreen';
import { getGameById } from '../../src/services/apiService';
import { COLORS } from '../../src/constants/theme';

export default function MatchRoute() {
  const { id } = useLocalSearchParams();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMatch = async () => {
      setLoading(true);
      const data = await getGameById(id);
      setMatch(data);
      setLoading(false);
    };
    if (id) {
      fetchMatch();
    }
  }, [id]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // Nếu không tìm thấy trận đấu
  if (!match) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return <MatchDetailScreen match={match} />;
}
