import { collection, addDoc, updateDoc, doc, getDoc, runTransaction, query, where, orderBy, limit, getDocs, startAfter, getCountFromServer } from 'firebase/firestore';
import { db } from '../api/firebaseConfig';

/**
 * Ghi nhận dự đoán của người dùng
 * @param {string} userId - ID người dùng
 * @param {string} matchId - ID trận đấu
 * @param {string} predictedResult - 'home', 'draw', hoặc 'away'
 * @param {number} betAmount - Số coin đặt cược
 */
export const submitPrediction = async (userId, matchId, predictedResult, betAmount) => {
  try {
    const userRef = doc(db, 'users', userId);

    await runTransaction(db, async (transaction) => {
      const userDoc = await transaction.get(userRef);
      
      let currentCoins = 1000; // Default if not exists
      if (userDoc.exists()) {
        currentCoins = userDoc.data().coins || 0;
      }

      if (currentCoins < betAmount) {
        throw new Error("Tài khoản của bạn không đủ Coins để chốt kèo!");
      }

      // Trừ coin (sử dụng set với merge: true để tự tạo doc nếu chưa có)
      transaction.set(userRef, { coins: currentCoins - betAmount }, { merge: true });

      // Lưu lịch sử cược vào sub-collection hoặc collection độc lập
      const predictionRef = doc(collection(db, 'predictions'));
      transaction.set(predictionRef, {
        userId,
        matchId,
        predictedResult,
        betAmount,
        status: 'pending', // pending, won, lost
        createdAt: new Date().toISOString()
      });
    });

    return true;
  } catch (error) {
    console.error("Error submitting prediction: ", error);
    throw error;
  }
};

/**
 * Hàm mô phỏng tính điểm sau khi trận đấu kết thúc (MOCK LUỒNG TRẢ THƯỞNG)
 */
export const resolvePrediction = async (userId, predictionId, isCorrect, oddsMultiplier) => {
  try {
    const userRef = doc(db, 'users', userId);
    const predRef = doc(db, 'predictions', predictionId);

    await runTransaction(db, async (transaction) => {
      const userDoc = await transaction.get(userRef);
      const predDoc = await transaction.get(predRef);

      if (!userDoc.exists() || !predDoc.exists()) {
        throw new Error("Dữ liệu không tồn tại!");
      }

      const userData = userDoc.data();
      const predData = predDoc.data();

      // Nếu đã xử lý rồi thì bỏ qua
      if (predData.status !== 'pending') {
        throw new Error("Vé cược này đã được xử lý!");
      }

      const betAmount = predData.betAmount || 0;
      let newCoins = userData.coins || 0;
      let correctCount = userData.correctPredictions || 0;
      let wrongCount = userData.wrongPredictions || 0;
      let totalCount = userData.totalPredictions || 0;
      
      let newStatus = 'lost';

      if (isCorrect) {
        newStatus = 'won';
        // Tính tiền thắng cược
        const winnings = Math.floor(betAmount * oddsMultiplier);
        newCoins += winnings;
        correctCount += 1;
      } else {
        newStatus = 'lost';
        // Tiền đã trừ lúc đặt rồi nên không trừ nữa
        wrongCount += 1;
      }

      totalCount += 1;

      // Cập nhật vé cược
      transaction.update(predRef, {
        status: newStatus,
        resolvedAt: new Date().toISOString()
      });

      const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

      // Cập nhật User Stats
      transaction.update(userRef, {
        coins: newCoins,
        totalPredictions: totalCount,
        correctPredictions: correctCount,
        wrongPredictions: wrongCount,
        accuracy: accuracy
      });
    });

    return true;
  } catch (error) {
    console.error("Lỗi khi trả thưởng:", error);
    throw error;
  }
};

/**
 * Lấy thống kê của user (Coins, Rank, Prediction Accuracy)
 */
