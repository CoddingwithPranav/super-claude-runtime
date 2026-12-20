// Model-sheet views: the Old Whale from every side and distance, then the pod.
const S = [];
const v = (name, cam, at, fov, extra = {}) => S.push({ name, cam, at, fov, ...extra });
v('old-side', [0, 4, 300], [-12, 2, 0], 30);
v('old-34front', [190, 50, 210], [-10, 0, 0], 30);
v('old-front', [260, 18, 20], [0, 2, 0], 26);
v('old-34rear-high', [-200, 140, 170], [-5, 0, 0], 30);
v('old-below', [40, -230, 120], [-10, 0, 0], 32);
v('old-top', [0, 330, 10], [-10, 0, 0], 30, { state: {} });
v('old-head-close', [70, 12, 50], [30, 2, 8], 30);
v('old-fin-close', [20, -20, 80], [-25, -15, 18], 34, { phase: 2.0 });
v('old-garden', [-5, 60, 70], [-10, 14, 0], 30);
v('old-speck', [0, 30, 4800], [0, 0, 0], 30, { ink: 0.35 });
v('old-closed-fins', [0, 4, 300], [-12, 2, 0], 30, { spread: 0, phase: 2.6 });
window.SHEET_VIEWS = S;
export default S;
