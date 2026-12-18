// The starlight text alone, without WebGL, so its timing can be filmed (test/text.sh).
import { quoteStars } from '../src/quotefx.js';
import { starButton } from '../src/button.js';
const $ = s => document.querySelector(s);
window.go = (txt, by) => { const fx = quoteStars(false), t = $('#qt'); let d = 1; for (const w of txt.split(' ')) { const s = document.createElement('span'); s.textContent = w; s.style.animationDelay = d.toFixed(2) + 's'; d += .16; t.append(s, ' ') } $('#qa').textContent = '— ' + by; $('#qa').style.animationDelay = (d + .5) + 's'; $('#quote').classList.add('on'); fx.gather([...t.children]) };
window.title = () => { const h1 = $('h1'), line = document.createElement('span'); line.className = 'ln'; const w = h1.textContent.trim().split(' '); h1.textContent = ''; h1.append(line); w.forEach((x, i) => { const s = document.createElement('span'); s.textContent = x; s.style.animationDelay = (.9 + i * .4) + 's'; line.append(s, ' ') }); h1.classList.add('go'); quoteStars(false, { budget: 1200, glints: .16 }).gather([...line.children]) };
window.btn = () => starButton($('#wisdom'), { calm: false });
