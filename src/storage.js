import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue, set } from "firebase/database";
import { FIREBASE_CONFIG, BRAND_CONFIG } from "./config";

const STORAGE_KEY = "binh_dan_1986_tournament_data_v1";

let db = null;
const isFirebaseEnabled = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.databaseURL);

if (isFirebaseEnabled) {
  try {
    const app = initializeApp(FIREBASE_CONFIG);
    db = getDatabase(app);
  } catch (err) {
    console.error("Lỗi khởi tạo Firebase, chuyển sang LocalStorage:", err);
  }
}

export function createInitialData() {
  const teams = [
    { id: "t1", name: "Chi Hội Bính Dần 1986", group: "A", captain: "Nguyễn Văn Hùng" },
    { id: "t2", name: "CLB Pickleball Thục Phán", group: "A", captain: "Trần Minh Tuấn" },
    { id: "t3", name: "CLB 12 Con Giáp Trùng Khánh", group: "A", captain: "Hoàng Văn Nam" },
    { id: "t4", name: "CLB Sông Bằng Cao Bằng", group: "B", captain: "Lê Thanh Sơn" },
    { id: "t5", name: "CLB Núi Non Nước", group: "B", captain: "Nông Văn Bình" },
    { id: "t6", name: "CLB Mãnh Hổ Đông Khê", group: "B", captain: "Đàm Quốc Việt" }
  ];

  const makeSubMatches = (stage = "group") => [
    { id: 1, type: "Đôi Nữ", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
    { id: 2, type: "Đôi Nam", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
    { id: 3, type: "Đôi Nam Nữ 1", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
    { id: 4, type: "Đôi Nam Nữ 2", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
    ...(stage === "knockout"
      ? [{ id: 5, type: "Đơn Quyết Định (21đ)", teamAPlayers: [""], teamBPlayers: [""], scoreA: 0, scoreB: 0, winner: null, serving: "A" }]
      : [])
  ];

  return {
    tournament: {
      name: BRAND_CONFIG.defaultTournamentName,
      subtitle: "Cúp Bính Dần 1986 • Cao Bằng",
      streamUrl: "",
      streamTitle: "TRỰC TIẾP SÂN TRUNG TÂM - GIẢI 12 CON GIÁP CAO BẰNG 2026",
      activeMatchId: "m1"
    },
    teams,
    matches: [
      {
        id: "m1",
        code: "VB-A1",
        stage: "group",
        group: "A",
        court: "Sân 1 (Trung tâm)",
        time: "08:30",
        teamAId: "t1",
        teamBId: "t2",
        status: "live",
        activeSubMatchIndex: 0,
        forfeitBy: null,
        subMatches: makeSubMatches("group")
      },
      {
        id: "m2",
        code: "VB-B1",
        stage: "group",
        group: "B",
        court: "Sân 2",
        time: "09:30",
        teamAId: "t4",
        teamBId: "t5",
        status: "upcoming",
        activeSubMatchIndex: 0,
        forfeitBy: null,
        subMatches: makeSubMatches("group")
      }
    ]
  };
}

export function subscribeTournamentData(callback) {
  if (isFirebaseEnabled && db) {
    const dataRef = ref(db, "tournamentState");
    return onValue(dataRef, (snapshot) => {
      const val = snapshot.val();
      if (val) {
        callback(val, true);
      } else {
        const init = createInitialData();
        set(dataRef, init);
        callback(init, true);
      }
    });
  } else {
    // LocalStorage + lắng nghe thay đổi giữa các tab cùng trình duyệt
    const load = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      const init = createInitialData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      return init;
    };

    callback(load(), false);

    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          callback(JSON.parse(e.newValue), false);
        } catch (err) {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }
}

export function saveTournamentData(data) {
  if (isFirebaseEnabled && db) {
    set(ref(db, "tournamentState"), data);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
}
