// Trim: two sliders choose the first and last track point to keep. The parts to be removed are shown in red
// on the map, and "Save trim" writes the shortened track to the GPX file.

(() => {
  const { map, state, apply, onChange } = editor;
  const algo = trackAlgorithms;
  const $ = id => document.getElementById(id);

  const startEl = $('trimStart'), endEl = $('trimEnd');
  const saveBtn = $('trimSave'), resetBtn = $('trimReset');
  const preview = L.layerGroup().addTo(map);
  let points = [];  // the real points of the current track, without break markers

  const first = () => +startEl.value;
  const last = () => +endEl.value;

  function pointLabel(i) {
    const p = points[i];
    const when = p.time ? ` · ${new Date(p.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : '';
    return `point ${(i + 1).toLocaleString()}${when}`;
  }

  function drawPreview() {
    preview.clearLayers();
    const removed = [points.slice(0, first() + 1), points.slice(last())];
    removed.forEach(part => {
      if (part.length > 1) {
        L.polyline(part.map(p => [p.lat, p.lon]), { color: '#ef4444', weight: 5, dashArray: '6 6' }).addTo(preview);
      }
    });
    [[first(), 'Start'], [last(), 'End']].forEach(([i, label]) => {
      L.circleMarker([points[i].lat, points[i].lon], {
        radius: 7, color: '#fff', weight: 2, fillColor: '#f59e0b', fillOpacity: 1,
      }).bindTooltip(`${label} of trimmed track`).addTo(preview);
    });
  }

  function update() {
    // The handles can never cross: at least one point is always kept.
    if (first() >= last()) {
      if (document.activeElement === startEl) startEl.value = last() - 1;
      else endEl.value = first() + 1;
    }
    const removedStart = first(), removedEnd = points.length - 1 - last();
    $('trimStartLabel').textContent = pointLabel(first());
    $('trimEndLabel').textContent = pointLabel(last());
    const changed = removedStart > 0 || removedEnd > 0;
    saveBtn.disabled = resetBtn.disabled = !changed;
    $('trimSummary').textContent = changed
      ? `Removes ${removedStart.toLocaleString()} point(s) from the start and ${removedEnd.toLocaleString()} from the end.`
      : 'Drag the handles to choose what to keep. Removed parts show in red on the map.';
    drawPreview();
  }

  // Sliders restart at the full track whenever the track changes.
  function reset() {
    points = state.track.filter(p => !p._break);
    const usable = points.length >= 2;
    $('trimControls').classList.toggle('d-none', !usable);
    $('trimEmpty').classList.toggle('d-none', usable);
    preview.clearLayers();
    if (!usable) return;
    startEl.max = endEl.max = points.length - 1;
    startEl.value = 0;
    endEl.value = points.length - 1;
    update();
  }

  saveBtn.addEventListener('click', async () => {
    const removed = first() + points.length - 1 - last();
    await apply({
      track: algo.trim(state.track, first(), last()),
      message: `Trimmed: removed ${removed.toLocaleString()} point(s). The file has been updated.`,
    });
  });
  resetBtn.addEventListener('click', reset);
  startEl.addEventListener('input', update);
  endEl.addEventListener('input', update);
  onChange(reset);
})();
