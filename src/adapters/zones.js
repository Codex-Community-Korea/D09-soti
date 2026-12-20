export const zones = {
  zone_plaza: { name: '중앙 광장', mark: '✦', description: '매일 밤 울리던 시계탑 종이 어젯밤 멎었다.' },
  zone_clocktower: { name: '시계탑 거리', mark: '◷', description: '종탑 아래에서 시계공이 손에 묻은 기름을 닦고 있다.' },
  zone_mansion: { name: '붉은 벽돌 저택', mark: '◇', description: '저택의 기록실에는 오래된 우편물이 쌓여 있다.' },
  zone_harbor: { name: '안개 낀 항구', mark: '≈', description: '부두 창고의 출입 기록에는 도장 자국이 남아 있다.' },
  zone_antique: { name: '구시가지 골동품점', mark: '♧', description: '유리 진열장 속 작은 물건들이 저마다 사연을 품고 있다.' },
  zone_topfloor: { name: '시계탑 최상층', mark: '✺', description: '종이 멎은 밤의 기록을 책상 위에 펼쳐 보자.' },
};

export const startingZones = Object.keys(zones).filter(id => id !== 'zone_topfloor');
