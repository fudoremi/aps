/* ========================================
   stats.js — Stats Card (bottom-right)
   ======================================== */

(function () {
  // Expose for filter.js to update stats on filter change
  window.GIS.renderStats = renderStats;

  window.addEventListener('layersLoaded', function (e) {
    const loaded = e.detail;
    if (!loaded || loaded.length === 0) return;

    const banjir = loaded.find(r => r.name.includes('Banjir'));
    if (banjir) renderStats(banjir.data);
  });

  function renderStats(geojson) {
    const features = geojson.features || [];
    let tinggi = 0, sedang = 0, rendah = 0;
    let areaTinggi = 0, areaSedang = 0, areaRendah = 0;

    features.forEach(f => {
      if (!f.geometry) return;
      const p = f.properties.potensi || f.properties.Tingkat_Kerawanan || f.properties['Tingkat Ke'] || 'Rendah';
      // calculate area in square meters using turf, then convert to square km
      let a = 0;
      if (window.turf) {
        a = turf.area(f) / 1000000;
      }
      
      if (p === 'Tinggi') { tinggi++; areaTinggi += a; }
      else if (p === 'Sedang') { sedang++; areaSedang += a; }
      else { rendah++; areaRendah += a; }
    });

    const totalArea = areaTinggi + areaSedang + areaRendah;
    const body = document.getElementById('statsCardBody');
    if (!body || totalArea === 0) return;

    const pctT = (areaTinggi / totalArea * 100).toFixed(1);
    const pctS = (areaSedang / totalArea * 100).toFixed(1);
    const pctR = (areaRendah / totalArea * 100).toFixed(1);

    body.innerHTML = `
      <div class="stat-bar-group">
        <div class="stat-bar-header">
          <span class="stat-bar-label">Tinggi <span style="color:var(--accent-soft);font-weight:400">(${tinggi} zona)</span></span>
          <span class="stat-bar-value">${areaTinggi.toFixed(2)} km² · ${pctT}%</span>
        </div>
        <div class="stat-bar-track">
          <div class="stat-bar-fill stat-bar-fill-tinggi" data-w="${pctT}"></div>
        </div>
      </div>
      <div class="stat-bar-group">
        <div class="stat-bar-header">
          <span class="stat-bar-label">Sedang <span style="color:var(--accent-soft);font-weight:400">(${sedang} zona)</span></span>
          <span class="stat-bar-value">${areaSedang.toFixed(2)} km² · ${pctS}%</span>
        </div>
        <div class="stat-bar-track">
          <div class="stat-bar-fill stat-bar-fill-sedang" data-w="${pctS}"></div>
        </div>
      </div>
      <div class="stat-bar-group">
        <div class="stat-bar-header">
          <span class="stat-bar-label">Rendah <span style="color:var(--accent-soft);font-weight:400">(${rendah} zona)</span></span>
          <span class="stat-bar-value">${areaRendah.toFixed(2)} km² · ${pctR}%</span>
        </div>
        <div class="stat-bar-track">
          <div class="stat-bar-fill stat-bar-fill-rendah" data-w="${pctR}"></div>
        </div>
      </div>
      <div class="stat-summary-row">
        <span class="stat-summary-label">Total cakupan</span>
        <span class="stat-summary-value">${totalArea.toFixed(2)} km²</span>
      </div>
    `;

    // Animate bars (the ONLY animation in the UI)
    requestAnimationFrame(() => {
      body.querySelectorAll('.stat-bar-fill').forEach(el => {
        el.style.width = el.dataset.w + '%';
      });
    });
  }
})();
