/* Logik halaman tandatangan tetamu & VIP. window.SC_IS_VIP = true untuk halaman VIP. */
(function () {
  const C = window.SC_CONFIG, VIP = !!window.SC_IS_VIP;
  const $ = (s) => document.querySelector(s);
  const pad = new SigPad($('#pad'), VIP ? { color: '#ffe7a3', width: 6, glow: 'rgba(255,200,61,.9)' } : {});
  const hint = $('.hint'), go = $('#go'), nameIn = $('#name');
  if (VIP) nameIn.value = C.vip.name;
  document.title = (VIP ? 'VIP · ' : 'Tandatangan · ') + C.event.title;
  $('#mode').textContent = SC.mode === 'online' ? '● Online' : '● Mod uji (satu komputer)';

  const toast = (m) => { const t = $('.toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 5000); };
  SC.onError = (e) => toast('Ralat sambungan: ' + (e.message || e));
  SC.ready.catch(e => toast(e.message));

  pad.onchange = () => { hint.classList.toggle('hide', pad.strokes.length > 0); go.disabled = pad.isEmpty(); };
  pad.onchange();
  $('#clear').onclick = () => pad.clear();
  $('#undo').onclick = () => pad.undo();

  go.onclick = async () => {
    if (pad.isEmpty()) return;
    if (VIP && !confirm('Hantar tandatangan VIP dan mulakan paparan Selamat Datang?')) return;
    go.disabled = true;
    const img = pad.toPNG(VIP ? 700 : 520, VIP ? 280 : 200);
    const name = nameIn.value.trim().slice(0, 40);
    try {
      if (VIP) await SC.setState({ phase: 'reveal', vipImg: img, vipName: name || C.vip.name });
      else await SC.addSignature({ name, img });
      $('#thImg').src = img;
      const th = $('.thanks'); th.classList.add('show');
      const thImg = $('#thImg'); thImg.style.animation = 'none'; thImg.offsetHeight; thImg.style.animation = '';
      if (!VIP) setTimeout(() => { th.classList.remove('show'); pad.clear(); nameIn.value = ''; }, 3200);
    } catch (e) {
      toast('Gagal hantar: ' + (e.message || e)); go.disabled = false;
    }
  };
  if (VIP) $('#again').onclick = () => { $('.thanks').classList.remove('show'); pad.clear(); };
})();
