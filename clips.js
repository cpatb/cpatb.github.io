// Silent looping clips: play only while on screen, always with a pause button,
// and stay still for people who ask their device for less motion.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.clip').forEach(box => {
  const v = box.querySelector('video'), b = document.createElement('button');
  let wanted = !still;
  const label = () => { b.textContent = v.paused ? 'Play' : 'Pause'; b.setAttribute('aria-label', b.textContent + ' clip: ' + v.getAttribute('aria-label')); };
  b.type = 'button'; b.className = 'playpause'; box.append(b);
  b.onclick = () => { wanted = v.paused; wanted ? v.play() : v.pause(); };
  v.addEventListener('play', label); v.addEventListener('pause', label); label();
  new IntersectionObserver(([e]) => e.isIntersecting && wanted ? v.play().catch(() => {}) : v.pause(), { threshold: 0.2 }).observe(v);
});
