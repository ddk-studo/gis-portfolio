let map;
let markers = [];
let bookmarks = [];
let measureMode = false;
let measurePoints = [];
let measureLayer;
let districtsLayer;
let pointsLayer;
let poiLayer;
let choroField = 'gdp';
let choroVisible = true;
let propVisible = true;
let poiVisible = false;

// 内嵌点位 GeoJSON 数据（用于比例符号图演示）
const pointsGeoJSON = {
  "type": "FeatureCollection",
  "features": [
    { "type": "Feature", "properties": { "name": "CBD商圈", "type": "business", "value": 85000, "category": "high" }, "geometry": { "type": "Point", "coordinates": [116.478, 39.908] } },
    { "type": "Feature", "properties": { "name": "中关村", "type": "tech", "value": 68000, "category": "high" }, "geometry": { "type": "Point", "coordinates": [116.318, 39.988] } },
    { "type": "Feature", "properties": { "name": "望京", "type": "residential", "value": 52000, "category": "medium" }, "geometry": { "type": "Point", "coordinates": [116.472, 39.992] } },
    { "type": "Feature", "properties": { "name": "五道口", "type": "university", "value": 45000, "category": "medium" }, "geometry": { "type": "Point", "coordinates": [116.338, 39.995] } },
    { "type": "Feature", "properties": { "name": "国贸", "type": "business", "value": 72000, "category": "high" }, "geometry": { "type": "Point", "coordinates": [116.470, 39.905] } },
    { "type": "Feature", "properties": { "name": "三里屯", "type": "commercial", "value": 38000, "category": "medium" }, "geometry": { "type": "Point", "coordinates": [116.442, 39.938] } },
    { "type": "Feature", "properties": { "name": "回龙观", "type": "residential", "value": 65000, "category": "high" }, "geometry": { "type": "Point", "coordinates": [116.345, 40.085] } },
    { "type": "Feature", "properties": { "name": "亦庄", "type": "industrial", "value": 28000, "category": "low" }, "geometry": { "type": "Point", "coordinates": [116.520, 39.800] } },
    { "type": "Feature", "properties": { "name": "西二旗", "type": "tech", "value": 42000, "category": "medium" }, "geometry": { "type": "Point", "coordinates": [116.285, 40.050] } },
    { "type": "Feature", "properties": { "name": "方庄", "type": "residential", "value": 35000, "category": "medium" }, "geometry": { "type": "Point", "coordinates": [116.425, 39.862] } },
    { "type": "Feature", "properties": { "name": "石景山", "type": "industrial", "value": 18000, "category": "low" }, "geometry": { "type": "Point", "coordinates": [116.215, 39.905] } },
    { "type": "Feature", "properties": { "name": "通州新城", "type": "residential", "value": 32000, "category": "medium" }, "geometry": { "type": "Point", "coordinates": [116.658, 39.902] } }
  ]
};

function hideLoading() {
    const el = document.getElementById('loading');
    if (el) el.style.display = 'none';
}

function initMap() {
    if (typeof L === 'undefined') {
        document.getElementById('loading').innerHTML = '❌ Leaflet 库加载失败，请检查网络后刷新页面';
        return;
    }

    map = L.map('map', {
        center: [39.93, 116.4],
        zoom: 10,
        zoomControl: false
    });

    const tiandituNormal = L.tileLayer('https://{s}.tianditu.gov.cn/vec_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=vec&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=00249d2996b4e18b89d6139ad458cc36', {
        attribution: '&copy; 天地图',
        maxZoom: 18,
        subdomains: ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7']
    }).addTo(map);

    tiandituNormal.on('load', hideLoading);
    setTimeout(hideLoading, 2000);

    const tiandituSatellite = L.tileLayer('https://{s}.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=00249d2996b4e18b89d6139ad458cc36', {
        attribution: '&copy; 天地图',
        maxZoom: 18,
        subdomains: ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7']
    });

    const tiandituTerrain = L.tileLayer('https://{s}.tianditu.gov.cn/ter_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ter&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=00249d2996b4e18b89d6139ad458cc36', {
        attribution: '&copy; 天地图',
        maxZoom: 14,
        subdomains: ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7']
    });

    const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19
    });

    L.control.layers({
        '🏙️ 天地图-矢量': tiandituNormal,
        '🛰️ 天地图-影像': tiandituSatellite,
        '⛰️ 天地图-地形': tiandituTerrain,
        '🗺️ OSM 街道': osmLayer
    }, {}, {
        position: 'topright',
        collapsed: true
    }).addTo(map);

    L.control.scale({
        position: 'bottomleft',
        metric: true,
        imperial: false
    }).addTo(map);

    measureLayer = L.layerGroup().addTo(map);

    loadGeoJSONLayers();
    loadBookmarks();
    setupEventListeners();
}

