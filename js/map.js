// js/map.js - Leaflet Interactive Map for Chumphon Brain Drain Analytics
import { chumphonDistrictsData } from './data.js';

let map;
let markers = [];

export function initChumphonMap(onDistrictSelect) {
  // Center map at Chumphon province coordinates
  const chumphonCenter = [10.3000, 99.0500];
  
  map = L.map('chumphon-map', {
    center: chumphonCenter,
    zoom: 9,
    zoomControl: true,
    scrollWheelZoom: false
  });

  // OpenStreetMap Tile Layer with clean tone
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 18
  }).addTo(map);

  // Render markers and circles for each district
  Object.keys(chumphonDistrictsData).forEach(key => {
    const d = chumphonDistrictsData[key];
    
    // Color scheme based on brain drain risk status
    let fillColor = "#D97706"; // Amber (Medium)
    if (d.riskStatus === 'high') fillColor = "#DC2626"; // Red (High Risk)
    if (d.riskStatus === 'low') fillColor = "#10B981"; // Emerald Green

    // Circle Marker
    const circle = L.circleMarker([d.lat, d.lng], {
      radius: Math.max(12, d.brainDrainRate / 3.5),
      fillColor: fillColor,
      color: "#FFFFFF",
      weight: 2,
      opacity: 1,
      fillOpacity: 0.75
    }).addTo(map);

    // Custom Tooltip Popup
    const popupContent = `
      <div class="p-2 font-prompt text-slate-800">
        <h4 class="font-bold text-base text-blue-900 border-b pb-1 mb-1">${d.name}</h4>
        <div class="text-xs space-y-1">
          <p><span class="font-semibold text-slate-600">อัตราการสมองไหล:</span> <span class="font-bold text-red-600">${d.brainDrainRate}%</span></p>
          <p><span class="font-semibold text-slate-600">รายได้เฉลี่ยในพื้นที่:</span> ${d.avgIncomeLocal.toLocaleString()} บาท</p>
          <p><span class="font-semibold text-slate-600">รายได้ผู้ย้ายออก:</span> ${d.avgIncomeOutflow.toLocaleString()} บาท</p>
          <p><span class="font-semibold text-slate-600">อุตสาหกรรมหลัก:</span> ${d.keyIndustries.slice(0, 2).join(', ')}</p>
        </div>
        <button class="select-district-btn mt-2 w-full bg-blue-900 hover:bg-blue-800 text-white text-xs py-1 rounded shadow transition" data-district="${key}">
          <i class="fas fa-chart-line mr-1"></i> ดูรายละเอียดอำเภอนี้
        </button>
      </div>
    `;

    circle.bindPopup(popupContent);

    // Click event on marker
    circle.districtKey = key;
    circle.on('click', () => {
      if (onDistrictSelect) {
        onDistrictSelect(key, d);
      }
    });

    markers.push(circle);
  });

  // Global event delegation for clicks inside Leaflet popups
  document.addEventListener('click', function(e) {
    const btn = e.target.closest('.select-district-btn');
    if (btn) {
      e.preventDefault();
      const districtKey = btn.getAttribute('data-district');
      if (onDistrictSelect && chumphonDistrictsData[districtKey]) {
        onDistrictSelect(districtKey, chumphonDistrictsData[districtKey]);
      }
    }
  });

  return map;
}

export function highlightDistrictOnMap(districtKey) {
  const data = chumphonDistrictsData[districtKey];
  if (data && map) {
    map.invalidateSize();
    map.flyTo([data.lat, data.lng], 10, {
      duration: 1.2
    });
    
    // Find exact marker by districtKey
    const targetMarker = markers.find(m => m.districtKey === districtKey);
    if (targetMarker) {
      targetMarker.openPopup();
    }
  }
}

export function updateMapMarkerLiveData(districtKey, brainDrainRate, avgLocal, avgOutflow, isLive = true) {
  const d = chumphonDistrictsData[districtKey];
  if (!d) return;

  const targetMarker = markers.find(m => m.districtKey === districtKey);
  if (!targetMarker) return;

  let fillColor = "#D97706"; // Amber (Medium: 50-69.9%)
  if (brainDrainRate >= 70) fillColor = "#DC2626"; // Red (High Risk: 70-100%)
  if (brainDrainRate < 50) fillColor = "#10B981"; // Emerald Green (Low Risk: <50%)

  targetMarker.setStyle({
    fillColor: fillColor,
    radius: Math.max(12, brainDrainRate / 3.5)
  });

  const liveBadge = isLive ? `<span class="text-[9px] bg-blue-100 text-blue-900 font-bold px-1.5 py-0.5 rounded border border-blue-200">คำนวณสด</span>` : ``;

  const popupContent = `
    <div class="p-2 font-prompt text-slate-800">
      <div class="flex items-center justify-between border-b pb-1 mb-1">
        <h4 class="font-bold text-base text-blue-900">${d.name}</h4>
        ${liveBadge}
      </div>
      <div class="text-xs space-y-1">
        <p><span class="font-semibold text-slate-600">อัตราการสมองไหล:</span> <span class="font-bold ${brainDrainRate >= 70 ? 'text-red-600' : (brainDrainRate < 50 ? 'text-emerald-600' : 'text-amber-600')}">${brainDrainRate}%</span></p>
        <p><span class="font-semibold text-slate-600">รายได้เฉลี่ยในพื้นที่:</span> ${avgLocal.toLocaleString()} บาท</p>
        <p><span class="font-semibold text-slate-600">รายได้ผู้ย้ายออก:</span> ${avgOutflow.toLocaleString()} บาท</p>
        <p><span class="font-semibold text-slate-600">อุตสาหกรรมหลัก:</span> ${d.keyIndustries.slice(0, 2).join(', ')}</p>
      </div>
      <button class="select-district-btn mt-2 w-full bg-blue-900 hover:bg-blue-800 text-white text-xs py-1 rounded shadow transition" data-district="${districtKey}">
        <i class="fas fa-chart-line mr-1"></i> ดูรายละเอียดอำเภอนี้
      </button>
    </div>
  `;

  targetMarker.setPopupContent(popupContent);
}

export function syncAllMapMarkersLiveData(liveDistrictsMap = {}) {
  Object.keys(liveDistrictsMap).forEach(districtKey => {
    const info = liveDistrictsMap[districtKey];
    if (info) {
      updateMapMarkerLiveData(districtKey, info.rate, info.avgLocal, info.avgOutflow, true);
    }
  });
}
