import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator, TextInput, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons, FontAwesome5 } from '@expo/vector-icons';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';
import AppText from '../../../components/Typography/AppText';
import CustomButton from '../../../components/Button/CustomButton';
import { COLORS, SIZES } from '../../../constants/theme';
import { useAuth } from '../../../context/AuthContext';
import { analyzeMatch, askGeminiQuestion } from '../../../services/aiService';
import { checkUserPrediction, submitPrediction, getUserStats, resolvePrediction } from '../../../services/predictionService';

const HorizontalBarChart = ({ winProbability, match }) => {
  return (
    <View style={{ width: '100%', paddingVertical: 10 }}>
      {/* Header labels */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
        <View>
          <AppText variant="h3" color={COLORS.text}>{match.homeTeam}</AppText>
          <AppText variant="h3" color={COLORS.primary}>{winProbability.home}%</AppText>
        </View>
        <View style={{ alignItems: 'center' }}>
          <AppText variant="h3" color={COLORS.text}>Hòa</AppText>
          <AppText variant="h3" color="#94a3b8">{winProbability.draw}%</AppText>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText variant="h3" color={COLORS.text}>{match.awayTeam}</AppText>
          <AppText variant="h3" color={COLORS.secondary}>{winProbability.away}%</AppText>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden' }}>
        <View style={{ width: `${winProbability.home}%`, backgroundColor: COLORS.primary }} />
        <View style={{ width: `${winProbability.draw}%`, backgroundColor: '#94a3b8' }} />
        <View style={{ width: `${winProbability.away}%`, backgroundColor: COLORS.secondary }} />
      </View>
    </View>
  );
};

const MatchDetailScreen = ({ match }) => {
  const router = useRouter();
  const { user } = useAuth();
  
  const [aiData, setAiData] = useState(null);
  const [winProbability, setWinProbability] = useState(match?.winProbability || { home: 33, draw: 33, away: 34 });
  const [dynamicOdds, setDynamicOdds] = useState(match?.odds || { home: 2.0, draw: 3.0, away: 3.5 });
  const [loadingAi, setLoadingAi] = useState(true);
  
  const [showFullAnalysis, setShowFullAnalysis] = useState(false);

  const [existingPrediction, setExistingPrediction] = useState(null);
  const [checkingPrediction, setCheckingPrediction] = useState(true);
  
  const [selectedResult, setSelectedResult] = useState(''); // 'home', 'draw', 'away'
  const [betAmount, setBetAmount] = useState('100');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userCoins, setUserCoins] = useState(0);

  useEffect(() => {
    if (match) {
      setWinProbability(match.winProbability);
      const getAnalysis = async () => {
        setLoadingAi(true);
        const data = await analyzeMatch(match);
        if (data && data.predictedWinner) {
          const newProbs = {
            home: data.homeProbability,
            draw: data.drawProbability,
            away: data.awayProbability
          };
          setWinProbability(newProbs);
          
          // Tính toán tỷ lệ cược thực tế dựa trên xác suất (Có trừ hao 5% lợi nhuận nhà cái)
          const calcOdd = (prob) => (prob > 0 ? ((100 / prob) * 0.95).toFixed(2) : 1.01);
          setDynamicOdds({
            home: calcOdd(newProbs.home),
            draw: calcOdd(newProbs.draw),
            away: calcOdd(newProbs.away)
          });
          
          setAiData(data);
        } else {
          setAiData({ error: true });
        }
        setLoadingAi(false);
      };
      getAnalysis();
    }
  }, [match]);

  useEffect(() => {
    if (user && !user.isGuest && match) {
      const fetchUserData = async () => {
        setCheckingPrediction(true);
        try {
          const [pred, stats] = await Promise.all([
            checkUserPrediction(user.uid, match.id),
            getUserStats(user.uid)
          ]);
          setExistingPrediction(pred);
          setUserCoins(stats?.coins || 0);
        } catch (error) {
          console.error("Error fetching user bet stats", error);
        }
        setCheckingPrediction(false);
      };
      fetchUserData();
    } else {
      setCheckingPrediction(false);
    }
  }, [user, match]);


  const handleConfirmPrediction = async () => {
    if (!selectedResult) return alert('Vui lòng chọn đội để cược!');
    const amount = parseInt(betAmount);
    if (isNaN(amount) || amount <= 0) return alert('Số tiền cược không hợp lệ!');
    if (amount > userCoins) return alert('Tài khoản của bạn không đủ Coins!');

    setIsSubmitting(true);
    try {
      await submitPrediction(user.uid, match.id, selectedResult, amount);
      
      setExistingPrediction({
        predictedResult: selectedResult,
        betAmount: amount,
        status: 'pending'
      });
      setUserCoins(prev => prev - amount);

      if (Platform.OS === 'web') {
        alert('Chốt kèo thành công! Chúc bạn may mắn!');
        router.push('/(tabs)/profile');
      } else {
        Alert.alert('Thành công', 'Chốt kèo thành công! Chúc bạn may mắn!', [
          { text: 'Xem lịch sử', onPress: () => router.push('/(tabs)/profile') },
          { text: 'Ở lại', style: 'cancel' }
        ]);
      }
    } catch (error) {
      alert('Lỗi: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulateEnd = async () => {
    try {
      setIsSubmitting(true);
      
      // Random kết quả với tỉ lệ ĐỀU NHAU (mỗi cửa 33.33%)
      const rand = Math.random() * 100;
      let actualResult = '';
      if (rand < 33.33) {
        actualResult = 'home';
      } else if (rand < 66.66) {
        actualResult = 'draw';
      } else {
        actualResult = 'away';
      }

      const isCorrect = (existingPrediction.predictedResult === actualResult);
      const oddsMultiplier = dynamicOdds[existingPrediction.predictedResult];
      
      await resolvePrediction(user.uid, existingPrediction.id, isCorrect, oddsMultiplier);
      
      if (isCorrect) {
        alert(`🎉 WIN! Kết quả trận đấu là ${actualResult.toUpperCase()}. Bạn ĐÃ ĐOÁN TRÚNG và nhận x${oddsMultiplier} tiền cược!`);
      } else {
        alert(`💔 LOST! Kết quả trận đấu là ${actualResult.toUpperCase()}. Bạn ĐÃ ĐOÁN SAI và mất trắng tiền cược!`);
      }
      router.push('/(tabs)/profile');
    } catch (error) {
      alert('Lỗi: ' + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!match) return <View style={styles.container} />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <AppText variant="h3" color={COLORS.text}>Match Details</AppText>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Match Header Info */}
        <Animated.View entering={FadeInUp.delay(100)} style={styles.matchHeader}>
          <AppText variant="label" color={COLORS.primary} style={{ marginBottom: 20 }}>
            {match.status === 'live' ? `LIVE • ${match.time}` : match.time}
            {match.stage && ` • ${match.stage}`}
          </AppText>
          
          <View style={styles.teamsRow}>
            <View style={styles.team}>
              <Image source={{ uri: match.homeFlag }} style={styles.flagLarge} />
              <AppText variant="h3" color={COLORS.text} style={{ marginTop: 10 }}>{match.homeTeam}</AppText>
            </View>
            
            <View style={styles.scoreContainer}>
              {match.status === 'live' ? (
                <AppText variant="h1" color={COLORS.primary} style={styles.goldGlow}>
                  {match.homeScore} - {match.awayScore}
                </AppText>
              ) : (
                <AppText variant="h1" color={COLORS.text}>VS</AppText>
              )}
            </View>

            <View style={styles.team}>
              <Image source={{ uri: match.awayFlag }} style={styles.flagLarge} />
              <AppText variant="h3" color={COLORS.text} style={{ marginTop: 10 }}>{match.awayTeam}</AppText>
            </View>
          </View>
        </Animated.View>

        {loadingAi ? (
          <View style={{ alignItems: 'center', padding: 40 }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <AppText variant="body2" color={COLORS.textSecondary} style={{ marginTop: 15 }}>Gemini is analyzing the match...</AppText>
          </View>
        ) : aiData && !aiData.error ? (
          <View style={{ paddingHorizontal: SIZES.padding }}>
            
            {/* Card 1 & 2: Prediction & Recommended Bet */}
            <Animated.View entering={FadeInUp.delay(200)} style={{ flexDirection: 'row', gap: 10, marginBottom: 15 }}>
              <View style={[styles.card, { flex: 1 }]}>
                <AppText variant="label" color={COLORS.textSecondary}>AI Prediction</AppText>
                <AppText variant="h2" color={COLORS.primary} style={{ marginTop: 5 }}>{aiData.predictedWinner}</AppText>
                <View style={styles.badgeRow}>
                  <MaterialIcons name="analytics" size={14} color={COLORS.textSecondary} />
                  <AppText variant="label" color={COLORS.textSecondary}>Confidence {aiData.confidence}%</AppText>
                </View>
              </View>

              <View style={[styles.card, { flex: 1 }]}>
                <AppText variant="label" color={COLORS.textSecondary}>Recommended Bet</AppText>
                <AppText variant="h3" color={COLORS.secondary} style={{ marginTop: 5 }}>{aiData.recommendedBet}</AppText>
                <View style={styles.badgeRow}>
                  <MaterialIcons name="warning" size={14} color={aiData.riskLevel?.includes('High') ? '#ef4444' : COLORS.primary} />
                  <AppText variant="label" color={aiData.riskLevel?.includes('High') ? '#ef4444' : COLORS.textSecondary}>
                    Risk: {aiData.riskLevel}
                  </AppText>
                </View>
              </View>
            </Animated.View>

            {/* Card 3: Win Probability */}
            <Animated.View entering={FadeInUp.delay(300)} style={[styles.card, { marginBottom: 15 }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <AppText variant="h3" color={COLORS.text}>Win Probability</AppText>
                <View style={{ backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                  <AppText variant="label" color={COLORS.textSecondary}>Risk: {aiData.riskLevel}</AppText>
                </View>
              </View>
              <HorizontalBarChart winProbability={winProbability} match={match} />
            </Animated.View>

            {/* Card 4: Quick Summary */}
            <Animated.View entering={FadeInUp.delay(400)} style={[styles.card, { marginBottom: 15 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <FontAwesome5 name="bolt" size={16} color={COLORS.primary} />
                <AppText variant="h3" color={COLORS.text}>Quick Summary</AppText>
              </View>
              {aiData.summary && aiData.summary.map((point, i) => (
                <View key={i} style={styles.bulletItem}>
                  <MaterialIcons name="check-circle" size={16} color={COLORS.primary} style={{ marginTop: 2 }} />
                  <AppText variant="body2" color={COLORS.text} style={{ flex: 1, lineHeight: 22 }}>
                    {point}
                  </AppText>
                </View>
              ))}
            </Animated.View>

            {/* Card 9: Full Gemini Analysis */}
            <Animated.View entering={FadeInUp.delay(500)} layout={Layout} style={[styles.card, { marginBottom: 15 }]}>
              <TouchableOpacity 
                activeOpacity={0.7}
                onPress={() => setShowFullAnalysis(!showFullAnalysis)} 
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <FontAwesome5 name="robot" size={16} color={COLORS.secondary} />
                  <AppText variant="h3" color={COLORS.text}>Full AI Analysis</AppText>
                </View>
                <MaterialIcons name={showFullAnalysis ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
              
              {showFullAnalysis && (
                <Animated.View entering={FadeInUp} style={{ marginTop: 15 }}>
                  <AppText variant="body2" color={COLORS.textSecondary} style={{ lineHeight: 24 }}>
                    {aiData.fullAnalysis}
                  </AppText>
                </Animated.View>
              )}
            </Animated.View>



          </View>
        ) : (
          <View style={{ alignItems: 'center', padding: 40 }}>
            <MaterialIcons name="error-outline" size={40} color="#ef4444" />
            <AppText variant="body2" color={COLORS.textSecondary} style={{ marginTop: 10 }}>Không thể tải phân tích AI</AppText>
          </View>
        )}

        {/* Prediction Form */}
        <View style={styles.predictionSection}>
          {user && !user.isGuest ? (
            checkingPrediction ? (
              <ActivityIndicator size="small" color={COLORS.primary} style={{ padding: 20 }} />
            ) : existingPrediction ? (
              <View>
                <AppText variant="h3" color={COLORS.primary} style={{ marginBottom: 16 }}>Your Prediction</AppText>
                <View style={[styles.card, { backgroundColor: 'rgba(30, 41, 59, 0.5)', borderWidth: 0 }]}>
                  <AppText variant="body1">
                    You predicted: <AppText variant="h3" color={COLORS.primary} style={{ textTransform: 'uppercase' }}>{existingPrediction.predictedResult}</AppText>
                  </AppText>
                  <AppText variant="body2" color={COLORS.textSecondary} style={{ marginTop: 8 }}>
                    Bet Amount: {existingPrediction.betAmount} Coins
                  </AppText>
                  <AppText variant="caption" color={COLORS.secondary} style={{ marginTop: 4, textTransform: 'capitalize' }}>
                    Status: {existingPrediction.status}
                  </AppText>
                </View>

                {/* NÚT GIẢ LẬP KẾT QUẢ CHO DEVELOPER */}
                {existingPrediction.status === 'pending' && (
                  <TouchableOpacity 
                    style={{ marginTop: 20, padding: 14, backgroundColor: 'rgba(59, 130, 246, 0.1)', borderWidth: 1, borderColor: '#3b82f6', borderRadius: SIZES.radius, alignItems: 'center' }}
                    onPress={handleSimulateEnd}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color="#3b82f6" />
                    ) : (
                      <AppText variant="body2" color="#3b82f6" style={{ fontWeight: 'bold' }}>🎲 [DEV] Giả lập Kết Quả (Random)</AppText>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            ) : match.status === 'upcoming' ? (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <AppText variant="h3" color={COLORS.text}>Place Your Bet</AppText>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <AppText variant="body2" color={COLORS.textSecondary}>Balance: </AppText>
                    <AppText variant="h3" color="#facc15">{userCoins}</AppText>
                    <MaterialIcons name="monetization-on" size={14} color="#facc15" style={{ marginLeft: 4 }} />
                  </View>
                </View>
                <View style={styles.betButtons}>
                  <TouchableOpacity 
                    style={[styles.betBtn, selectedResult === 'home' && styles.selectedBetBtn]}
                    onPress={() => setSelectedResult('home')}
                  >
                    <AppText variant="caption" color={selectedResult === 'home' ? COLORS.primary : COLORS.textSecondary} numberOfLines={1}>{match.homeTeam}</AppText>
                    <AppText variant="label" color={selectedResult === 'home' ? COLORS.primary : COLORS.text} style={{ marginTop: 4 }}>1 ({dynamicOdds.home})</AppText>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.betBtn, selectedResult === 'draw' && styles.selectedBetBtn]}
                    onPress={() => setSelectedResult('draw')}
                  >
                    <AppText variant="caption" color={selectedResult === 'draw' ? COLORS.primary : COLORS.textSecondary}>Hòa</AppText>
                    <AppText variant="label" color={selectedResult === 'draw' ? COLORS.primary : COLORS.text} style={{ marginTop: 4 }}>X ({dynamicOdds.draw})</AppText>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.betBtn, selectedResult === 'away' && styles.selectedBetBtn]}
                    onPress={() => setSelectedResult('away')}
                  >
                    <AppText variant="caption" color={selectedResult === 'away' ? COLORS.primary : COLORS.textSecondary} numberOfLines={1}>{match.awayTeam}</AppText>
                    <AppText variant="label" color={selectedResult === 'away' ? COLORS.primary : COLORS.text} style={{ marginTop: 4 }}>2 ({dynamicOdds.away})</AppText>
                  </TouchableOpacity>
                </View>

                <View style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <AppText variant="body2" color={COLORS.textSecondary}>Bet Amount:</AppText>
                  <TextInput 
                    style={styles.betInput}
                    keyboardType="number-pad"
                    value={betAmount}
                    onChangeText={setBetAmount}
                  />
                  <MaterialIcons name="monetization-on" size={20} color="#facc15" />
                </View>

                <CustomButton 
                  title={isSubmitting ? "Processing..." : "Confirm Prediction"} 
                  disabled={isSubmitting || !selectedResult}
                  style={{ marginTop: 20 }} 
                  onPress={handleConfirmPrediction} 
                />
              </>
            ) : (
              <AppText variant="body1" color={COLORS.textSecondary} style={{ textAlign: 'center' }}>
                Predictions are closed for live/finished matches.
              </AppText>
            )
          ) : (
            <View style={{ alignItems: 'center' }}>
              <AppText variant="body1" color={COLORS.textSecondary} style={{ marginBottom: 16 }}>
                You must login to place a bet.
              </AppText>
              <CustomButton title="Login Now" onPress={() => router.push('/(auth)/login')} style={{ width: '100%' }} />
            </View>
          )}
        </View>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 60, paddingBottom: 20, paddingHorizontal: SIZES.padding,
    backgroundColor: '#171f33'
  },
  backBtn: { padding: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)' },
  scrollContent: { paddingBottom: 50 },
  matchHeader: {
    alignItems: 'center', padding: SIZES.padding, backgroundColor: '#171f33',
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30,
    marginBottom: 20
  },
  teamsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  team: { alignItems: 'center', flex: 1 },
  flagLarge: { width: 80, height: 80, borderRadius: 40, resizeMode: 'cover', borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' },
  scoreContainer: { alignItems: 'center', flex: 1 },
  goldGlow: { textShadowColor: 'rgba(250, 204, 21, 0.6)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },
  
  card: {
    backgroundColor: '#1E293B',
    borderRadius: SIZES.radius,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  bulletItem: { flexDirection: 'row', gap: 10, marginBottom: 8, alignItems: 'flex-start' },
  
  chatCard: {
    backgroundColor: '#131b2e',
    borderColor: COLORS.primary,
    borderWidth: 1,
    marginBottom: 30,
  },
  chatResponseBox: {
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: SIZES.radius,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)'
  },
  chatInputContainer: { flexDirection: 'row', gap: 10 },
  chatInput: {
    flex: 1,
    backgroundColor: '#1e293b',
    color: COLORS.text,
    paddingHorizontal: 16,
    borderRadius: 20,
    height: 44,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center'
  },

  predictionSection: { padding: SIZES.padding, backgroundColor: '#1E293B', marginHorizontal: SIZES.padding, borderRadius: SIZES.radius },
  betButtons: { flexDirection: 'row', gap: 10 },
  betBtn: { flex: 1, padding: 15, backgroundColor: '#2d3449', borderRadius: SIZES.radius, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  recommendedBetBtn: { borderColor: COLORS.primary, backgroundColor: 'rgba(250, 204, 21, 0.1)' },
  selectedBetBtn: { borderColor: COLORS.primary, borderWidth: 2, backgroundColor: 'rgba(250, 204, 21, 0.2)' },
  betInput: {
    flex: 1,
    height: 44,
    backgroundColor: '#131b2e',
    borderRadius: SIZES.radius,
    color: COLORS.text,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.5)',
    fontFamily: 'Inter-Bold',
    fontSize: 16
  }
});

export default MatchDetailScreen;
