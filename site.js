const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function showIntro() {
  if (reducedMotion.matches || location.hash) return;
  try {
    if (sessionStorage.getItem('insoft-intro')) return;
    sessionStorage.setItem('insoft-intro', 'seen');
  } catch {
    // The intro can still run when storage is unavailable.
  }

  const intro = document.querySelector('#intro');
  const dismiss = () => {
    intro.hidden = true;
    document.removeEventListener('focusin', dismiss);
    document.removeEventListener('pointerdown', dismiss);
  };
  intro.addEventListener('animationend', dismiss, { once: true });
  document.addEventListener('focusin', dismiss, { once: true });
  document.addEventListener('pointerdown', dismiss, { once: true });
  intro.hidden = false;
  setTimeout(dismiss, 1300);
}

function startParticles() {
  const canvas = document.querySelector('#particles');
  const context = canvas.getContext('2d');
  if (!context) return;

  const heroArt = document.querySelector('.hero-art');
  const pointer = { x: 0, y: 0, active: false };
  let particles = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastTime = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;

    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);

    const count = Math.min(122, Math.max(32, Math.round(width * height / 10500)));
    const columns = Math.max(1, Math.round(Math.sqrt(count * width / height)));
    const rows = Math.ceil(count / columns);
    particles = Array.from({ length: count }, (_, index) => {
      const x = ((index % columns) + .16 + Math.random() * .68) * width / columns;
      const y = (Math.floor(index / columns) + .16 + Math.random() * .68) * height / rows;
      return { x, y, homeX: x, homeY: y, dx: 0, dy: 0, phase: Math.random() * 6.28, size: 1.1 + Math.random() * 1.25 };
    });
  }

  function render(now) {
    const step = lastTime ? Math.min((now - lastTime) / 16.67, 2) : 1;
    lastTime = now;
    context.clearRect(0, 0, width, height);

    for (const dot of particles) {
      const homeX = dot.homeX + Math.cos(now / 1750 + dot.phase) * 7;
      const homeY = dot.homeY + Math.sin(now / 1950 + dot.phase) * 7;
      dot.dx += (homeX - dot.x) * .014 * step;
      dot.dy += (homeY - dot.y) * .014 * step;

      if (pointer.active) {
        const x = dot.x - pointer.x;
        const y = dot.y - pointer.y;
        const distance = Math.hypot(x, y);
        const radius = 135;
        if (distance < radius && distance > .1) {
          const force = (1 - distance / radius) ** 2 * 4.2 * step;
          dot.dx += x / distance * force;
          dot.dy += y / distance * force;
        }
      }
      const drag = .84 ** step;
      dot.dx *= drag;
      dot.dy *= drag;
      dot.x += dot.dx * step;
      dot.y += dot.dy * step;
    }

    const connection = 80;
    context.lineWidth = .8;
    for (let index = 0; index < particles.length; index++) {
      const dot = particles[index];
      for (let other = index + 1; other < particles.length; other++) {
        const neighbour = particles[other];
        const distance = Math.hypot(dot.x - neighbour.x, dot.y - neighbour.y);
        if (distance >= connection) continue;
        context.beginPath();
        context.moveTo(dot.x, dot.y);
        context.lineTo(neighbour.x, neighbour.y);
        context.strokeStyle = `rgba(0, 94, 167, ${.36 * (1 - distance / connection)})`;
        context.stroke();
      }

      context.beginPath();
      context.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
      context.fillStyle = index % 5 === 0 ? '#058f9b9c' : '#17579f79';
      context.fill();
    }

    frame = requestAnimationFrame(render);
  }

  function updateAnimation() {
    const shouldRun = !reducedMotion.matches && !document.hidden;
    if (shouldRun && !frame) {
      resize();
      lastTime = 0;
      frame = requestAnimationFrame(render);
    } else if (!shouldRun && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      pointer.active = false;
      context.clearRect(0, 0, width, height);
    }
  }

  function clearPointer() { pointer.active = false; }

  addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', clearPointer);
  addEventListener('blur', clearPointer);
  addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', updateAnimation);
  reducedMotion.addEventListener('change', updateAnimation);

  heroArt.addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    const rect = heroArt.getBoundingClientRect();
    heroArt.style.setProperty('--light-x', `${event.clientX - rect.left}px`);
    heroArt.style.setProperty('--light-y', `${event.clientY - rect.top}px`);
  }, { passive: true });

  updateAnimation();
}

function updateNavigation() {
  const header = document.querySelector('.topbar');
  const progress = document.querySelector('.scroll-progress');
  const links = [...header.querySelectorAll('nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  let pending = false;

  function update() {
    pending = false;
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    const amount = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
    progress.style.transform = `scaleX(${amount})`;
    const offset = header.offsetHeight + 50;
    const current = amount >= .999 ? sections.at(-1) : sections.findLast(section => section.getBoundingClientRect().top <= offset);
    links.forEach((link, index) => {
      if (sections[index] === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function scheduleUpdate() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(update);
    }
  }

  addEventListener('scroll', scheduleUpdate, { passive: true });
  addEventListener('resize', scheduleUpdate, { passive: true });
  new ResizeObserver(scheduleUpdate).observe(document.body);
  update();
}

function setupEnquiry() {
  const form = document.querySelector('#enquiry');
  const topic = form.elements.namedItem('topic');
  const draft = document.querySelector('#draft');
  const message = document.querySelector('#draft-message');
  const status = document.querySelector('#draft-status');
  form.hidden = false;

  for (const link of document.querySelectorAll('[data-enquiry]')) {
    link.addEventListener('click', () => {
      topic.value = link.dataset.enquiry;
      draft.hidden = true;
      status.textContent = '';
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const fields = new Map([
      ['topic', 'Enquiry about'], ['name', 'Name'], ['email', 'Email'],
      ['company', 'Company'], ['phone', 'Phone'], ['message', '\nMessage'],
    ]);
    message.value = [...fields].map(([name, label]) => {
      const value = data.get(name).trim();
      return value ? `${label}: ${value}` : '';
    }).filter(Boolean).join('\n');
    draft.hidden = false;
    status.textContent = '';
    message.focus();
  });

  document.querySelector('#copy-draft').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      status.textContent = 'Message copied.';
    } catch {
      message.focus();
      message.select();
      status.textContent = 'Message selected. Use your device’s Copy command.';
    }
  });
}

showIntro();
setupEnquiry();
updateNavigation();
startParticles();