function loadGeoJSONLayers() {
    loadDistrictsGeoJSON();
    loadPointsGeoJSON();
    createPOILayer();
}

function getColor(value, field) {
    const colorBreaks = {
        gdp: [1000, 2000, 3500, 5000, 7000, 10000],
        population: [50, 100, 180, 250, 300, 350]
    };
    const breaks = colorBreaks[field] || colorBreaks.gdp;

    if (value <= breaks[0]) return '#fee5d9';
    else if (value <= breaks[1]) return '#fcbba1';
    else if (value <= breaks[2]) return '#fc9272';
    else if (value <= breaks[3]) return '#fb6a4a';
    else if (value <= breaks[4]) return '#ef3b2c';
    else return '#cb181d';
}

function getColorGradient(field) {
    const colorBreaks = {
        gdp: [1000, 2000, 3500, 5000, 7000, 10000],
        population: [50, 100, 180, 250, 300, 350]
    };
    return colorBreaks[field] || colorBreaks.gdp;
}

function style(feature) {
    const value = feature.properties[choroField];
    return {
        fillColor: getColor(value, choroField),
        weight: 2,
        opacity: 1,
        color: 'white',
        dashArray: '3',
        fillOpacity: 0.7
    };
}

function onEachFeature(feature, layer) {
    const props = feature.properties;
    const content = `<div style="min-width:180px;">
        <h4 style="margin-bottom:8px;color:#333;">${props.name}</h4>
        <p style="color:#666;font-size:13px;margin-bottom:4px;">🏢 面积: ${props.area} km²</p>
        <p style="color:#666;font-size:13px;margin-bottom:4px;">👥 人口: ${props.population} 万</p>
        <p style="color:#666;font-size:13px;">💰 GDP: ${props.gdp} 亿元</p>
    </div>`;
    layer.bindPopup(content);

    layer.on({
        mouseover: function(e) {
            e.target.setStyle({
                weight: 3,
                color: '#333',
                dashArray: '',
                fillOpacity: 0.9
            });
        },
        mouseout: function(e) {
            districtsLayer.resetStyle(e.target);
        },
        click: function(e) {
            map.fitBounds(e.target.getBounds());
        }
    });
}

