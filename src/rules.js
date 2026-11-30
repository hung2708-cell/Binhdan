// Logic tính điểm & xếp hạng chuẩn Điều lệ Giải 12 Con Giáp Cao Bằng 2026

export const SUB_MATCH_TYPES = [
  { id: 1, name: "Trận 1: Đôi Nữ", code: "ĐNữ", isSingle: false },
  { id: 2, name: "Trận 2: Đôi Nam", code: "ĐNam", isSingle: false },
  { id: 3, name: "Trận 3: Đôi Nam Nữ 1", code: "ĐNN1", isSingle: false },
  { id: 4, name: "Trận 4: Đôi Nam Nữ 2", code: "ĐNN2", isSingle: false },
  { id: 5, name: "Trận 5: Đơn Quyết Định (21đ)", code: "Đơn QĐ", isSingle: true }
];

// Kiểm tra số trận tối đa của mỗi VĐV trong 1 cuộc đối đầu (tối đa 02 trận đôi)
export function validatePlayerAppearances(subMatches) {
  const counts = {};
  const warnings = [];
  subMatches.slice(0, 4).forEach((sm, idx) => {
    const players = [...(sm.teamAPlayers || []), ...(sm.teamBPlayers || [])]
      .map(p => p.trim())
      .filter(Boolean);
    players.forEach(p => {
      const key = p.toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
      if (counts[key] === 3) {
        warnings.push(`VĐV "${p}" đã đăng ký quá 02 trận (vi phạm điều lệ tại Trận ${idx + 1})`);
      }
    });
  });
  return warnings;
}

// Kiểm tra thắng/thua của 1 trận con
export function checkSubMatchWinner(scoreA, scoreB, stage, isSingleDecider = false) {
  if (isSingleDecider) {
    // Trận đơn quyết định: 21 điểm, ăn điểm trực tiếp
    if (scoreA >= 21 && scoreA > scoreB) return "A";
    if (scoreB >= 21 && scoreB > scoreA) return "B";
    return null;
  }

  if (stage === "group") {
    // Vòng bảng: chạm 15 điểm
    if (scoreA >= 15 && scoreA > scoreB) return "A";
    if (scoreB >= 15 && scoreB > scoreA) return "B";
    return null;
  } else {
    // Vòng loại trực tiếp: chạm 15đ, nếu 14-14 cách biệt 2đ, max 18đ
    if (scoreA >= 18) return "A";
    if (scoreB >= 18) return "B";
    if (scoreA >= 15 && scoreA - scoreB >= 2) return "A";
    if (scoreB >= 15 && scoreB - scoreA >= 2) return "B";
    return null;
  }
}

// Tính kết quả tổng cuộc đối đầu giữa 2 đội
export function evaluateTeamMatch(match) {
  let winsA = 0;
  let winsB = 0;
  let ptsA = 0;
  let ptsB = 0;

  // 4 trận đôi
  for (let i = 0; i < 4; i++) {
    const sm = match.subMatches[i];
    if (!sm) continue;
    ptsA += Number(sm.scoreA || 0);
    ptsB += Number(sm.scoreB || 0);
    if (sm.winner === "A") winsA++;
    if (sm.winner === "B") winsB++;
  }

  let deciderWinner = null;
  if (match.stage === "knockout" && winsA === 2 && winsB === 2 && match.subMatches[4]) {
    const sm5 = match.subMatches[4];
    ptsA += Number(sm5.scoreA || 0);
    ptsB += Number(sm5.scoreB || 0);
    if (sm5.winner === "A") {
      winsA++;
      deciderWinner = "A";
    } else if (sm5.winner === "B") {
      winsB++;
      deciderWinner = "B";
    }
  }

  return { winsA, winsB, ptsA, ptsB, deciderWinner };
}

