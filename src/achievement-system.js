const ACHIEVEMENTS = [
  { id: 'first-step', title: 'First Steps', detail: 'Discover your first city location.', icon: '✦', reward: 25 },
  { id: 'city-curious', title: 'City Curious', detail: 'Discover five city locations.', icon: '⌖', reward: 50 },
  { id: 'city-explorer', title: 'City Explorer', detail: 'Discover ten city locations.', icon: '◇', reward: 75 },
  { id: 'tour-finished', title: 'Tour Finisher', detail: 'Complete the City Discovery Tour.', icon: '★', reward: 100 },
  { id: 'first-photo', title: 'Picture Perfect', detail: 'Collect your first photo expedition image.', icon: '▣', reward: 25 },
  { id: 'photographer', title: 'City Photographer', detail: 'Collect three photo expedition images.', icon: '▧', reward: 75 },
  { id: 'gallery-complete', title: 'Full Gallery', detail: 'Collect every photo expedition image.', icon: '▤', reward: 150 },
  { id: 'transit-fan', title: 'Transit Fan', detail: 'Visit the transit exchange landmark.', icon: '↗', reward: 50 },
  { id: 'night-owl', title: 'Night Explorer', detail: 'Explore the city after dark.', icon: '☾', reward: 50 },
  { id: 'all-rounder', title: 'All-Rounder', detail: 'Unlock five other achievements.', icon: '✧', reward: 125 }
];

export function createAchievementSystem({ onToast, onReward = () => {} }) {
  const unlocked = new Set();
  let totalReward = 0;
  let toastQueue = [];
  let showing = false;
  let disposed = false;
  let root = document.querySelector('#achievement-stack');
  if (!root) {
    root = document.createElement('div');
    root.id = 'achievement-stack';
    root.className = 'achievement-stack';
    root.setAttribute('aria-live', 'polite');
    document.body.appendChild(root);
  }

  function unlock(id) {
    const achievement = ACHIEVEMENTS.find(item => item.id === id);
    if (!achievement || unlocked.has(id)) return false;
    unlocked.add(id);
    totalReward += achievement.reward;
    onReward(achievement.reward);
    toastQueue.push(achievement);
    showNext();
    return true;
  }

  function showNext() {
    if (showing || !toastQueue.length || disposed) return;
    showing = true;
    const item = toastQueue.shift();
    const card = document.createElement('article');
    card.className = 'achievement-card';
    card.innerHTML = '<span class="achievement-icon">' + item.icon +
      '</span><div><small>ACHIEVEMENT UNLOCKED</small><strong>' + item.title +
      '</strong><p>' + item.detail + '</p></div><b>+$' + item.reward + '</b>';
    root.appendChild(card);
    requestAnimationFrame(() => card.classList.add('visible'));
    window.setTimeout(() => {
      card.classList.remove('visible');
      window.setTimeout(() => {
        card.remove();
        showing = false;
        showNext();
      }, 260);
    }, 3400);
    onToast('ACHIEVEMENT  ·  ' + item.title.toUpperCase() + '  ·  +$' + item.reward);
  }

  function evaluate(stats = {}) {
    const discoveries = Number(stats.discoveries) || 0;
    const photos = Number(stats.photos) || 0;
    if (discoveries >= 1) unlock('first-step');
    if (discoveries >= 5) unlock('city-curious');
    if (discoveries >= 10) unlock('city-explorer');
    if (stats.missionComplete) unlock('tour-finished');
    if (photos >= 1) unlock('first-photo');
    if (photos >= 3) unlock('photographer');
    if (stats.photoTotal > 0 && photos >= stats.photoTotal) unlock('gallery-complete');
    if (stats.transitVisited) unlock('transit-fan');
    if (stats.isNight) unlock('night-owl');
    if (unlocked.size >= 5) unlock('all-rounder');
  }

  function restore(ids) {
    if (!Array.isArray(ids)) return;
    ids.forEach(id => {
      const achievement = ACHIEVEMENTS.find(item => item.id === id);
      if (achievement && !unlocked.has(id)) {
        unlocked.add(id);
        totalReward += achievement.reward;
      }
    });
  }

  function getProgress() {
    return {
      unlocked: [...unlocked],
      total: ACHIEVEMENTS.length,
      completed: unlocked.size,
      reward: totalReward,
      remaining: ACHIEVEMENTS.length - unlocked.size
    };
  }

  function dispose() {
    disposed = true;
    toastQueue = [];
    root.querySelectorAll('.achievement-card').forEach(card => card.remove());
  }

  return { unlock, evaluate, restore, getProgress, dispose };
}