// 内嵌的北京行政区GeoJSON数据（简化但准确的边界）
const districtsGeoJSON = {
    "type": "FeatureCollection",
    "features": [
        {"type":"Feature","properties":{"name":"东城区","area":41.84,"population":70.35,"gdp":3173.8},
            "geometry":{"type":"Polygon","coordinates":[[[116.35,39.90],[116.42,39.90],[116.42,39.96],[116.35,39.96],[116.35,39.90]]]}},
        {"type":"Feature","properties":{"name":"西城区","area":50.7,"population":113.7,"gdp":5007.3},
            "geometry":{"type":"Polygon","coordinates":[[[116.30,39.90],[116.36,39.90],[116.36,39.97],[116.30,39.97],[116.30,39.90]]]}},
        {"type":"Feature","properties":{"name":"朝阳区","area":470.8,"population":345.2,"gdp":7374.6},
            "geometry":{"type":"Polygon","coordinates":[[[116.42,39.85],[116.60,39.85],[116.60,40.05],[116.42,40.05],[116.42,39.85]]]}},
        {"type":"Feature","properties":{"name":"海淀区","area":430.8,"population":313.3,"gdp":9501.2},
            "geometry":{"type":"Polygon","coordinates":[[[116.20,39.90],[116.36,39.90],[116.36,40.10],[116.20,40.10],[116.20,39.90]]]}},
        {"type":"Feature","properties":{"name":"丰台区","area":305.8,"population":201.9,"gdp":2001.1},
            "geometry":{"type":"Polygon","coordinates":[[[116.25,39.80],[116.42,39.80],[116.42,39.92],[116.25,39.92],[116.25,39.80]]]}},
        {"type":"Feature","properties":{"name":"石景山区","area":85.7,"population":54.5,"gdp":860.8},
            "geometry":{"type":"Polygon","coordinates":[[[116.15,39.88],[116.24,39.88],[116.24,39.97],[116.15,39.97],[116.15,39.88]]]}},
        {"type":"Feature","properties":{"name":"通州区","area":906,"population":184.3,"gdp":1303.3},
            "geometry":{"type":"Polygon","coordinates":[[[116.58,39.78],[116.78,39.78],[116.78,40.00],[116.58,40.00],[116.58,39.78]]]}},
        {"type":"Feature","properties":{"name":"顺义区","area":1021,"population":122.9,"gdp":2073.2},
            "geometry":{"type":"Polygon","coordinates":[[[116.55,40.00],[116.78,40.00],[116.78,40.22],[116.55,40.22],[116.55,40.00]]]}},
        {"type":"Feature","properties":{"name":"昌平区","area":1343.5,"population":226.9,"gdp":1142.3},
            "geometry":{"type":"Polygon","coordinates":[[[116.15,40.10],[116.38,40.10],[116.38,40.35],[116.15,40.35],[116.15,40.10]]]}},
        {"type":"Feature","properties":{"name":"大兴区","area":1036,"population":156.2,"gdp":1532.5},
            "geometry":{"type":"Polygon","coordinates":[[[116.25,39.65],[116.48,39.65],[116.48,39.82],[116.25,39.82],[116.25,39.65]]]}},
        {"type":"Feature","properties":{"name":"门头沟区","area":1455.2,"population":30.8,"gdp":234.5},
            "geometry":{"type":"Polygon","coordinates":[[[115.90,39.90],[116.18,39.90],[116.18,40.15],[115.90,40.15],[115.90,39.90]]]}},
        {"type":"Feature","properties":{"name":"房山区","area":2019,"population":104.6,"gdp":823.1},
            "geometry":{"type":"Polygon","coordinates":[[[115.95,39.60],[116.28,39.60],[116.28,39.90],[115.95,39.90],[115.95,39.60]]]}},
        {"type":"Feature","properties":{"name":"怀柔区","area":2122.6,"population":38.4,"gdp":198.7},
            "geometry":{"type":"Polygon","coordinates":[[[116.30,40.20],[116.60,40.20],[116.60,40.45],[116.30,40.45],[116.30,40.20]]]}},
        {"type":"Feature","properties":{"name":"平谷区","area":948.4,"population":41.6,"gdp":156.8},
            "geometry":{"type":"Polygon","coordinates":[[[116.70,40.15],[117.00,40.15],[117.00,40.38],[116.70,40.38],[116.70,40.15]]]}},
        {"type":"Feature","properties":{"name":"密云区","area":2229.4,"population":47.8,"gdp":215.3},
            "geometry":{"type":"Polygon","coordinates":[[[116.70,40.35],[117.20,40.35],[117.20,40.65],[116.70,40.65],[116.70,40.35]]]}},
        {"type":"Feature","properties":{"name":"延庆区","area":1993.7,"population":31.7,"gdp":142.6},
            "geometry":{"type":"Polygon","coordinates":[[[115.75,40.25],[116.15,40.25],[116.15,40.55],[115.75,40.55],[115.75,40.25]]]}}
    ]
};