// Tính Bảng Xếp Hạng theo Điều lệ Mục V.2:
// Thắng 3đ, Hòa 2đ, Thua 1đ, Bỏ cuộc 0đ.
// Bằng điểm 2 đội -> Đối đầu trực tiếp.
// Bằng điểm >=3 đội -> Chỉ số phụ trong nhóm bằng điểm (Hiệu số hiệp -> Hiệu số điểm -> Đối đầu trực tiếp khi còn 2 đội -> Bốc thăm).
export function calculateGroupStandings(teams, groupMatches) {
  const stats = {};
  teams.forEach(t => {
    stats[t.id] = {
      team: t,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      forfeit: 0,
      tablePoints: 0,
      setsWon: 0,
      setsLost: 0,
      pointsFor: 0,
      pointsAgainst: 0
    };
  });

  const finishedMatches = groupMatches.filter(m => m.status === "finished");

  finishedMatches.forEach(m => {
    const sA = stats[m.teamAId];
    const sB = stats[m.teamBId];
    if (!sA || !sB) return;

    const { winsA, winsB, ptsA, ptsB } = evaluateTeamMatch(m);
    sA.played++;
    sB.played++;

    sA.setsWon += winsA;
    sA.setsLost += winsB;
    sB.setsWon += winsB;
    sB.setsLost += winsA;

    sA.pointsFor += ptsA;
    sA.pointsAgainst += ptsB;
    sB.pointsFor += ptsB;
    sB.pointsAgainst += ptsA;

    if (m.forfeitBy === "A") {
      sA.forfeit++;
      sA.tablePoints += 0;
      sB.won++;
      sB.tablePoints += 3;
    } else if (m.forfeitBy === "B") {
      sB.forfeit++;
      sB.tablePoints += 0;
      sA.won++;
      sA.tablePoints += 3;
    } else if (winsA > winsB) {
      sA.won++;
      sA.tablePoints += 3;
      sB.lost++;
      sB.tablePoints += 1;
    } else if (winsB > winsA) {
      sB.won++;
      sB.tablePoints += 3;
      sA.lost++;
      sA.tablePoints += 1;
    } else {
      sA.drawn++;
      sB.drawn++;
      sA.tablePoints += 2;
      sB.tablePoints += 2;
    }
  });

  const list = Object.values(stats);

  // Hàm đối đầu trực tiếp giữa 2 đội
  const getHeadToHead = (idA, idB) => {
    const m = finishedMatches.find(
      x => (x.teamAId === idA && x.teamBId === idB) || (x.teamAId === idB && x.teamBId === idA)
    );
    if (!m) return 0;
    const { winsA, winsB } = evaluateTeamMatch(m);
    if (m.forfeitBy === "A") return m.teamAId === idA ? 1 : -1;
    if (m.forfeitBy === "B") return m.teamBId === idA ? 1 : -1;
    if (winsA === winsB) return 0;
    const winnerId = winsA > winsB ? m.teamAId : m.teamBId;
    return winnerId === idA ? -1 : 1;
  };

  // Nhóm các đội theo điểm số để xử lý tie-breaker chuẩn điều lệ
  list.sort((a, b) => b.tablePoints - a.tablePoints);

  const resolved = [];
  let i = 0;
  while (i < list.length) {
    let j = i + 1;
    while (j < list.length && list[j].tablePoints === list[i].tablePoints) {
      j++;
    }
    const tiedGroup = list.slice(i, j);

    if (tiedGroup.length === 1) {
      resolved.push(tiedGroup[0]);
    } else if (tiedGroup.length === 2) {
      tiedGroup.sort((a, b) => {
        const h2h = getHeadToHead(a.team.id, b.team.id);
        if (h2h !== 0) return h2h;
        const setDiffA = a.setsWon - a.setsLost;
        const setDiffB = b.setsWon - b.setsLost;
        if (setDiffB !== setDiffA) return setDiffB - setDiffA;
        return (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst);
      });
      resolved.push(...tiedGroup);
    } else {
      // Từ 3 đội trở lên bằng điểm: chỉ tính kết quả trực tiếp giữa các đội bằng điểm
      const tiedIds = new Set(tiedGroup.map(x => x.team.id));
      const subStats = {};
      tiedGroup.forEach(x => {
        subStats[x.team.id] = { setDiff: 0, pointDiff: 0 };
      });
      finishedMatches.forEach(m => {
        if (tiedIds.has(m.teamAId) && tiedIds.has(m.teamBId)) {
          const { winsA, winsB, ptsA, ptsB } = evaluateTeamMatch(m);
          subStats[m.teamAId].setDiff += (winsA - winsB);
          subStats[m.teamBId].setDiff += (winsB - winsA);
          subStats[m.teamAId].pointDiff += (ptsA - ptsB);
          subStats[m.teamBId].pointDiff += (ptsB - ptsA);
        }
      });

      tiedGroup.sort((a, b) => {
        const sA = subStats[a.team.id];
        const sB = subStats[b.team.id];
        if (sB.setDiff !== sA.setDiff) return sB.setDiff - sA.setDiff;
        if (sB.pointDiff !== sA.pointDiff) return sB.pointDiff - sA.pointDiff;
        return getHeadToHead(a.team.id, b.team.id);
      });
      resolved.push(...tiedGroup);
    }
    i = j;
  }

  return resolved;
}

