import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Briefcase, Shield, GraduationCap, Zap, X, ExternalLink, Filter, Loader2, ChevronRight, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useMap } from '../hooks/useMap';
import { MapContainer, TileLayer, Marker, Popup, useMap as useLeafletMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icon issue with bundlers
delete L.Icon.Default.prototype._getIconUrl;

// Custom marker icons by category
function createIcon(color) {
  return L.divIcon({
    className: 'custom-map-marker',
    html: `<div style="
      width: 28px; height: 28px; border-radius: 50%;
      background: ${color}; border: 3px solid rgba(255,255,255,0.9);
      box-shadow: 0 2px 8px ${color}66, 0 4px 16px rgba(0,0,0,0.3);
      display: flex; align-items: center; justify-content: center;
      transition: transform 0.3s;
    "></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  });
}

const ICONS = {
  job: createIcon('#2997ff'),
  scheme: createIcon('#30d158'),
  college: createIcon('#ffd60a'),
  skill_center: createIcon('#bf5af2'),
};

const TYPE_LABELS = {
  job: 'Job', scheme: 'Scheme', college: 'College', skill_center: 'Skill Center',
};

const TYPE_ICONS = {
  job: Briefcase, scheme: Shield, college: GraduationCap, skill_center: Zap,
};

// Map recenter component
function MapController({ center }) {
  const map = useLeafletMap();
  useEffect(() => {
    if (center) map.flyTo(center, 6, { duration: 1.5 });
  }, [center, map]);
  return null;
}

function CategoryToggle({ category, isActive, count, onToggle }) {
  const Icon = TYPE_ICONS[category.id] || MapPin;
  return (
    <button
      onClick={() => onToggle(category.id)}
      className={`flex items-center gap-2.5 px-4 py-3 rounded-xl transition-all duration-300 text-left w-full group ${
        isActive
          ? 'bg-white/[0.06] border border-white/[0.1]'
          : 'bg-white/[0.01] border border-white/[0.04] opacity-50 hover:opacity-80'
      }`}
    >
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110"
        style={{ backgroundColor: `${category.color}20` }}
      >
        <Icon className="w-4 h-4" style={{ color: category.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-medium ${isActive ? 'text-white' : 'text-grey-400'}`}>{category.label}</p>
        <p className="text-[10px] text-grey-600">{count || 0} found</p>
      </div>
      <div
        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
          isActive ? 'border-transparent' : 'border-grey-700'
        }`}
        style={isActive ? { backgroundColor: category.color } : {}}
      >
        {isActive && <span className="text-[10px] text-white font-bold">✓</span>}
      </div>
    </button>
  );
}

function MarkerPopupContent({ marker, onClose }) {
  const Icon = TYPE_ICONS[marker.type] || MapPin;
  const colorMap = { job: '#2997ff', scheme: '#30d158', college: '#ffd60a', skill_center: '#bf5af2' };
  const color = colorMap[marker.type] || '#fff';

  return (
    <div className="min-w-[220px] max-w-[280px]">
      <div className="flex items-start gap-2 mb-2">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${color}20` }}>
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-grey-950 leading-tight">{marker.title}</p>
          <p className="text-xs text-grey-500 mt-0.5">{marker.subtitle}</p>
        </div>
      </div>
      <div className="text-[10px] uppercase tracking-wider font-semibold mb-2 px-1.5 py-0.5 rounded inline-block"
        style={{ backgroundColor: `${color}15`, color }}
      >
        {TYPE_LABELS[marker.type]}
      </div>

      {marker.details && (
        <div className="space-y-1.5 mt-2 text-xs text-grey-600">
          {marker.details.company && <p>🏢 {marker.details.company}</p>}
          {(marker.details.salary_min || marker.details.salary_max) && (
            <p>💰 ₹{((marker.details.salary_min || 0) / 100000).toFixed(1)}L - ₹{((marker.details.salary_max || 0) / 100000).toFixed(1)}L</p>
          )}
          {marker.details.match_score > 0 && (
            <p>⚡ {Math.round(marker.details.match_score * 100)}% match</p>
          )}
          {marker.details.courses && <p>📚 {marker.details.courses.join(', ')}</p>}
          {marker.details.skills && <p>🎯 {marker.details.skills.join(', ')}</p>}
          {marker.details.benefits && marker.details.benefits.length > 0 && (
            <p>✅ {marker.details.benefits[0]}</p>
          )}
          {marker.details.apply_link && (
            <a href={marker.details.apply_link} target="_blank" rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
            >
              Apply Now <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function OpportunityMapPage() {
  const { user } = useAuth();
  const userId = user?.id;
  const { markers, loading, counts, categories, activeCategories, loadMarkers, toggleCategory } = useMap(userId);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]); // Center of India

  useEffect(() => {
    loadMarkers();
  }, []);

  // Reload when categories change
  useEffect(() => {
    if (categories.length > 0) loadMarkers(activeCategories);
  }, [activeCategories]);

  const filteredMarkers = searchQuery
    ? markers.filter(m =>
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : markers;

  return (
    <div className="h-screen pt-[72px] flex relative overflow-hidden">
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="w-80 flex-shrink-0 h-full glass-card border-r border-white/[0.06] flex flex-col z-20 relative"
          >
            {/* Header */}
            <div className="p-5 border-b border-white/[0.06]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center">
                    <MapPin className="w-4.5 h-4.5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white">Opportunity Map</h2>
                    <p className="text-[10px] text-grey-500">{markers.length} opportunities</p>
                  </div>
                </div>
                <button onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors text-grey-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-grey-600" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search opportunities..."
                  className="w-full glass-input pl-9 pr-3 py-2.5 text-xs text-white placeholder-grey-600"
                />
              </div>
            </div>

            {/* Categories */}
            <div className="p-4 border-b border-white/[0.06]">
              <p className="text-[10px] uppercase tracking-[0.15em] text-grey-600 mb-3 font-medium">Categories</p>
              <div className="space-y-2">
                {categories.map(cat => (
                  <CategoryToggle
                    key={cat.id}
                    category={cat}
                    isActive={activeCategories.has(cat.id)}
                    count={counts[cat.id] || 0}
                    onToggle={toggleCategory}
                  />
                ))}
              </div>
            </div>

            {/* Marker List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.15em] text-grey-600 mb-2 font-medium">
                Showing {filteredMarkers.length} results
              </p>
              {filteredMarkers.slice(0, 30).map((marker, i) => {
                const Icon = TYPE_ICONS[marker.type] || MapPin;
                return (
                  <motion.button
                    key={marker.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.02 }}
                    onClick={() => {
                      setSelectedMarker(marker);
                      setMapCenter([marker.lat, marker.lng]);
                    }}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all duration-200 group ${
                      selectedMarker?.id === marker.id
                        ? 'bg-white/[0.06] border border-white/[0.1]'
                        : 'hover:bg-white/[0.03] border border-transparent'
                    }`}
                  >
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${marker.color}15` }}>
                      <Icon className="w-3.5 h-3.5" style={{ color: marker.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-white truncate">{marker.title}</p>
                      <p className="text-[10px] text-grey-500 truncate">{marker.subtitle}</p>
                    </div>
                    <ChevronRight className="w-3 h-3 text-grey-700 group-hover:text-grey-400 flex-shrink-0" />
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle Sidebar Button */}
      {!sidebarOpen && (
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => setSidebarOpen(true)}
          className="absolute top-4 left-4 z-30 glass p-3 rounded-xl hover:bg-white/[0.08] transition-all group"
        >
          <Filter className="w-5 h-5 text-grey-400 group-hover:text-white" />
        </motion.button>
      )}

      {/* Map */}
      <div className="flex-1 relative">
        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-grey-950/60 backdrop-blur-sm">
            <div className="glass-card p-6 rounded-2xl flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-primary-400 animate-spin" />
              <span className="text-sm text-grey-300">Loading opportunities...</span>
            </div>
          </div>
        )}

        <MapContainer
          center={mapCenter}
          zoom={5}
          style={{ height: '100%', width: '100%' }}
          className="map-container"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          <MapController center={mapCenter} />

          {filteredMarkers.map(marker => (
            <Marker
              key={marker.id}
              position={[marker.lat, marker.lng]}
              icon={ICONS[marker.type] || ICONS.job}
              eventHandlers={{
                click: () => setSelectedMarker(marker),
              }}
            >
              <Popup className="custom-popup" maxWidth={300}>
                <MarkerPopupContent marker={marker} onClose={() => setSelectedMarker(null)} />
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* Map Legend */}
        <div className="absolute bottom-6 right-6 z-20 glass-card p-4 rounded-2xl">
          <p className="text-[10px] uppercase tracking-[0.15em] text-grey-500 mb-2 font-medium">Legend</p>
          <div className="space-y-1.5">
            {[
              { label: 'Jobs', color: '#2997ff' },
              { label: 'Schemes', color: '#30d158' },
              { label: 'Colleges', color: '#ffd60a' },
              { label: 'Skill Centers', color: '#bf5af2' },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-[10px] text-grey-400">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Stats Overlay */}
        <div className="absolute top-4 right-4 z-20 flex gap-2">
          {[
            { label: 'Jobs', count: counts.job || 0, color: '#2997ff' },
            { label: 'Schemes', count: counts.scheme || 0, color: '#30d158' },
            { label: 'Colleges', count: counts.college || 0, color: '#ffd60a' },
            { label: 'Skills', count: counts.skill_center || 0, color: '#bf5af2' },
          ].map(s => (
            <div key={s.label} className="glass px-3 py-2 rounded-xl text-center">
              <p className="text-sm font-bold font-mono" style={{ color: s.color }}>{s.count}</p>
              <p className="text-[9px] text-grey-500">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