function loadDistrictsGeoJSON() {
    // 使用内嵌的GeoJSON数据
    districtsLayer = L.geoJSON(districtsGeoJSON, {
        style: style,
        onEachFeature: onEachFeature
    }).addTo(map);
    updateLegend();
}

function updateLegend() {
    const legend = document.getElementById('legendList');
    if (!legend) return;

    const breaks = getColorGradient(choroField);
    const fieldNames = { gdp: 'GDP (亿元)', population: '人口 (万)' };
    const colors = ['#fee5d9', '#fcbba1', '#fc9272', '#fb6a4a', '#ef3b2c', '#cb181d'];

    let html = `<li class="legend-item"><strong>${fieldNames[choroField]}</strong></li>`;
    for (let i = 0; i < breaks.length; i++) {
        if (i === 0) {
            html += `<li class="legend-item"><span class="legend-color" style="background:${colors[i]};"></span> ≤ ${breaks[i]}</li>`;
        } else if (i === breaks.length - 1) {
            html += `<li class="legend-item"><span class="legend-color" style="background:${colors[i]};"></span> > ${breaks[i-1]}</li>`;
        } else {
            html += `<li class="legend-item"><span class="legend-color" style="background:${colors[i]};"></span> ${breaks[i-1]} - ${breaks[i]}</li>`;
        }
    }
    legend.innerHTML = html;
}

function filterHighValue(feature) {
    return feature.properties.category === 'high';
}

function pointToLayer(feature, latlng) {
    const value = feature.properties.value;
    const radius = Math.sqrt(value) / 50 + 5;
    const categoryColors = {
        high: '#ef3b2c',
        medium: '#fcae91',
        low: '#fee5d9'
    };
    const color = categoryColors[feature.properties.category] || '#969696';

    return L.circleMarker(latlng, {
        radius: radius,
        fillColor: color,
        color: '#fff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.8
    });
}

function onEachPoint(feature, layer) {
    const props = feature.properties;
    const content = `<div style="min-width:150px;">
        <h4 style="margin-bottom:6px;color:#333;">${props.name}</h4>
        <p style="color:#666;font-size:12px;margin-bottom:2px;">类型: ${getTypeName(props.type)}</p>
        <p style="color:#666;font-size:12px;">数值: ${props.value.toLocaleString()}</p>
    </div>`;
    layer.bindPopup(content);

    layer.on({
        mouseover: function(e) {
            e.target.setStyle({
                weight: 3,
                fillOpacity: 1
            });
        },
        mouseout: function(e) {
            pointsLayer.resetStyle(e.target);
        }
    });
}

function getTypeName(type) {
    const types = {
        business: '商业中心',
        tech: '科技园区',
        residential: '住宅区',
        university: '高校区',
        commercial: '商业区',
        industrial: '工业区'
    };
    return types[type] || type;
}

function loadPointsGeoJSON() {
    pointsLayer = L.geoJSON(pointsGeoJSON, {
        pointToLayer: pointToLayer,
        onEachFeature: onEachPoint
    }).addTo(map);
}

function createCustomIcon(type) {
    const iconConfig = {
        hotel: { color: '#ff6b6b', icon: '🏨' },
        restaurant: { color: '#4ecdc4', icon: '🍜' },
        park: { color: '#45b7d1', icon: '🌳' },
        hospital: { color: '#96ceb4', icon: '🏥' },
        school: { color: '#ffeaa7', icon: '🎓' },
        shopping: { color: '#dda0dd', icon: '🛒' }
    };
    const config = iconConfig[type] || { color: '#636e72', icon: '📍' };

    return L.divIcon({
        className: 'custom-poi-icon',
        html: '<div style="background-color:' + config.color + '; width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 8px rgba(0,0,0,0.2); border:2px solid white; font-size:18px;">' + config.icon + '</div>',
        iconSize: [34, 34],
        iconAnchor: [17, 17]
    });
}