export const getUserStats = async (userId, fallbackName = '', fallbackEmail = '') => {
  if (!userId) return null;
  
  try {
    // 1. Get User Data
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    let userData = { coins: 1000 }; 
    
    if (userDoc.exists()) {
      userData = { ...userData, ...userDoc.data() };
      // Tự động vá lỗi thiếu tên nếu lúc đăng ký bị miss
      if (!userData.name && fallbackName) {
        updateDoc(userRef, { name: fallbackName, email: fallbackEmail }).catch(e=>console.log(e));
        userData.name = fallbackName;
      }
    }

    // 2. Lấy Rank thực tế bằng cách đếm số người có Coins cao hơn
    const rankQuery = query(collection(db, 'users'), where('coins', '>', userData.coins || 1000));
    const rankSnap = await getCountFromServer(rankQuery);
    const actualRank = rankSnap.data().count + 1;

    // 3. Lấy Accuracy từ bảng predictions
    const q = query(collection(db, 'predictions'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    
    let total = 0;
    let correct = 0;
    let wrong = 0;

    snapshot.forEach(docSnap => {
      total++;
      const data = docSnap.data();
      if (data.status === 'won' || data.status === 'correct') correct++;
      else if (data.status === 'lost' || data.status === 'wrong') wrong++;
    });

    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    
    // Lưu lại accuracy nếu chưa chuẩn
    if (userDoc.exists() && userData.accuracy !== accuracy) {
       updateDoc(userRef, { accuracy }).catch(e=>console.log(e));
    }

    return {
      coins: userData.coins,
      rank: `#${actualRank}`,
      totalPredictions: total,
      correctPredictions: correct,
      wrongPredictions: wrong,
      accuracy: accuracy
    };
  } catch (error) {
    console.error("Error fetching user stats:", error);
    return null;
  }
};

/**
 * Lấy lịch sử dự đoán gần đây của user
 */
export const getRecentPredictions = async (userId, max = 5) => {
  if (!userId) return [];
  
  try {
    // Không dùng orderBy trong query để tránh lỗi thiếu Composite Index của Firestore
    const q = query(
      collection(db, 'predictions'), 
      where('userId', '==', userId)
    );
    
    const snapshot = await getDocs(q);
    const predictions = [];
    
    snapshot.forEach(docSnap => {
      predictions.push({ id: docSnap.id, ...docSnap.data() });
    });
    
    // Sort in memory by createdAt descending
    predictions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    return predictions.slice(0, max);
  } catch (error) {
    console.error("Error fetching recent predictions:", error);
    return [];
  }
};

/**
 * Lấy danh sách Leaderboard có phân trang
 */
export const getLeaderboard = async (limitCount = 20, lastVisibleDoc = null, sortBy = 'coins') => {
  try {
    const usersCol = collection(db, 'users');
    let q;
    
    // Sort logic (if the field exists in DB, otherwise it will just sort on whatever or fail)
    // We default to 'coins' as it's definitely stored.
    let orderByField = sortBy;
    if (sortBy === 'accuracy' || sortBy === 'predictions') {
      // These might not exist directly on the user doc, but we prepare the query anyway.
      // If index fails or field doesn't exist, it might return empty or error.
      orderByField = sortBy === 'predictions' ? 'totalPredictions' : 'accuracy';
    }

    if (lastVisibleDoc) {
      q = query(usersCol, orderBy(orderByField, 'desc'), startAfter(lastVisibleDoc), limit(limitCount));
    } else {
      q = query(usersCol, orderBy(orderByField, 'desc'), limit(limitCount));
    }

    const snapshot = await getDocs(q);
    const users = [];
    
    // Get total players
    const countSnapshot = await getCountFromServer(usersCol);
    const totalPlayers = countSnapshot.data().count;

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      users.push({
        id: docSnap.id,
        name: data.name || data.email?.split('@')[0] || 'Unknown',
        coins: data.coins || 0,
        accuracy: data.accuracy || 0,
        totalPredictions: data.totalPredictions || 0,
        doc: docSnap // Store doc snapshot for pagination
      });
    });

    return { users, totalPlayers, lastVisible: snapshot.docs[snapshot.docs.length - 1] };
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    return { users: [], totalPlayers: 0, lastVisible: null };
  }
};

/**
 * Kiểm tra xem user đã cược trận này chưa
 * Trả về thông tin cược nếu đã cược, hoặc null nếu chưa
 */
export const checkUserPrediction = async (userId, matchId) => {
  if (!userId || !matchId) return null;
  
  try {
    const q = query(
      collection(db, 'predictions'),
      where('userId', '==', userId),
      where('matchId', '==', matchId),
      limit(1)
    );
    
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const docSnap = snapshot.docs[0];
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error("Error checking user prediction:", error);
    return null;
  }
};
