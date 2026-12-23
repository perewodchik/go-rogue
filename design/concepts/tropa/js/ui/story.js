// Сцена сюжета: место на весь экран, говорящий крупно, одна реплика за раз. Тексты сцен: T.stories в js/data/world.js.
(() => {
  const T = window.Tropa, { $, $$, esc, t } = T;
  T.startStory = async step => {
    const S = T.stories[step.id], stage = $('#stage'), art = T.district(S.place).art, seen = []; document.body.classList.add('at-table'); stage.hidden = false; $('#page').inert = $('#nav').inert = true; if (T.state.set.theme === 'auto') T.applyTheme(S.place);
    let dead = false, level = null;
    const end = done => { if (dead) return; dead = true; T.closeStory = null;
      if (done) { if (!T.isDone(step.id)) T.justDone = step.id; T.finish(step.id); if (level) { T.justDone = T.from = null; T.skipTo(level); } }
      stage.hidden = true; stage.innerHTML = ''; stage.className = ''; $('#page').inert = $('#nav').inert = false; document.body.classList.remove('at-table'); T.go('trail'); };
    stage.className = 'tale-stage'; stage.innerHTML = `<div class="tale-bg" style="background-image:url(${T.img(art)})"></div><button class="leave skip">${esc(t('Пропустить'))}</button><div class="cast"></div><div class="speech" aria-live="polite"></div>`; $('.skip', stage).onclick = () => end(true); T.closeStory = () => end(false);
    const cast = $('.cast', stage), box = $('.speech', stage), next = html => new Promise(r => { box.innerHTML = html; $('button', box).focus({ preventScroll: true }); box.onclick = e => { const b = e.target.closest('button'); if (b) r(b.dataset.v); }; });
    const speak = async (who, text, last) => { const p = T.people[who], name = esc(t(p.name));
      if (!seen.includes(who)) { seen.push(who); cast.insertAdjacentHTML('beforeend', `<img class="${seen.length % 2 ? 'left' : 'right'}" data-who="${who}" src="${T.img(p.img)}" alt="${name}">`); }
      $$('img', cast).forEach(i => i.classList.toggle('quiet', i.dataset.who !== who));
      return next(`<b class="name" style="--c:${p.color}">${name}</b><p>${esc(t(text))}</p><button class="go" data-v="1">${esc(last ? t('В путь') : t('Дальше'))}</button>`); };
    for (let i = 0; i < S.lines.length; i++) { const l = S.lines[i], last = i === S.lines.length - 1;
      if (!l.ask) await speak(l.who, l.t, last);
      else for (let q = l; q;) { const a = await next(`<b class="name you">${esc(T.user?.name || t(T.state.hero.name))}</b><div class="opts">${q.ask.map((o, k) => `<button class="opt" data-v="${k}">${esc(t(o[0]))}</button>`).join('')}</div>`); if (dead) return;
        const [, said, then] = q.ask[+a], more = then?.ask ? then : null; await speak(q.who, said, last && !more); if (dead) return; if (typeof then === 'string') level = then; q = more; }
      if (dead) return; }
    end(true);
  };
})();
