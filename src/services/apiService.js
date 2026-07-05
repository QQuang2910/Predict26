import axios from 'axios';
import mockMatches from '../features/matches/data/mockMatches';

// Create an Axios instance for World Cup 26 API
const worldCupApi = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || 'https://worldcup26.ir',
  headers: {
    'Content-Type': 'application/json',
  }
});

// Hàm hỗ trợ map dữ liệu 1 trận đấu
const mapGameData = (match, teamsMap) => {
  const homeTeamObj = teamsMap[match.homeTeam?.toString()] || teamsMap[match.home_team_id?.toString()];
  const awayTeamObj = teamsMap[match.visitingTeam?.toString()] || teamsMap[match.away_team_id?.toString()];

  // Ưu tiên 1: Tên thật từ API games (home_team_name_en)
  // Ưu tiên 2: Tên thật từ bảng Teams (name_en)
  // Ưu tiên 3: Label (ví dụ Winner Match 74)
  const homeName = (match.home_team_name_en && match.home_team_name_en !== 'null') ? match.home_team_name_en : (homeTeamObj?.name_en || match.home_team_label || match.home_team_id || 'Home');
  const awayName = (match.away_team_name_en && match.away_team_name_en !== 'null') ? match.away_team_name_en : (awayTeamObj?.name_en || match.away_team_label || match.away_team_id || 'Away');

  // Nếu tên có chứa chữ "Winner" hoặc "Loser" thì coi như chưa xác định đội
  const isHomePlaceholder = homeName.includes('Winner') || homeName.includes('Loser');
  const isAwayPlaceholder = awayName.includes('Winner') || awayName.includes('Loser');

  // Lấy cờ
  const homeFlag = isHomePlaceholder ? 'https://ui-avatars.com/api/?name=?&background=475569&color=fff' : (homeTeamObj?.flag || `https://ui-avatars.com/api/?name=${match.home_team_id || 'H'}&background=0D8ABC&color=fff`);
  const awayFlag = isAwayPlaceholder ? 'https://ui-avatars.com/api/?name=?&background=475569&color=fff' : (awayTeamObj?.flag || `https://ui-avatars.com/api/?name=${match.away_team_id || 'A'}&background=E3242B&color=fff`);

  // Xử lý thời gian từ chuỗi "06/11/2026 13:00" (Mỹ UTC-4) sang giờ địa phương
  let formattedTime = match.local_date || 'TBD';
  if (match.local_date) {
    const [datePart, timePart] = match.local_date.split(' ');
    if (datePart && timePart) {
      const [mm, dd, yyyy] = datePart.split('/');
      const [hh, min] = timePart.split(':');
      // Tạo ngày UTC với múi giờ Mỹ (Mùa hè World Cup là EDT -04:00)
      const d = new Date(`${yyyy}-${mm}-${dd}T${hh}:${min}:00-04:00`);
      if (!isNaN(d)) {
        // Output định dạng HH:mm DD/MM/YYYY theo giờ Việt Nam (trình duyệt)
        const day = d.getDate().toString().padStart(2, '0');
        const month = (d.getMonth() + 1).toString().padStart(2, '0');
        const year = d.getFullYear();
        const hour = d.getHours().toString().padStart(2, '0');
        const minute = d.getMinutes().toString().padStart(2, '0');
        formattedTime = `${hour}:${minute} ${day}/${month}/${year}`;
      }
    }
  }

  return {
    id: match.id?.toString() || match._id?.toString() || Math.random().toString(),
    homeTeam: homeName,
    awayTeam: awayName,
    homeFlag: homeFlag,
    awayFlag: awayFlag,
    time: formattedTime,
    status: match.finished === 'TRUE' ? 'finished' : (match.time_elapsed === 'notstarted' ? 'upcoming' : 'live'),
    stage: match.type === 'group' ? 'Group Stage' : (match.type === 'knockout' ? 'Knockout Stage' : 'Match'),
    stadium: match.stadium_id ? `Stadium ${match.stadium_id}` : null,
    homeScore: match.home_score ? parseInt(match.home_score) : 0,
    awayScore: match.away_score ? parseInt(match.away_score) : 0,
    odds: { home: 2.0, draw: 3.0, away: 3.5 }, // Mock odds
    winProbability: { home: 40, draw: 20, away: 40 } // Mock probabilities
  };
};

/**
 * Fetch predictions for a specific date (Now fetches ALL games from worldcup API)
 * @param {string} date - Date string in YYYY-MM-DD format
 * @returns {Promise<Array>} Array of match predictions
 */
export const getPredictionsByDate = async (date) => {
  try {
    const [gamesResponse, teamsResponse] = await Promise.all([
      worldCupApi.get('/get/games'),
      worldCupApi.get('/get/teams').catch(() => ({ data: [] }))
    ]);
    
    const gamesData = gamesResponse.data?.data || gamesResponse.data?.games || gamesResponse.data;
    const teamsData = teamsResponse.data?.data || teamsResponse.data?.teams || teamsResponse.data;
    
    const teamsMap = {};
    if (Array.isArray(teamsData)) {
      teamsData.forEach(team => {
        if (team._id) teamsMap[team._id.toString()] = team;
        if (team.id) teamsMap[team.id.toString()] = team;
      });
    }

    if (Array.isArray(gamesData)) {
      return gamesData.map(match => mapGameData(match, teamsMap));
    }
    return [];
  } catch (error) {
    console.error('Lỗi khi tải danh sách trận đấu:', error.message);
    return [];
  }
};

/**
 * Lấy chi tiết 1 trận đấu bằng ID
 */
export const getGameById = async (id) => {
  try {
    const [gameResponse, teamsResponse] = await Promise.all([
      worldCupApi.get(`/get/game/${id}`),
      worldCupApi.get('/get/teams').catch(() => ({ data: [] }))
    ]);
    
    const match = gameResponse.data?.data || gameResponse.data?.game || gameResponse.data;
    const teamsData = teamsResponse.data?.data || teamsResponse.data?.teams || teamsResponse.data;
    
    const teamsMap = {};
    if (Array.isArray(teamsData)) {
      teamsData.forEach(team => {
        if (team._id) teamsMap[team._id.toString()] = team;
        if (team.id) teamsMap[team.id.toString()] = team;
      });
    }

    if (match) {
      return mapGameData(match, teamsMap);
    }
    return null;
  } catch (error) {
    // Nếu API lỗi (400, không tìm thấy), fallback về việc tìm trong danh sách tổng
    const allGames = await getPredictionsByDate();
    return allGames.find(g => g.id === id?.toString()) || null;
  }
};