export const REGULATION_SECTIONS = [
  {
    title: "V.1. Thể thức thi đấu & Đăng ký đội hình",
    items: [
      "Mỗi cuộc đối đầu gồm 04 trận đôi theo thứ tự: Trận 1 Đôi Nữ → Trận 2 Đôi Nam → Trận 3 Đôi Nam Nữ → Trận 4 Đôi Nam Nữ.",
      "Mỗi VĐV được đăng ký tối đa không quá 02 trận trong một lượt thi đấu.",
      "HLV hoặc Đội trưởng phải đăng ký danh sách 04 trận đôi và thứ tự thi đấu đơn (nếu có) với trọng tài trước trận.",
      "Vòng bảng: Thi đấu 04 trận đôi, mỗi trận chạm 15 điểm, 08 điểm đổi sân.",
      "Vòng loại trực tiếp: Thi đấu 04 trận đôi chạm 15 điểm (08 điểm đổi sân; nếu 14-14 thắng cách biệt 02 điểm, tối đa 18 điểm).",
      "Nếu hòa 2-2 sau 04 trận đôi ở vòng loại trực tiếp: Thi đấu Trận 5 Đơn quyết định chạm 21 điểm (ăn điểm trực tiếp, nam gặp nam / nữ gặp nữ luân phiên mỗi 04 điểm, 11 điểm đổi sân)."
    ]
  },
  {
    title: "V.2. Cách tính điểm & Xếp hạng bảng đấu",
    items: [
      "Thắng trận: 03 điểm | Hòa trận: 02 điểm | Thua trận: 01 điểm | Bỏ cuộc: 0 điểm.",
      "Bỏ cuộc trận đôi tính thua 0-15; bỏ cuộc toàn đội tính thua 0-4 (các trận 0-15).",
      "Nếu 02 đội bằng điểm: Xét đối đầu trực tiếp giữa 02 đội.",
      "Nếu từ 03 đội trở lên bằng điểm: Chỉ tính kết quả đối đầu trực tiếp trong nhóm bằng điểm theo thứ tự: (1) Hiệu số hiệp thắng - thua; (2) Hiệu số điểm thắng - thua; (3) Khi còn lại 02 đội bằng chỉ số phụ thì xét lại đối đầu trực tiếp giữa 02 đội đó; (4) Bốc thăm."
    ]
  },
  {
    title: "VII. Luật thi đấu & Bóng thi đấu",
    items: [
      "Áp dụng luật thi đấu Pickleball hiện hành theo Quyết định số 494/QĐ-TDTTVN ngày 26/5/2025 của Cục Thể dục Thể thao Việt Nam ban hành.",
      "Bóng thi đấu: Sử dụng bóng thi đấu chính thức của Ban Tổ Chức công bố tại lễ bốc thăm."
    ]
  }
];
