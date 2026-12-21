// Chapters under the video: click to jump, and a progress line that follows playback.
const video = document.getElementById('demo');
const chapters = [...document.querySelectorAll('.chapters button')];
const start = chapters.map((b) => Number(b.dataset.t));

function update() {
  const t = video.currentTime;
  const end = video.duration || 94.8;
  chapters.forEach((b, i) => {
    const from = start[i], to = start[i + 1] ?? end;
    b.style.setProperty('--p', Math.min(Math.max((t - from) / (to - from), 0), 1));
    if (t >= from && t < to) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
}
function follow() {
  update();
  if (!video.paused && !video.ended) requestAnimationFrame(follow);
}
video.addEventListener('play', follow);
video.addEventListener('seeked', update);
video.addEventListener('pause', update);

chapters.forEach((b, i) => b.addEventListener('click', () => {
  video.currentTime = start[i];
  video.play().catch(() => {});
  if (video.getBoundingClientRect().top < 0) video.scrollIntoView({block: 'start'});
}));
