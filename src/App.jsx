import React, { useState, useEffect, useMemo } from "react";
import {
  Flame,
  Tv,
  Trophy,
  Users,
  Shield,
  Scale,
  LogIn,
  LogOut,
  Plus,
  Trash2,
  Shuffle,
  AlertTriangle,
  CheckCircle2,
  Radio,
  Award,
  RotateCcw,
  ArrowLeftRight,
  Lock,
  Sparkles,
  BookOpen,
  Sliders
} from "lucide-react";
import { BRAND_CONFIG, AUTH_ACCOUNTS } from "./config";
import {
  SUB_MATCH_TYPES,
  validatePlayerAppearances,
  checkSubMatchWinner,
  evaluateTeamMatch,
  calculateGroupStandings,
  REGULATION_SECTIONS
} from "./rules";
import {
  subscribeTournamentData,
  saveTournamentData,
  createInitialData
} from "./storage";

function getEmbedUrl(url) {
  if (!url) return "";
  try {
    if (url.includes("youtube.com/watch?v=")) {
      const id = new URL(url).searchParams.get("v");
      return `https://www.youtube.com/embed/${id}?autoplay=1&mute=1`;
    }
    if (url.includes("youtu.be/")) {
      const id = url.split("youtu.be/")[1].split("?")[0];
      return `https://www.youtube.com/embed/${id}?autoplay=1&mute=1`;
    }
    if (url.includes("youtube.com/live/")) {
      const id = url.split("youtube.com/live/")[1].split("?")[0];
      return `https://www.youtube.com/embed/${id}?autoplay=1&mute=1`;
    }
    if (url.includes("facebook.com")) {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&autoplay=true`;
    }
    return url;
  } catch {
    return url;
  }
}

export default function App() {
  const [data, setData] = useState(null);
  const [isCloudSynced, setIsCloudSynced] = useState(false);

  // Phân quyền người dùng: viewer | referee | admin
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem("bd1986_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const role = currentUser?.role || "viewer";

  // Navigation tabs
  const [activeTab, setActiveTab] = useState("live");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState("");

  // Admin form states
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamGroup, setNewTeamGroup] = useState("A");
  const [newTeamCaptain, setNewTeamCaptain] = useState("");
  const [streamInput, setStreamInput] = useState("");
  const [tourneyNameInput, setTourneyNameInput] = useState("");

  // Referee selected match
  const [refMatchId, setRefMatchId] = useState("");

  useEffect(() => {
    const unsub = subscribeTournamentData((incomingData, cloudFlag) => {
      setData(incomingData);
      setIsCloudSynced(cloudFlag);
      if (incomingData?.tournament) {
        setStreamInput(incomingData.tournament.streamUrl || "");
        setTourneyNameInput(incomingData.tournament.name || "");
      }
      if (incomingData?.matches?.length && !refMatchId) {
        setRefMatchId(incomingData.tournament?.activeMatchId || incomingData.matches[0].id);
      }
    });
    return () => unsub && unsub();
  }, []);

  const updateData = (updater) => {
    setData((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveTournamentData(next);
      return next;
    });
  };

  // Xử lý đăng nhập
  const handleLogin = (e) => {
    e.preventDefault();
    const found = AUTH_ACCOUNTS.find(
      (acc) => acc.username.trim() === loginUser.trim() && acc.password === loginPass
    );
    if (!found) {
      setLoginError("Sai tên đăng nhập hoặc mật khẩu!");
      return;
    }
    const sessionUser = {
      username: found.username,
      role: found.role,
      displayName: found.displayName
    };
    setCurrentUser(sessionUser);
    sessionStorage.setItem("bd1986_user", JSON.stringify(sessionUser));
    setShowLoginModal(false);
    setLoginUser("");
    setLoginPass("");
    setLoginError("");
    if (found.role === "referee") setActiveTab("referee");
    if (found.role === "admin") setActiveTab("admin");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem("bd1986_user");
    setActiveTab("live");
  };

  const teamsMap = useMemo(() => {
    const m = {};
    (data?.teams || []).forEach((t) => (m[t.id] = t));
    return m;
  }, [data]);

  const activeLiveMatch = useMemo(() => {
    if (!data?.matches?.length) return null;
    return (
      data.matches.find((m) => m.id === data.tournament?.activeMatchId) ||
      data.matches.find((m) => m.status === "live") ||
      data.matches[0]
    );
  }, [data]);

  const groups = useMemo(() => {
    const g = {};
    (data?.teams || []).forEach((t) => {
      const grp = t.group || "A";
      if (!g[grp]) g[grp] = [];
      g[grp].push(t);
    });
    return g;
  }, [data]);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0f0605] flex items-center justify-center text-amber-400">
        <div className="flex items-center gap-3 text-lg font-bold animate-pulse">
          <Flame className="w-7 h-7 text-orange-500" />
          Đang khởi động hệ thống BÍNH DẦN 1986 LIVE...
        </div>
      </div>
    );
  }

  // ==================== HÀM XỬ LÝ CỦA TRỌNG TÀI ====================
  const currentRefMatch = data.matches.find((m) => m.id === refMatchId) || data.matches[0];

  const handleScoreChange = (subIdx, teamSide, delta) => {
    if (role !== "referee" && role !== "admin") return;
    updateData((prev) => {
      const matches = prev.matches.map((m) => {
        if (m.id !== currentRefMatch.id) return m;
        const subMatches = m.subMatches.map((sm, idx) => {
          if (idx !== subIdx) return sm;
          const nextA = Math.max(0, sm.scoreA + (teamSide === "A" ? delta : 0));
          const nextB = Math.max(0, sm.scoreB + (teamSide === "B" ? delta : 0));
          const winner = checkSubMatchWinner(nextA, nextB, m.stage, idx === 4);
          return {
            ...sm,
            scoreA: nextA,
            scoreB: nextB,
            winner,
            serving: delta > 0 ? teamSide : sm.serving
          };
        });

        // Kiểm tra nếu vòng loại trực tiếp hòa 2-2 thì tự động mở Trận 5 Đơn quyết định
        let updatedSubs = [...subMatches];
        const first4WinsA = updatedSubs.slice(0, 4).filter((x) => x.winner === "A").length;
        const first4WinsB = updatedSubs.slice(0, 4).filter((x) => x.winner === "B").length;
        if (m.stage === "knockout" && first4WinsA === 2 && first4WinsB === 2 && updatedSubs.length < 5) {
          updatedSubs.push({
            id: 5,
            type: "Đơn Quyết Định (21đ)",
            teamAPlayers: [""],
            teamBPlayers: [""],
            scoreA: 0,
            scoreB: 0,
            winner: null,
            serving: "A"
          });
        }

        return { ...m, status: m.status === "upcoming" ? "live" : m.status, subMatches: updatedSubs };
      });
      return { ...prev, matches };
    });
  };

  const handleUpdatePlayers = (subIdx, teamSide, playerIndex, value) => {
    updateData((prev) => {
      const matches = prev.matches.map((m) => {
        if (m.id !== currentRefMatch.id) return m;
        const subMatches = m.subMatches.map((sm, idx) => {
          if (idx !== subIdx) return sm;
          if (teamSide === "A") {
            const arr = [...(sm.teamAPlayers || ["", ""])];
            arr[playerIndex] = value;
            return { ...sm, teamAPlayers: arr };
          } else {
            const arr = [...(sm.teamBPlayers || ["", ""])];
            arr[playerIndex] = value;
            return { ...sm, teamBPlayers: arr };
          }
        });
        return { ...m, subMatches };
      });
      return { ...prev, matches };
    });
  };

  const handleSetActiveSubMatch = (subIdx) => {
    updateData((prev) => ({
      ...prev,
      matches: prev.matches.map((m) =>
        m.id === currentRefMatch.id ? { ...m, activeSubMatchIndex: subIdx } : m
      )
    }));
  };

  const handleToggleServe = (subIdx) => {
    updateData((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== currentRefMatch.id) return m;
        return {
          ...m,
          subMatches: m.subMatches.map((sm, idx) =>
            idx === subIdx ? { ...sm, serving: sm.serving === "A" ? "B" : "A" } : sm
          )
        };
      })
    }));
  };

  const handleSubMatchForfeit = (subIdx, forfeitSide) => {
    // Điều lệ: đôi gặp đôi bỏ cuộc tính thắng 15-0
    updateData((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== currentRefMatch.id) return m;
        return {
          ...m,
          subMatches: m.subMatches.map((sm, idx) => {
            if (idx !== subIdx) return sm;
            return {
              ...sm,
              scoreA: forfeitSide === "B" ? 15 : 0,
              scoreB: forfeitSide === "A" ? 15 : 0,
              winner: forfeitSide === "B" ? "A" : "B"
            };
          })
        };
      })
    }));
  };

  const handleTeamForfeit = (forfeitSide) => {
    // Điều lệ: đội gặp đội bỏ cuộc tính thắng 4-0 (các trận 15-0)
    if (!window.confirm(`Xác nhận Đội ${forfeitSide} bỏ cuộc toàn trận (xử thua 0-4, các set 0-15)?`)) return;
    updateData((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== currentRefMatch.id) return m;
        return {
          ...m,
          status: "finished",
          forfeitBy: forfeitSide,
          subMatches: m.subMatches.slice(0, 4).map((sm) => ({
            ...sm,
            scoreA: forfeitSide === "B" ? 15 : 0,
            scoreB: forfeitSide === "A" ? 15 : 0,
            winner: forfeitSide === "B" ? "A" : "B"
          }))
        };
      })
    }));
  };

  const handleFinishMatch = () => {
    updateData((prev) => ({
      ...prev,
      matches: prev.matches.map((m) =>
        m.id === currentRefMatch.id ? { ...m, status: "finished" } : m
      )
    }));
  };

  // ==================== HÀM XỬ LÝ CỦA ADMIN ====================
  const handleAddTeam = (e) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    const newTeam = {
      id: "t_" + Date.now(),
      name: newTeamName.trim(),
      group: newTeamGroup,
      captain: newTeamCaptain.trim() || "Đội trưởng"
    };
    updateData((prev) => ({
      ...prev,
      teams: [...prev.teams, newTeam]
    }));
    setNewTeamName("");
    setNewTeamCaptain("");
  };

  const handleDeleteTeam = (teamId) => {
    if (!window.confirm("Xóa đội này khỏi giải đấu?")) return;
    updateData((prev) => ({
      ...prev,
      teams: prev.teams.filter((t) => t.id !== teamId)
    }));
  };

  const handleGenerateGroupSchedule = () => {
    if (!window.confirm("Tự động bốc thăm sinh lịch thi đấu vòng tròn cho tất cả các bảng? (Sẽ thay thế các trận vòng bảng cũ)")) return;
    const newMatches = [];
    let counter = 1;
    Object.keys(groups)
      .sort()
      .forEach((grp) => {
        const grpTeams = [...groups[grp]].sort(() => Math.random() - 0.5);
        for (let i = 0; i < grpTeams.length; i++) {
          for (let j = i + 1; j < grpTeams.length; j++) {
            newMatches.push({
              id: `m_${grp}_${counter}_${Date.now()}`,
              code: `VB-${grp}${counter}`,
              stage: "group",
              group: grp,
              court: `Sân ${(counter % 2) + 1}`,
              time: `${8 + Math.floor(counter / 2)}:${counter % 2 === 0 ? "00" : "30"}`,
              teamAId: grpTeams[i].id,
              teamBId: grpTeams[j].id,
              status: counter === 1 && grp === "A" ? "live" : "upcoming",
              activeSubMatchIndex: 0,
              forfeitBy: null,
              subMatches: [
                { id: 1, type: "Đôi Nữ", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
                { id: 2, type: "Đôi Nam", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
                { id: 3, type: "Đôi Nam Nữ 1", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
                { id: 4, type: "Đôi Nam Nữ 2", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" }
              ]
            });
            counter++;
          }
        }
      });

    updateData((prev) => ({
      ...prev,
      tournament: {
        ...prev.tournament,
        activeMatchId: newMatches[0]?.id || ""
      },
      matches: [
        ...newMatches,
        ...prev.matches.filter((m) => m.stage === "knockout")
      ]
    }));
  };

  const handleGenerateKnockout = () => {
    const standingsA = calculateGroupStandings(
      groups["A"] || [],
      data.matches.filter((m) => m.stage === "group" && m.group === "A")
    );
    const standingsB = calculateGroupStandings(
      groups["B"] || [],
      data.matches.filter((m) => m.stage === "group" && m.group === "B")
    );

    if (standingsA.length < 2 || standingsB.length < 2) {
      alert("Cần ít nhất 2 đội ở Bảng A và 2 đội ở Bảng B để tạo Bán kết!");
      return;
    }

    const makeKoSub = () => [
      { id: 1, type: "Đôi Nữ", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
      { id: 2, type: "Đôi Nam", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
      { id: 3, type: "Đôi Nam Nữ 1", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" },
      { id: 4, type: "Đôi Nam Nữ 2", teamAPlayers: ["", ""], teamBPlayers: ["", ""], scoreA: 0, scoreB: 0, winner: null, serving: "A" }
    ];

    const bk1 = {
      id: "ko_bk1_" + Date.now(),
      code: "BÁN KẾT 1",
      stage: "knockout",
      group: "KO",
      court: "Sân 1 (Trung tâm)",
      time: "14:00",
      teamAId: standingsA[0].team.id,
      teamBId: standingsB[1].team.id,
      status: "upcoming",
      activeSubMatchIndex: 0,
      forfeitBy: null,
      subMatches: makeKoSub()
    };

    const bk2 = {
      id: "ko_bk2_" + (Date.now() + 1),
      code: "BÁN KẾT 2",
      stage: "knockout",
      group: "KO",
      court: "Sân 2",
      time: "15:00",
      teamAId: standingsB[0].team.id,
      teamBId: standingsA[1].team.id,
      status: "upcoming",
      activeSubMatchIndex: 0,
      forfeitBy: null,
      subMatches: makeKoSub()
    };

    updateData((prev) => ({
      ...prev,
      matches: [...prev.matches.filter((m) => m.stage !== "knockout"), bk1, bk2]
    }));
    alert("Đã tạo cặp đấu Bán Kết 1 (Nhất A vs Nhì B) và Bán Kết 2 (Nhất B vs Nhì A)!");
  };

  const handleSaveStreamConfig = (e) => {
    e.preventDefault();
    updateData((prev) => ({
      ...prev,
      tournament: {
        ...prev.tournament,
        name: tourneyNameInput,
        streamUrl: streamInput
      }
    }));
    alert("Đã cập nhật cấu hình giải đấu & Livestream!");
  };

  // ==================== RENDER GIAO DIỆN ====================
  const liveEval = activeLiveMatch ? evaluateTeamMatch(activeLiveMatch) : { winsA: 0, winsB: 0 };
  const activeSub = activeLiveMatch?.subMatches?.[activeLiveMatch.activeSubMatchIndex || 0];

  return (
    <div className="min-h-screen bg-[#0f0605] text-stone-100 flex flex-col">
      {/* HEADER PHONG CÁCH MỆNH HỎA */}
      <header className="sticky top-0 z-40 border-b border-orange-900/60 bg-gradient-to-r from-[#1c0806] via-[#2b0c07] to-[#1c0806] backdrop-blur-md shadow-lg shadow-red-950/40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src={BRAND_CONFIG.logoUrl}
                alt="Bính Dần 1986"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                className="w-12 h-12 rounded-xl object-cover border-2 border-amber-500 shadow-md shadow-orange-600/40"
              />
              <span className="absolute -bottom-1 -right-1 bg-gradient-to-r from-red-600 to-orange-500 text-[10px] font-black px-1.5 py-0.5 rounded text-white">
                1986
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-orange-400 to-red-500 bg-clip-text text-transparent">
                  {BRAND_CONFIG.clubName}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-950/90 border border-orange-600/50 text-amber-300">
                  <Flame className="w-3 h-3 text-orange-500" /> {BRAND_CONFIG.slogan}
                </span>
              </div>
              <p className="text-xs text-stone-300 font-medium truncate max-w-md">
                {data.tournament.name}
              </p>
            </div>
          </div>

          {/* Trạng thái đồng bộ & Phân quyền */}
          <div className="flex items-center gap-2">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
                isCloudSynced
                  ? "bg-emerald-950/60 border-emerald-700/50 text-emerald-300"
                  : "bg-amber-950/60 border-amber-700/50 text-amber-300"
              }`}
              title={
                isCloudSynced
                  ? "Đang đồng bộ thời gian thực qua Firebase"
                  : "Chế độ lưu cục bộ (Cấu hình Firebase trong src/config.js để đồng bộ đa thiết bị)"
              }
            >
              <span className={`w-2 h-2 rounded-full ${isCloudSynced ? "bg-emerald-400 animate-ping" : "bg-amber-400"}`} />
              {isCloudSynced ? "Cloud Live" : "Local Mode"}
            </span>

            {role === "viewer" ? (
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white text-xs font-bold shadow-md shadow-orange-900/40 transition"
              >
                <LogIn className="w-4 h-4" />
                Đăng nhập BTC / Trọng tài
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-stone-900/90 border border-orange-700/50 px-3 py-1.5 rounded-xl">
                <div className="text-right">
                  <div className="text-xs font-bold text-amber-300">{currentUser.displayName}</div>
                  <div className="text-[10px] uppercase tracking-wider text-orange-400 font-semibold">
                    Quyền: {role === "admin" ? "Admin Tổng" : "Trọng Tài Sân"}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-lg bg-red-950/80 hover:bg-red-800 text-red-200 transition"
                  title="Đăng xuất"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* THANH ĐIỀU HƯỚNG PHÂN QUYỀN */}
        <nav className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto pb-2">
          <button
            onClick={() => setActiveTab("live")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
              activeTab === "live"
                ? "bg-gradient-to-r from-red-600 to-orange-600 text-white shadow"
                : "text-stone-300 hover:bg-orange-950/50"
            }`}
          >
            <Tv className="w-4 h-4" /> Trực Tiếp & Tỷ Số
          </button>

          <button
            onClick={() => setActiveTab("standings")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
              activeTab === "standings"
                ? "bg-gradient-to-r from-red-600 to-orange-600 text-white shadow"
                : "text-stone-300 hover:bg-orange-950/50"
            }`}
          >
            <Trophy className="w-4 h-4" /> Lịch Đấu & BXH
          </button>

          <button
            onClick={() => setActiveTab("rules")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
              activeTab === "rules"
                ? "bg-gradient-to-r from-red-600 to-orange-600 text-white shadow"
                : "text-stone-300 hover:bg-orange-950/50"
            }`}
          >
            <BookOpen className="w-4 h-4" /> Điều Lệ Giải 2026
          </button>

          {/* Chỉ hiển thị cho Trọng tài & Admin */}
          {(role === "referee" || role === "admin") && (
            <button
              onClick={() => setActiveTab("referee")}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition border border-amber-500/40 ${
                activeTab === "referee"
                  ? "bg-amber-500 text-stone-950 shadow"
                  : "bg-amber-950/40 text-amber-300 hover:bg-amber-900/50"
              }`}
            >
              <Scale className="w-4 h-4" /> Bàn Trọng Tài
            </button>
          )}

          {/* Chỉ hiển thị cho Admin Tổng */}
          {role === "admin" && (
            <button
              onClick={() => setActiveTab("admin")}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition border border-red-500/40 ${
                activeTab === "admin"
                  ? "bg-red-600 text-white shadow"
                  : "bg-red-950/50 text-red-300 hover:bg-red-900/60"
              }`}
            >
              <Sliders className="w-4 h-4" /> Quản Trị Tổng (Admin)
            </button>
          )}
        </nav>
      </header>

      {/* NỘI DUNG CHÍNH */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {/* ==================== TAB 1: KHÁN GIẢ - LIVESTREAM & TỶ SỐ ==================== */}
        {activeTab === "live" && activeLiveMatch && (
          <div className="space-y-6">
            {/* Khung Livestream + Scoreboard Overlay */}
            <div className="rounded-2xl overflow-hidden border border-orange-800/60 bg-[#180907] shadow-2xl shadow-red-950/50">
              <div className="relative aspect-video bg-black flex items-center justify-center">
                {data.tournament.streamUrl ? (
                  <iframe
                    src={getEmbedUrl(data.tournament.streamUrl)}
                    className="w-full h-full border-0"
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    title="Livestream Bính Dần 1986"
                  />
                ) : (
                  <div className="text-center p-6 space-y-3 bg-gradient-to-b from-[#1f0a07] to-[#0f0605] w-full h-full flex flex-col items-center justify-center">
                    <img
                      src={BRAND_CONFIG.logoUrl}
                      alt="Logo"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                      className="w-20 h-20 rounded-2xl border-2 border-amber-500 shadow-lg"
                    />
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-red-400 text-xs font-bold">
                      <Radio className="w-4 h-4 animate-pulse" /> BẢNG TỶ SỐ TRỰC TIẾP SÂN ĐẤU
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-amber-300">
                      {data.tournament.streamTitle}
                    </h2>
                    <p className="text-xs text-stone-400 max-w-md">
                      Admin có thể gắn link YouTube Live hoặc Facebook Live trong mục Quản Trị Tổng để phát trực tiếp kèm bảng tỷ số truyền hình.
                    </p>
                  </div>
                )}

                {/* Watermark Logo góc trên phải */}
                <div className="absolute top-3 right-3 flex items-center gap-2 bg-black/70 backdrop-blur-md border border-orange-500/40 px-2.5 py-1 rounded-lg pointer-events-none">
                  <Flame className="w-4 h-4 text-orange-500" />
                  <span className="text-xs font-black text-amber-300">BÍNH DẦN 1986 LIVE</span>
                </div>

                {/* TV Scoreboard Overlay góc dưới trái */}
                <div className="absolute bottom-3 left-3 right-3 sm:right-auto bg-[#140705]/95 backdrop-blur-md border-l-4 border-orange-500 rounded-xl shadow-2xl overflow-hidden min-w-[300px] sm:min-w-[420px]">
                  <div className="px-3 py-1 bg-gradient-to-r from-red-700 to-orange-700 flex items-center justify-between text-[11px] font-bold text-white">
                    <span>
                      {activeLiveMatch.code} • {activeSub?.type}
                    </span>
                    <span>
                      Tỷ số trận: {liveEval.winsA} - {liveEval.winsB}
                    </span>
                  </div>

                  {/* Đội A */}
                  <div className="px-3 py-2 flex items-center justify-between border-b border-stone-800">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          activeSub?.serving === "A" ? "bg-amber-400 animate-ping" : "bg-stone-700"
                        }`}
                      />
                      <div>
                        <div className="text-sm font-black text-white">
                          {teamsMap[activeLiveMatch.teamAId]?.name || "Đội A"}
                        </div>
                        <div className="text-[11px] text-amber-300/90">
                          {activeSub?.teamAPlayers?.filter(Boolean).join(" / ") || "Chưa nhập VĐV"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-stone-800 text-xs font-bold text-amber-400">
                        {liveEval.winsA}
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-gradient-to-b from-orange-500 to-red-600 text-lg font-black text-white min-w-[44px] text-center">
                        {activeSub?.scoreA ?? 0}
                      </span>
                    </div>
                  </div>

                  {/* Đội B */}
                  <div className="px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          activeSub?.serving === "B" ? "bg-amber-400 animate-ping" : "bg-stone-700"
                        }`}
                      />
                      <div>
                        <div className="text-sm font-black text-white">
                          {teamsMap[activeLiveMatch.teamBId]?.name || "Đội B"}
                        </div>
                        <div className="text-[11px] text-amber-300/90">
                          {activeSub?.teamBPlayers?.filter(Boolean).join(" / ") || "Chưa nhập VĐV"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-stone-800 text-xs font-bold text-amber-400">
                        {liveEval.winsB}
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-gradient-to-b from-orange-500 to-red-600 text-lg font-black text-white min-w-[44px] text-center">
                        {activeSub?.scoreB ?? 0}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Chi tiết 4 trận đôi + 1 trận đơn của trận đang xem */}
            <div className="bg-[#180907] border border-orange-900/50 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-black text-amber-400 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-orange-500" />
                  DIỄN BIẾN CHI TIẾT CÁC TRẬN CON ({teamsMap[activeLiveMatch.teamAId]?.name} vs{" "}
                  {teamsMap[activeLiveMatch.teamBId]?.name})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {data.matches.map((m) => (
                    <button
                      key={m.id}
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          tournament: { ...prev.tournament, activeMatchId: m.id }
                        }))
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                        m.id === activeLiveMatch.id
                          ? "bg-orange-600 border-amber-400 text-white"
                          : "bg-stone-900 border-stone-700 text-stone-300 hover:border-orange-500"
                      }`}
                    >
                      {m.code}: {teamsMap[m.teamAId]?.name?.slice(0, 12)} vs{" "}
                      {teamsMap[m.teamBId]?.name?.slice(0, 12)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {activeLiveMatch.subMatches.map((sm, idx) => {
                  const isChangeEnds = sm.scoreA === 8 || sm.scoreB === 8 || (idx === 4 && (sm.scoreA === 11 || sm.scoreB === 11));
                  return (
                    <div
                      key={sm.id}
                      className={`p-3.5 rounded-xl border ${
                        idx === activeLiveMatch.activeSubMatchIndex
                          ? "bg-gradient-to-b from-orange-950/70 to-[#140705] border-orange-500"
                          : "bg-[#120605] border-stone-800"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold mb-2">
                        <span className="text-amber-400">{sm.type}</span>
                        {sm.winner ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[10px]">
                            Đội {sm.winner} thắng
                          </span>
                        ) : isChangeEnds ? (
                          <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 text-[10px]">
                            Mốc đổi sân!
                          </span>
                        ) : (
                          <span className="text-stone-500 text-[10px]">
                            {idx === 4 ? "Chạm 21đ" : "Chạm 15đ"}
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-stone-300 truncate max-w-[160px]">
                            {sm.teamAPlayers?.filter(Boolean).join(" & ") || teamsMap[activeLiveMatch.teamAId]?.name}
                          </span>
                          <span className="text-base font-black text-white">{sm.scoreA}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-stone-300 truncate max-w-[160px]">
                            {sm.teamBPlayers?.filter(Boolean).join(" & ") || teamsMap[activeLiveMatch.teamBId]?.name}
                          </span>
                          <span className="text-base font-black text-white">{sm.scoreB}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: LỊCH ĐẤU & BẢNG XẾP HẠNG ==================== */}
        {activeTab === "standings" && (
          <div className="space-y-8">
            {/* Bảng xếp hạng các bảng */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {Object.keys(groups)
                .sort()
                .map((grp) => {
                  const grpMatches = data.matches.filter(
                    (m) => m.stage === "group" && m.group === grp
                  );
                  const rows = calculateGroupStandings(groups[grp], grpMatches);
                  return (
                    <div
                      key={grp}
                      className="bg-[#180907] border border-orange-900/50 rounded-2xl overflow-hidden shadow-lg"
                    >
                      <div className="px-4 py-3 bg-gradient-to-r from-red-900/70 to-orange-900/50 border-b border-orange-800/50 flex items-center justify-between">
                        <h3 className="font-black text-amber-300 flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-amber-400" /> BẢNG {grp}
                        </h3>
                        <span className="text-[11px] text-stone-300">
                          Thắng 3đ • Hòa 2đ • Thua 1đ • Bỏ cuộc 0đ
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-black/40 text-stone-400 border-b border-stone-800">
                            <tr>
                              <th className="py-2.5 px-3">#</th>
                              <th className="py-2.5 px-3">Đội / CLB</th>
                              <th className="py-2.5 px-2 text-center">Tr</th>
                              <th className="py-2.5 px-2 text-center">T-H-B</th>
                              <th className="py-2.5 px-2 text-center">HS Hiệp</th>
                              <th className="py-2.5 px-2 text-center">HS Điểm</th>
                              <th className="py-2.5 px-3 text-center text-amber-400">Điểm</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-800/70">
                            {rows.map((r, idx) => (
                              <tr
                                key={r.team.id}
                                className={idx < 2 ? "bg-emerald-950/20" : ""}
                              >
                                <td className="py-2.5 px-3 font-black">
                                  <span
                                    className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] ${
                                      idx < 2
                                        ? "bg-emerald-600 text-white"
                                        : "bg-stone-800 text-stone-400"
                                    }`}
                                  >
                                    {idx + 1}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-bold text-white">
                                  {r.team.name}
                                </td>
                                <td className="py-2.5 px-2 text-center">{r.played}</td>
                                <td className="py-2.5 px-2 text-center">
                                  {r.won}-{r.drawn}-{r.lost}
                                </td>
                                <td className="py-2.5 px-2 text-center">
                                  {r.setsWon - r.setsLost > 0
                                    ? `+${r.setsWon - r.setsLost}`
                                    : r.setsWon - r.setsLost}
                                </td>
                                <td className="py-2.5 px-2 text-center">
                                  {r.pointsFor - r.pointsAgainst > 0
                                    ? `+${r.pointsFor - r.pointsAgainst}`
                                    : r.pointsFor - r.pointsAgainst}
                                </td>
                                <td className="py-2.5 px-3 text-center font-black text-amber-400 text-sm">
                                  {r.tablePoints}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Danh sách toàn bộ lịch thi đấu */}
            <div className="bg-[#180907] border border-orange-900/50 rounded-2xl p-4">
              <h3 className="font-black text-amber-400 mb-4 flex items-center gap-2">
                <Award className="w-4 h-4 text-orange-500" /> LỊCH THI ĐẤU & KẾT QUẢ TOÀN GIẢI
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.matches.map((m) => {
                  const ev = evaluateTeamMatch(m);
                  return (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl bg-[#120605] border border-stone-800 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-black text-orange-400">{m.code}</span>
                          <span className="text-stone-400">• {m.court} • {m.time}</span>
                          {m.status === "live" && (
                            <span className="px-1.5 py-0.5 rounded bg-red-600 text-white font-bold animate-pulse">
                              LIVE
                            </span>
                          )}
                          {m.status === "finished" && (
                            <span className="px-1.5 py-0.5 rounded bg-stone-800 text-emerald-400 font-bold">
                              Kết thúc
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-sm text-white">
                          {teamsMap[m.teamAId]?.name || "Đội A"}
                        </div>
                        <div className="font-bold text-sm text-white">
                          {teamsMap[m.teamBId]?.name || "Đội B"}
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <div className="text-xs text-stone-400">Tỷ số trận</div>
                        <div className="text-lg font-black text-amber-400">{ev.winsA}</div>
                        <div className="text-lg font-black text-amber-400">{ev.winsB}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: ĐIỀU LỆ GIẢI 2026 ==================== */}
        {activeTab === "rules" && (
          <div className="bg-[#180907] border border-orange-900/50 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center gap-4 border-b border-orange-900/50 pb-4">
              <img
                src={BRAND_CONFIG.logoUrl}
                alt="Logo"
                onError={(e) => (e.currentTarget.style.display = "none")}
                className="w-16 h-16 rounded-2xl border-2 border-amber-500"
              />
              <div>
                <h2 className="text-xl font-black text-amber-400">
                  ĐIỀU LỆ {data.tournament.name}
                </h2>
                <p className="text-xs text-stone-300 mt-1">
                  Áp dụng {BRAND_CONFIG.decisionRef}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {REGULATION_SECTIONS.map((sec, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#120605] border border-orange-900/40 space-y-3"
                >
                  <h3 className="font-black text-orange-400 text-sm">{sec.title}</h3>
                  <ul className="space-y-2 text-xs text-stone-300 leading-relaxed list-disc pl-4">
                    {sec.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: BÀN TRỌNG TÀI (CHỈ TRỌNG TÀI & ADMIN) ==================== */}
        {activeTab === "referee" && (role === "referee" || role === "admin") && currentRefMatch && (
          <div className="space-y-6">
            {/* Thanh chọn trận điều hành */}
            <div className="bg-[#180907] border border-amber-600/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Scale className="w-6 h-6 text-amber-400" />
                <div>
                  <h2 className="font-black text-amber-300">BÀN ĐIỀU HÀNH TRỌNG TÀI SÂN</h2>
                  <p className="text-xs text-stone-400">
                    Chấm điểm tự động theo thể thức 15đ (đổi sân 8đ) & 21đ đơn quyết định
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={currentRefMatch.id}
                  onChange={(e) => setRefMatchId(e.target.value)}
                  className="bg-stone-900 border border-orange-700/60 rounded-xl px-3 py-2 text-xs font-bold text-white"
                >
                  {data.matches.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} ({m.stage === "group" ? "Vòng bảng" : "Loại trực tiếp"}):{" "}
                      {teamsMap[m.teamAId]?.name} vs {teamsMap[m.teamBId]?.name}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() =>
                    updateData((prev) => ({
                      ...prev,
                      tournament: { ...prev.tournament, activeMatchId: currentRefMatch.id }
                    }))
                  }
                  className="px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-xs font-bold text-white"
                >
                  Đưa lên màn hình Live chính
                </button>
              </div>
            </div>

            {/* Cảnh báo kiểm tra VĐV đánh quá 02 trận */}
            {validatePlayerAppearances(currentRefMatch.subMatches).length > 0 && (
              <div className="p-4 rounded-xl bg-red-950/80 border border-red-500 text-red-200 text-xs space-y-1">
                <div className="font-black flex items-center gap-1.5 text-red-300">
                  <AlertTriangle className="w-4 h-4" /> CẢNH BÁO VI PHẠM ĐIỀU LỆ ĐĂNG KÝ VĐV:
                </div>
                {validatePlayerAppearances(currentRefMatch.subMatches).map((w, i) => (
                  <div key={i}>• {w}</div>
                ))}
              </div>
            )}

            {/* Bảng chấm điểm từng trận con */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {currentRefMatch.subMatches.map((sm, idx) => {
                const isActive = idx === currentRefMatch.activeSubMatchIndex;
                const isChangeEnds =
                  sm.scoreA === 8 ||
                  sm.scoreB === 8 ||
                  (idx === 4 && (sm.scoreA === 11 || sm.scoreB === 11));

                return (
                  <div
                    key={sm.id}
                    className={`p-4 rounded-2xl border transition ${
                      isActive
                        ? "bg-gradient-to-b from-[#2a0d09] to-[#140705] border-amber-500 shadow-lg shadow-orange-950/50"
                        : "bg-[#180907] border-stone-800"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-amber-400">{sm.type}</span>
                        {isChangeEnds && !sm.winner && (
                          <span className="px-2 py-0.5 rounded bg-amber-500 text-stone-950 text-[10px] font-black animate-bounce">
                            ĐỔI SÂN!
                          </span>
                        )}
                        {sm.winner && (
                          <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-black">
                            Đội {sm.winner} thắng
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleToggleServe(idx)}
                          className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-[11px] text-amber-300 flex items-center gap-1"
                          title="Đổi quyền giao bóng"
                        >
                          <ArrowLeftRight className="w-3 h-3" /> Giao: Đội {sm.serving}
                        </button>
                        <button
                          onClick={() => handleSetActiveSubMatch(idx)}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                            isActive
                              ? "bg-amber-500 text-stone-950"
                              : "bg-stone-800 text-stone-300 hover:bg-orange-700"
                          }`}
                        >
                          {isActive ? "Đang lên TV" : "Chiếu TV"}
                        </button>
                      </div>
                    </div>

                    {/* Nhập tên VĐV */}
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-orange-400">
                          {teamsMap[currentRefMatch.teamAId]?.name}
                        </div>
                        {(sm.teamAPlayers || ["", ""]).map((p, pIdx) => (
                          <input
                            key={pIdx}
                            type="text"
                            value={p}
                            onChange={(e) => handleUpdatePlayers(idx, "A", pIdx, e.target.value)}
                            placeholder={`Tên VĐV A${pIdx + 1}`}
                            className="w-full bg-black/50 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-orange-500 outline-none"
                          />
                        ))}
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-orange-400">
                          {teamsMap[currentRefMatch.teamBId]?.name}
                        </div>
                        {(sm.teamBPlayers || ["", ""]).map((p, pIdx) => (
                          <input
                            key={pIdx}
                            type="text"
                            value={p}
                            onChange={(e) => handleUpdatePlayers(idx, "B", pIdx, e.target.value)}
                            placeholder={`Tên VĐV B${pIdx + 1}`}
                            className="w-full bg-black/50 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-orange-500 outline-none"
                          />
                        ))}
                      </div>
                    </div>

                    {/* Nút cộng trừ điểm */}
                    <div className="grid grid-cols-2 gap-3 items-center bg-black/40 p-3 rounded-xl border border-stone-800">
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => handleScoreChange(idx, "A", -1)}
                          className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 font-black text-lg"
                        >
                          -
                        </button>
                        <span className="text-3xl font-black text-amber-400">{sm.scoreA}</span>
                        <button
                          onClick={() => handleScoreChange(idx, "A", 1)}
                          className="w-11 h-11 rounded-xl bg-gradient-to-b from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 font-black text-xl text-white shadow"
                        >
                          +1
                        </button>
                      </div>

                      <div className="flex items-center justify-between border-l border-stone-800 pl-3">
                        <button
                          onClick={() => handleScoreChange(idx, "B", -1)}
                          className="w-9 h-9 rounded-lg bg-stone-800 hover:bg-stone-700 font-black text-lg"
                        >
                          -
                        </button>
                        <span className="text-3xl font-black text-amber-400">{sm.scoreB}</span>
                        <button
                          onClick={() => handleScoreChange(idx, "B", 1)}
                          className="w-11 h-11 rounded-xl bg-gradient-to-b from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 font-black text-xl text-white shadow"
                        >
                          +1
                        </button>
                      </div>
                    </div>

                    {/* Xử lý bỏ cuộc trận con */}
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-stone-400">
                      <span>Xử bỏ cuộc set (15-0):</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSubMatchForfeit(idx, "A")}
                          className="px-2 py-0.5 rounded bg-red-950/70 hover:bg-red-900 text-red-300"
                        >
                          Đội A bỏ cuộc
                        </button>
                        <button
                          onClick={() => handleSubMatchForfeit(idx, "B")}
                          className="px-2 py-0.5 rounded bg-red-950/70 hover:bg-red-900 text-red-300"
                        >
                          Đội B bỏ cuộc
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Xác nhận kết thúc cuộc đối đầu hoặc bỏ cuộc toàn đội */}
            <div className="bg-[#180907] border border-orange-900/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleTeamForfeit("A")}
                  className="px-3 py-2 rounded-xl bg-red-950 hover:bg-red-900 border border-red-700/50 text-xs font-bold text-red-200"
                >
                  Đội A bỏ cuộc toàn trận (0-4)
                </button>
                <button
                  onClick={() => handleTeamForfeit("B")}
                  className="px-3 py-2 rounded-xl bg-red-950 hover:bg-red-900 border border-red-700/50 text-xs font-bold text-red-200"
                >
                  Đội B bỏ cuộc toàn trận (0-4)
                </button>
              </div>

              <button
                onClick={handleFinishMatch}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg"
              >
                <CheckCircle2 className="w-4 h-4" /> Chốt Kết Quả & Cập Nhật BXH
              </button>
            </div>
          </div>
        )}

        {/* ==================== TAB 5: QUẢN TRỊ TỔNG (CHỈ ADMIN) ==================== */}
        {activeTab === "admin" && role === "admin" && (
          <div className="space-y-6">
            {/* Cấu hình tên giải & Livestream */}
            <form
              onSubmit={handleSaveStreamConfig}
              className="bg-[#180907] border border-orange-900/50 rounded-2xl p-5 space-y-4"
            >
              <h2 className="font-black text-amber-400 flex items-center gap-2">
                <Tv className="w-5 h-5 text-orange-500" /> CẤU HÌNH GIẢI ĐẤU & LUỒNG LIVESTREAM
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-300 mb-1">
                    Tên Giải Đấu
                  </label>
                  <input
                    type="text"
                    value={tourneyNameInput}
                    onChange={(e) => setTourneyNameInput(e.target.value)}
                    className="w-full bg-black/50 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-300 mb-1">
                    Link YouTube Live / Facebook Live
                  </label>
                  <input
                    type="text"
                    value={streamInput}
                    onChange={(e) => setStreamInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full bg-black/50 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 text-xs font-black text-white"
                >
                  Lưu Cấu Hình
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Khôi phục toàn bộ dữ liệu mẫu ban đầu?")) {
                      updateData(createInitialData());
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs text-stone-300"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset dữ liệu mẫu
                </button>
              </div>
            </form>

            {/* Quản lý Đội / Chi hội */}
            <div className="bg-[#180907] border border-orange-900/50 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-black text-amber-400 flex items-center gap-2">
                  <Users className="w-5 h-5 text-orange-500" /> QUẢN LÝ ĐỘI / CHI HỘI THAM DỰ ({data.teams.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleGenerateGroupSchedule}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-black"
                  >
                    <Shuffle className="w-4 h-4" /> Bốc thăm & Tạo lịch vòng bảng
                  </button>
                  <button
                    onClick={handleGenerateKnockout}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                  >
                    <Trophy className="w-4 h-4" /> Tạo Vòng Bán Kết (Nhất/Nhì Bảng)
                  </button>
                </div>
              </div>

              <form onSubmit={handleAddTeam} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="Tên CLB / Chi hội..."
                  className="bg-black/50 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={newTeamCaptain}
                  onChange={(e) => setNewTeamCaptain(e.target.value)}
                  placeholder="Tên Đội trưởng / HLV..."
                  className="bg-black/50 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <select
                  value={newTeamGroup}
                  onChange={(e) => setNewTeamGroup(e.target.value)}
                  className="bg-black/50 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="A">Bảng A</option>
                  <option value="B">Bảng B</option>
                  <option value="C">Bảng C</option>
                  <option value="D">Bảng D</option>
                </select>
                <button
                  type="submit"
                  className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-xs font-black text-white"
                >
                  <Plus className="w-4 h-4" /> Thêm Đội
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.teams.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[#120605] border border-stone-800 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-black text-white">{t.name}</div>
                      <div className="text-[11px] text-stone-400">
                        Bảng {t.group} • ĐT: {t.captain}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTeam(t.id)}
                      className="p-1.5 rounded-lg bg-red-950/70 hover:bg-red-800 text-red-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL ĐĂNG NHẬP PHÂN QUYỀN */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#1a0907] border border-orange-700/60 rounded-2xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Shield className="w-6 h-6 text-orange-500" />
                <div>
                  <h3 className="font-black text-amber-300">ĐĂNG NHẬP HỆ THỐNG</h3>
                  <p className="text-[11px] text-stone-400">
                    Dành riêng cho Ban Tổ Chức & Trọng Tài
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowLoginModal(false)}
                className="text-stone-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-300 mb-1">
                  Tên đăng nhập
                </label>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="Nhập tài khoản..."
                  className="w-full bg-black/60 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-orange-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-300 mb-1">Mật khẩu</label>
                <input
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-black/60 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-orange-500 outline-none"
                  required
                />
              </div>

              {loginError && (
                <div className="text-xs text-red-400 font-semibold">{loginError}</div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-black text-sm shadow-lg"
              >
                Đăng Nhập
              </button>
            </form>

            <div className="p-3 rounded-xl bg-black/40 border border-stone-800 text-[11px] text-stone-400 space-y-1">
              <div className="font-bold text-amber-400 flex items-center gap-1">
                <Lock className="w-3 h-3" /> Tài khoản mặc định (Sửa trong src/config.js):
              </div>
              <div>• Admin Tổng: <code className="text-stone-200">admin1986</code> / <code className="text-stone-200">1986@Admin</code></div>
              <div>• Trọng tài 1: <code className="text-stone-200">trongtai1</code> / <code className="text-stone-200">1986@Ref1</code></div>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="border-t border-orange-950/80 bg-[#0b0403] py-4 px-4 text-center text-xs text-stone-400">
        © 2026 <span className="text-amber-400 font-bold">{BRAND_CONFIG.clubName}</span> • Hệ thống Quản lý Giải đấu & Livestream Pickleball
      </footer>
    </div>
  );
}