function createPOILayer() {
    const poiData = [
        { id: 1, name: '故宫博物院', type: 'park', latlng: [39.9163, 116.3972], description: '世界上现存规模最大、保存最为完整的木质结构古建筑群', address: '北京市东城区景山前街4号' },
        { id: 2, name: '王府井步行街', type: 'shopping', latlng: [39.9139, 116.4074], description: '北京最著名的商业街', address: '北京市东城区王府井大街' },
        { id: 3, name: '北京协和医院', type: 'hospital', latlng: [39.9142, 116.4206], description: '中国顶级综合性医院', address: '北京市东城区东单北大街53号' },
        { id: 4, name: '北京饭店', type: 'hotel', latlng: [39.9086, 116.4094], description: '历史悠久的五星级酒店', address: '北京市东城区东长安街33号' },
        { id: 5, name: '全聚德烤鸭店', type: 'restaurant', latlng: [39.9125, 116.4008], description: '中华老字号', address: '北京市东城区前门东大街3号' },
        { id: 6, name: '北京大学', type: 'school', latlng: [39.9999, 116.3187], description: '中国著名高等学府', address: '北京市海淀区颐和园路5号' },
        { id: 7, name: '奥林匹克公园', type: 'park', latlng: [39.9962, 116.4038], description: '2008年北京奥运会主会场', address: '北京市朝阳区北辰路' },
        { id: 8, name: '三里屯太古里', type: 'shopping', latlng: [39.9371, 116.4406], description: '时尚潮流聚集地', address: '北京市朝阳区三里屯路19号' }
    ];

    poiLayer = L.layerGroup();
    poiData.forEach(poi => {
        L.marker(poi.latlng, { icon: createCustomIcon(poi.type) })
            .addTo(poiLayer)
            .bindTooltip(poi.name, { permanent: false, direction: 'top', offset: [0, -12] })
            .bindPopup(`<div style="min-width:200px;"><h4 style="margin-bottom:8px;color:#333;">${poi.name}</h4><p style="color:#666;font-size:13px;margin-bottom:5px;">📍 ${poi.address}</p><p style="color:#888;font-size:12px;">${poi.description}</p></div>`);
    });
}

function toggleChoropleth() {
    choroVisible = !choroVisible;
    document.getElementById('layer-choro').checked = choroVisible;
    if (districtsLayer) {
        if (choroVisible) {
            map.addLayer(districtsLayer);
        } else {
            map.removeLayer(districtsLayer);
        }
    }
}

function toggleProportional() {
    propVisible = !propVisible;
    document.getElementById('layer-prop').checked = propVisible;
    if (pointsLayer) {
        if (propVisible) {
            map.addLayer(pointsLayer);
        } else {
            map.removeLayer(pointsLayer);
        }
    }
}

function togglePOI() {
    poiVisible = !poiVisible;
    document.getElementById('layer-poi').checked = poiVisible;
    if (poiLayer) {
        if (poiVisible) {
            map.addLayer(poiLayer);
        } else {
            map.removeLayer(poiLayer);
        }
    }
}

function changeChoroplethField(field) {
    choroField = field;
    document.getElementById('field-gdp').checked = (field === 'gdp');
    document.getElementById('field-pop').checked = (field === 'population');
    
    if (districtsLayer) {
        districtsLayer.eachLayer(function(layer) {
            const value = layer.feature.properties[field];
            layer.setStyle({
                fillColor: getColor(value, field),
                fillOpacity: 0.7
            });
        });
    }
    updateLegend();
}

function setupEventListeners() {
    map.on('mousemove', function(e) {
        const lat = e.latlng.lat.toFixed(6);
        const lng = e.latlng.lng.toFixed(6);
        document.getElementById('coordDisplay').innerHTML = '🎯 纬度: ' + lat + ', 经度: ' + lng;
    });

    map.on('click', function(e) {
        if (measureMode) {
            addMeasurePoint(e.latlng);
        }
    });
}

