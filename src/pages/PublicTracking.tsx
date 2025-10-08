import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, Gauge, TrendingUp, Activity, Truck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface Mission {
  id: string;
  reference: string;
  status: string;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_plate: string;
  pickup_address: string;
  delivery_address: string;
}

interface TrackingPosition {
  id: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  accuracy: number;
  recorded_at: string;
}

interface TrackingSession {
  id: string;
  started_at: string;
  ended_at: string | null;
  total_distance: number;
  max_speed: number;
  average_speed: number;
  status: string;
}

export default function PublicTracking() {
  const { token } = useParams();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const vehicleMarker = useRef<mapboxgl.Marker | null>(null);
  const routeLine = useRef<string | null>(null);

  const [mission, setMission] = useState<Mission | null>(null);
  const [positions, setPositions] = useState<TrackingPosition[]>([]);
  const [currentPosition, setCurrentPosition] = useState<TrackingPosition | null>(null);
  const [session, setSession] = useState<TrackingSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (token) {
      loadPublicTrackingData();
    }
  }, [token]);

  useEffect(() => {
    if (mission && mapContainer.current && !map.current) {
      initializeMap();
      if (currentPosition) {
        updateMapPosition(currentPosition);
      }
    }
  }, [mission, currentPosition]);

  useEffect(() => {
    if (!mission) return;

    const subscription = supabase
      .channel(`public:tracking:${mission.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mission_tracking_positions',
          filter: `mission_id=eq.${mission.id}`,
        },
        (payload) => {
          const newPosition = payload.new as TrackingPosition;
          setCurrentPosition(newPosition);
          setPositions((prev) => [...prev, newPosition]);
          updateMapPosition(newPosition);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [mission]);

  const loadPublicTrackingData = async () => {
    if (!token) return;

    try {
      const { data: linkData, error: linkError } = await supabase
        .from('mission_public_links')
        .select('mission_id, is_active, expires_at')
        .eq('unique_token', token)
        .maybeSingle();

      if (linkError) throw linkError;

      if (!linkData) {
        setError('Lien de tracking invalide');
        setLoading(false);
        return;
      }

      if (!linkData.is_active) {
        setError('Ce lien de tracking a été désactivé');
        setLoading(false);
        return;
      }

      if (linkData.expires_at && new Date(linkData.expires_at) < new Date()) {
        setError('Ce lien de tracking a expiré');
        setLoading(false);
        return;
      }

      const { data: missionData, error: missionError } = await supabase
        .from('missions')
        .select('id, reference, status, vehicle_brand, vehicle_model, vehicle_plate, pickup_address, delivery_address')
        .eq('id', linkData.mission_id)
        .single();

      if (missionError) throw missionError;
      setMission(missionData);

      const { data: positionsData } = await supabase
        .from('mission_tracking_positions')
        .select('*')
        .eq('mission_id', linkData.mission_id)
        .order('recorded_at', { ascending: true });

      setPositions(positionsData || []);
      if (positionsData && positionsData.length > 0) {
        setCurrentPosition(positionsData[positionsData.length - 1]);
      }

      const { data: sessionData } = await supabase
        .from('mission_tracking_sessions')
        .select('*')
        .eq('mission_id', linkData.mission_id)
        .eq('status', 'active')
        .maybeSingle();

      setSession(sessionData);
    } catch (error) {
      console.error('Error loading public tracking data:', error);
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const initializeMap = () => {
    if (!mapContainer.current || map.current) return;

    const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
    if (!mapboxToken) {
      console.error('Mapbox token not found');
      return;
    }

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/navigation-day-v1',
      center: [2.3522, 48.8566],
      zoom: 12,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    map.current.on('load', () => {
      console.log('Public tracking map loaded successfully');
    });
  };

  const updateMapPosition = (position: TrackingPosition) => {
    if (!map.current) return;

    map.current.flyTo({
      center: [position.longitude, position.latitude],
      zoom: 14,
      essential: true,
    });

    if (vehicleMarker.current) {
      vehicleMarker.current.remove();
    }

    const el = document.createElement('div');
    el.className = 'vehicle-marker';
    el.innerHTML = `
      <div class="relative">
        <div class="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-75"></div>
        <div class="relative w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center shadow-lg">
          <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"/>
          </svg>
        </div>
      </div>
    `;

    vehicleMarker.current = new mapboxgl.Marker(el)
      .setLngLat([position.longitude, position.latitude])
      .addTo(map.current);

    if (positions.length > 1) {
      updateRouteLine();
    }
  };

  const updateRouteLine = () => {
    if (!map.current || positions.length < 2) return;

    const coordinates = positions.map((p) => [p.longitude, p.latitude]);

    if (routeLine.current && map.current.getSource(routeLine.current)) {
      const source = map.current.getSource(routeLine.current) as mapboxgl.GeoJSONSource;
      source.setData({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates,
        },
      });
    } else {
      routeLine.current = 'route';

      map.current.addSource('route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates,
          },
        },
      });

      map.current.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#3b82f6',
          'line-width': 4,
          'line-opacity': 0.8,
        },
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-blue-500 absolute top-0 left-0"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center max-w-md mx-4">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Truck className="w-10 h-10 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Accès impossible</h2>
          <p className="text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!mission) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Mission introuvable</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
              <Truck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{mission.reference}</h1>
              <p className="text-slate-600 text-sm">
                {mission.vehicle_brand} {mission.vehicle_model} - {mission.vehicle_plate}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row">
        <div className="flex-1 relative">
          <div ref={mapContainer} className="absolute inset-0" style={{ width: '100%', height: '100%' }} />
        </div>

        <div className="lg:w-96 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 overflow-y-auto">
          <div className="p-6 space-y-6">
            {currentPosition && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900">Position en temps réel</h3>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Gauge className="w-5 h-5 text-blue-600" />
                      <span className="text-sm font-medium text-blue-900">Vitesse</span>
                    </div>
                    <p className="text-2xl font-bold text-blue-600">
                      {currentPosition.speed.toFixed(0)} km/h
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-5 h-5 text-green-600" />
                      <span className="text-sm font-medium text-green-900">Vitesse max</span>
                    </div>
                    <p className="text-2xl font-bold text-green-600">
                      {session?.max_speed?.toFixed(0) || 0} km/h
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="w-5 h-5 text-slate-600" />
                    <span className="text-sm font-medium text-slate-900">Dernière mise à jour</span>
                  </div>
                  <p className="text-sm text-slate-600">
                    {new Date(currentPosition.recorded_at).toLocaleString('fr-FR')}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Précision GPS: {currentPosition.accuracy.toFixed(0)}m
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Itinéraire</h3>

              <div className="relative">
                <div className="absolute left-5 top-8 bottom-8 w-0.5 bg-gradient-to-b from-green-500 to-red-500"></div>

                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg relative z-10">
                      <MapPin className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="text-sm font-semibold text-green-600 uppercase">Point de départ</p>
                      <p className="text-slate-900 font-medium">{mission.pickup_address}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-rose-500 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg relative z-10">
                      <MapPin className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="text-sm font-semibold text-red-600 uppercase">Destination</p>
                      <p className="text-slate-900 font-medium">{mission.delivery_address}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {!currentPosition && positions.length === 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
                <Activity className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                <p className="text-sm text-amber-800 font-medium">En attente du début du tracking</p>
                <p className="text-xs text-amber-700 mt-1">
                  Le suivi GPS commencera lorsque le chauffeur démarrera la mission
                </p>
              </div>
            )}

            {positions.length > 0 && (
              <div className="bg-slate-50 rounded-lg p-4">
                <h3 className="text-sm font-bold text-slate-900 mb-2">
                  Historique ({positions.length} points)
                </h3>
                <div className="text-xs text-slate-600 space-y-1">
                  <p>Début: {new Date(positions[0].recorded_at).toLocaleString('fr-FR')}</p>
                  {positions.length > 1 && (
                    <p>Dernière position: {new Date(positions[positions.length - 1].recorded_at).toLocaleString('fr-FR')}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
