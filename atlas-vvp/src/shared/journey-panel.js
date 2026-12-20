// Panel del viaje: lista de estaciones (salta al tocarlas), nota de escala y controles.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function journeyPanelHTML(J, { note = '', extra = '' } = {}) {
  if (!J) return '';
  const cur = J.zoneAt(Math.min(J.st.s, J.rail.L - 0.01));
  const list = J.zonesList.map((z, i) => `<li class="${z === cur ? 'cur' : ''} ${z.alert ? 'al' : ''}"><button type="button" data-z="${i}"><i style="background:${z.map || '#64748b'}"></i><span><b>${esc(z.name)}</b>${z === cur ? `<small>${esc(z.sub)}</small>` : ''}</span></button></li>`).join('');
  return `${extra}<div class="card"><div class="eyebrow">Estaciones del recorrido</div><ol class="jlist">${list}</ol></div>
    <p class="hint">Avanza con ▶ o la barra inferior. <b>Arrastra</b> sobre la escena para mirar alrededor. Toca una estación para saltar a ella.</p>
    ${note ? `<p class="small muted">${esc(note)}</p>` : ''}`;
}
export function bindJourneyPanel(J) {
  if (!J) return;
  document.querySelectorAll('#panelBody .jlist button').forEach(b => b.onclick = () => {
    const z = J.zonesList[+b.dataset.z];
    J.st.s = Math.max(0, z.s0 + 0.01); J.st.playing = true;
  });
}