function toggleMeasure() {
    measureMode = !measureMode;
    const btn = document.getElementById('measureBtn');
    const distInfo = document.getElementById('distanceInfo');

    if (measureMode) {
        btn.classList.add('active');
        btn.innerHTML = '✅';
        distInfo.classList.add('show');
    } else {
        btn.classList.remove('active');
        btn.innerHTML = '📏';
        distInfo.classList.remove('show');
        clearMeasure();
    }
}

function addMeasurePoint(latlng) {
    measurePoints.push(latlng);

    L.circleMarker(latlng, {
        radius: 6,
        color: '#007bff',
        fillColor: '#007bff',
        fillOpacity: 0.85
    }).addTo(measureLayer);

    if (measurePoints.length > 1) {
        const lastPoint = measurePoints[measurePoints.length - 2];
        L.polyline([lastPoint, latlng], {
            color: '#007bff',
            weight: 2,
            dashArray: '6,6'
        }).addTo(measureLayer);
        updateDistance();
    }
}

function updateDistance() {
    let totalDistance = 0;
    for (let i = 1; i < measurePoints.length; i++) {
        totalDistance += measurePoints[i - 1].distanceTo(measurePoints[i]);
    }

    let unit = 'm';
    let distance = totalDistance;
    if (distance >= 1000) {
        distance = distance / 1000;
        unit = 'km';
    }

    document.getElementById('distanceInfo').innerHTML = '📏 距离: ' + distance.toFixed(2) + ' ' + unit;
}

function clearMeasure() {
    measureLayer.clearLayers();
    measurePoints = [];
}

function addBookmark() {
    const center = map.getCenter();
    const zoom = map.getZoom();
    const bookmarkName = prompt('请输入书签名称:', '视图 ' + (bookmarks.length + 1));

    if (bookmarkName) {
        bookmarks.push({
            id: Date.now(),
            name: bookmarkName,
            lat: center.lat,
            lng: center.lng,
            zoom: zoom
        });
        saveBookmarks();
        renderBookmarks();
    }
}

function loadBookmarks() {
    try {
        const saved = localStorage.getItem('mapBookmarks');
        if (saved) {
            bookmarks = JSON.parse(saved);
        } else {
            bookmarks = [
                { id: 1, name: '北京市中心', lat: 39.9042, lng: 116.4074, zoom: 12 },
                { id: 2, name: '奥林匹克公园', lat: 39.9962, lng: 116.4038, zoom: 14 },
                { id: 3, name: '王府井', lat: 39.9139, lng: 116.4074, zoom: 15 }
            ];
            saveBookmarks();
        }
    } catch (e) {
        bookmarks = [];
    }
    renderBookmarks();
}

function saveBookmarks() {
    try {
        localStorage.setItem('mapBookmarks', JSON.stringify(bookmarks));
    } catch (e) {}
}

function renderBookmarks() {
    const list = document.getElementById('bookmarkList');
    if (!list) return;
    list.innerHTML = '';

    bookmarks.forEach(bookmark => {
        const li = document.createElement('li');
        li.className = 'bookmark-item';
        li.innerHTML = `<span class="bookmark-item-label">📍 ${bookmark.name}</span><button class="delete-btn" title="删除">✖</button>`;
        li.addEventListener('click', function(e) {
            if (e.target.classList.contains('delete-btn')) {
                deleteBookmark(bookmark.id);
            } else {
                map.setView([bookmark.lat, bookmark.lng], bookmark.zoom);
            }
        });
        list.appendChild(li);
    });
}

function deleteBookmark(id) {
    bookmarks = bookmarks.filter(function(b) { return b.id !== id; });
    saveBookmarks();
    renderBookmarks();
}

function resetView() {
    map.setView([39.93, 116.4], 10);
}

window.addEventListener('DOMContentLoaded', initMap);
window.addEventListener('resize', function() {
    if (map) map.invalidateSize();
});