/* ========================================
   layers.js — GeoJSON Loading + Sidebar Controls
   ======================================== */

(function () {
  const { map, baseMaps } = window.GIS;

  const FLOOD_COLORS = {
    Tinggi: '#d6453d',
    Sedang: '#e8a838',
    Rendah: '#3ea06b'
  };

  // ===== STYLE FUNCTIONS =====
  function styleBanjir(feature) {
    const p = feature.properties.Tingkat_Kerawanan || feature.properties['Tingkat Ke'] || feature.properties.potensi || 'Rendah';
    return {
      fillColor: FLOOD_COLORS[p] || '#3ea06b',
      weight: 0, // No stroke to completely eliminate grid artifacts
      opacity: 0,
      color: FLOOD_COLORS[p] || '#3ea06b',
      fillOpacity: 0.7 // Slightly more transparent so basemap labels remain readable
    };
  }

  function styleDAS() {
    return {
      fillColor: 'rgba(63,181,197,0.06)',
      weight: 1.5,
      opacity: 0.7,
      color: '#3fb5c5',
      fillOpacity: 0.06,
      dashArray: '6 3'
    };
  }

  function styleSungai() {
    return {
      color: '#4fa8d9',
      weight: 2,
      opacity: 0.85
    };
  }

  function styleBatas() {
    return {
      fillColor: 'transparent',
      weight: 3.5,
      opacity: 1.0,
      color: '#facc15', // Standout yellow color for visibility on dark map
      fillOpacity: 0,
      dashArray: '12 6',
      lineCap: 'round'
    };
  }

  // ===== POPUP =====
  function buildPopup(layerName, props, latlng = null) {
    if (layerName === 'Potensi Banjir') {
      const kecamatan = props.KECAMATAN || props.kecamatan || 'wilayah ini';
      const potensi = props.Tingkat_Kerawanan || props['Tingkat Ke'] || props.potensi || 'Rendah';
      const skor = props.Total_Skor ? Math.round(props.Total_Skor) : '-';
      
      let desc = '';
      let color = '';
      if (potensi === 'Tinggi') {
        desc = 'Area ini <b>sangat rawan</b> genangan air & banjir. Waspada tinggi, pastikan saluran drainase lancar dan aman!';
        color = '#ef4444'; // Red
      } else if (potensi === 'Sedang') {
        desc = 'Area ini punya <b>risiko menengah</b> terhadap genangan. Tetap pantau cuaca & jaga kebersihan saluran air sekitar.';
        color = '#f59e0b'; // Amber
      } else {
        desc = 'Area ini <b>relatif aman</b> dari genangan banjir utama. Tetap pertahankan daerah resapan air agar lingkungan asri.';
        color = '#10b981'; // Emerald
      }

      const icon = potensi === 'Tinggi' ? '🚨' : potensi === 'Sedang' ? '⚠️' : '✅';

      return `
        <div style="font-family: 'Inter', sans-serif; min-width: 230px; padding: 2px;">
          <!-- Header (Risk Level) -->
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 14px;">
            <div style="background: ${color}1A; color: ${color}; width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 18px; box-shadow: 0 2px 4px ${color}15;">
              ${icon}
            </div>
            <div>
              <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.8px; color: #64748b; font-weight: 700;">Status Kerawanan</div>
              <div style="font-size: 16px; font-weight: 800; color: ${color}; margin-top: 1px; letter-spacing: -0.3px;">
                Resiko ${potensi}
              </div>
            </div>
          </div>
          
          <!-- Location Info -->
          <div style="margin-bottom: 14px; display: flex; align-items: flex-start; gap: 8px;">
            <div style="font-size: 14px; margin-top: 2px; color: #94a3b8;">📍</div>
            <div>
              <div style="font-size: 11px; color: #94a3b8; font-weight: 500;">Area Terdampak</div>
              <div style="font-size: 13px; font-weight: 600; color: #1e293b;">Kecamatan ${kecamatan}</div>
            </div>
          </div>

          <!-- Advisory Message -->
          <div style="background: linear-gradient(145deg, #f8fafc, #f1f5f9); padding: 12px 14px; border-radius: 8px; font-size: 12px; color: #334155; line-height: 1.6; border-left: 3px solid ${color};">
            ${desc}
          </div>
          
          <!-- Footer Stats -->
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 14px; font-size: 10px; color: #94a3b8; border-top: 1px dashed #cbd5e1; padding-top: 8px;">
            <span style="font-weight: 600; color: #64748b;">Skor Analisis: <b style="color: #0f172a;">${skor}</b></span>
            <span style="display: flex; align-items: center; gap: 3px;">
              <span style="width: 6px; height: 6px; background-color: #22c55e; border-radius: 50%; display: inline-block;"></span>
              Live Data
            </span>
          </div>
        </div>
      `;
    }

    // Default table for other layers (like Sungai)
    let rows = '';
    const skip = [
      'potensi', 'NAMOBJ', 'FCODE', 'METADATA', 'SRS_ID', 'KDBBPS', 'KDCBPS', 'KDCPUM', 
      'KDEBPS', 'KDEPUM', 'KDPBPS', 'KDPKAB', 'KDPPUM', 'LUASWH', 'TIPADM', 'WADMKC', 
      'WADMKD', 'WADMKK', 'WADMPR', 'WIADKC', 'WIADKK', 'WIADPR', 'WIADKD', 
      'SHAPE_Length', 'SHAPE_Area', 'layer', 'REMARK_2'
    ];

    for (const [key, val] of Object.entries(props)) {
      if (skip.includes(key)) continue;
      if (val === null || val === undefined || val === '') continue;
      rows += `<div style="display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #f1f5f9; font-size: 12px;">
                 <span style="color: #64748b; font-weight: 500;">${key}</span>
                 <span style="color: #0f172a; font-weight: 600; text-align: right; max-width: 65%; word-break: break-word;">${val}</span>
               </div>`;
    }

    return `
      <div style="font-family: 'Inter', sans-serif; min-width: 180px;">
        <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 2px solid #3b82f6;">${layerName}</div>
        ${rows}
      </div>
    `;
  }

  function onEachFeature(layerName) {
    return function (feature, layer) {
      // User requested to remove all popups/cards on click
    };
  }

  // ===== LAYER DEFINITIONS =====
  const LAYER_DEFS = [
    { file: 'potensi_banjir.geojson', name: 'Potensi Banjir', styleFn: styleBanjir, color: null, lineStyle: null },
    { file: 'batas_das.geojson', name: 'Daerah Aliran Sungai', styleFn: styleDAS, color: '#3fb5c5', lineStyle: 'dashed' },
    { file: 'sungai.geojson', name: 'Jaringan Sungai', styleFn: styleSungai, color: '#3d8ecc', lineStyle: 'solid' },
    { file: 'batas_administrasi.geojson', name: 'Batas Administrasi Kota', styleFn: styleBatas, color: '#facc15', lineStyle: 'dashed' }
  ];

  const loadedLayers = {};

  async function loadLayer(def) {
    try {
      const res = await fetch(`geojson/${def.file}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const layer = L.geoJSON(data, {
        style: def.styleFn,
        onEachFeature: onEachFeature(def.name),
        pointToLayer: function(feature, latlng) {
          // Hide stray Point geometries generated by GIS clipping
          return L.circleMarker(latlng, { radius: 0, opacity: 0, fillOpacity: 0 });
        }
      }).addTo(map);
      loadedLayers[def.name] = { layer, data };
      return { name: def.name, layer, data };
    } catch (err) {
      console.warn(`Failed: ${def.file}`, err);
      return null;
    }
  }

  // ===== BUILD SIDEBAR LAYER LIST =====
  function buildLayerToggles() {
    const list = document.getElementById('layerList');
    if (!list) return;

    LAYER_DEFS.forEach(def => {
      if (def.fixed) return; // Do not create a toggle for fixed layers

      const row = document.createElement('div');
      row.className = 'layer-row active';
      row.dataset.layer = def.name;

      let swatchHtml = '';
      if (def.color) {
        const style = def.lineStyle === 'dashed'
          ? `border-top: 2px dashed ${def.color}; background: transparent; height: 0;`
          : `background: ${def.color};`;
        swatchHtml = `<span class="layer-swatch" style="${style}"></span>`;
      }

      row.innerHTML = `
        <span class="layer-check"></span>
        ${swatchHtml}
        <span class="layer-name">${def.name}</span>
      `;

      row.addEventListener('click', () => {
        const entry = loadedLayers[def.name];
        if (!entry) return;

        const isActive = row.classList.contains('active');
        if (isActive) {
          map.removeLayer(entry.layer);
          row.classList.remove('active');
        } else {
          map.addLayer(entry.layer);
          row.classList.add('active');
        }
      });

      list.appendChild(row);
    });
  }

  // ===== BUILD BASEMAP SELECTOR =====
  function buildBasemapSelector() {
    const list = document.getElementById('basemapList');
    if (!list) return;

    // Tambahkan class container untuk grid
    list.className = 'basemap-grid';

    let currentBase = 'OpenStreetMap';

    // Koordinat tile Sorong (Zoom: 10, X: 885, Y: 514) untuk thumbnail
    const thumbs = {
      'OpenStreetMap': 'https://a.tile.openstreetmap.org/10/885/514.png',
      'CartoDB Dark': 'https://a.basemaps.cartocdn.com/dark_all/10/885/514.png',
      'Satelit (Esri)': 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/10/514/885'
    };

    Object.entries(baseMaps).forEach(([name, tileLayer]) => {
      const item = document.createElement('div');
      item.className = 'basemap-item' + (name === currentBase ? ' active' : '');
      
      const thumbUrl = thumbs[name] || '';
      
      item.innerHTML = `
        <div class="basemap-thumb" style="background-image: url('${thumbUrl}');"></div>
        <div class="basemap-name">${name}</div>
      `;

      item.addEventListener('click', () => {
        // Remove all basemaps
        Object.values(baseMaps).forEach(tl => { if (map.hasLayer(tl)) map.removeLayer(tl); });
        tileLayer.addTo(map);
        list.querySelectorAll('.basemap-item').forEach(r => r.classList.remove('active'));
        item.classList.add('active');
      });

      list.appendChild(item);
    });
  }

  // ===== STATS TOGGLE =====
  // removed initStatsToggle

  // ===== SIDEBAR TOGGLE =====
  function initSidebarToggle() {
    const btn = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('sidebar');
    if (!btn || !sidebar) return;

    btn.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
      // Invalidate map size after transition
      setTimeout(() => map.invalidateSize(), 220);
    });

    // Mobile: show bottom sheet instead
    if (window.innerWidth <= 768) {
      const overlay = document.getElementById('bottomSheetOverlay');
      const sheet = document.getElementById('bottomSheet');
      const content = document.getElementById('bottomSheetContent');

      if (overlay && sheet && content) {
        // Clone sidebar content into bottom sheet
        const sidebarInner = document.querySelector('.sidebar-inner');
        if (sidebarInner) {
          content.innerHTML = sidebarInner.innerHTML;
        }

        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          overlay.classList.toggle('show');
          sheet.classList.toggle('show');
        });

        overlay.addEventListener('click', () => {
          overlay.classList.remove('show');
          sheet.classList.remove('show');
        });
      }
    }
  }

  // ===== INIT =====
  async function init() {
    buildLayerToggles();
    buildBasemapSelector();
    initSidebarToggle();

    const results = await Promise.all(LAYER_DEFS.map(loadLayer));
    const loaded = results.filter(Boolean);

    // Initialize Lucide icons
    if (window.lucide) lucide.createIcons();

    // Dispatch for stats & filter
    window.GIS.loadedLayers = loadedLayers;
    window.GIS.FLOOD_COLORS = FLOOD_COLORS;
    window.GIS.styleBanjir = styleBanjir;
    window.GIS.onEachBanjirFeature = onEachFeature('Potensi Banjir');
    window.GIS.styleSungai = styleSungai;
    window.GIS.onEachSungaiFeature = onEachFeature('Jaringan Sungai');
    window.dispatchEvent(new CustomEvent('layersLoaded', { detail: loaded }));
  }

  init();
})();
