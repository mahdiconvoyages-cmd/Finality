import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapPin, Truck, Clock, Navigation, Share2, Gauge, TrendingUp, Activity } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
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
  pickup_date: string;
  delivery_date: string;
  pickup_lat: number;
  pickup_lng: number;
  delivery_lat: number;
  delivery_lng: number;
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

interface PublicLink {
  id: string;
  unique_token: string;
  is_active: boolean;
  expires_at: string | null;
}

export default function MissionTracking() {
  const { missionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const vehicleMarker = useRef<mapboxgl.Marker | null>(null);
  const routeLine = useRef<string | null>(null);

  const [mission, setMission] = useState<Mission | null>(null);
  const [positions, setPositions] = useState<TrackingPosition[]>([]);
  const [currentPosition, setCurrentPosition] = useState<TrackingPosition | null>(null);
  const [session, setSession] = useState<TrackingSession | null>(null);
  const [publicLink, setPublicLink] = useState<PublicLink | null>(null);
  const [loading, setLoading] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);

  useEffect(() => {
    if (missionId) {
      loadMissionData();
    }
  }, [missionId, user]);

  useEffect(() => {
    if (mission && mapContainer.current && !map.current) {
      initializeMap();
      if (currentPosition) {
        updateMapPosition(currentPosition);
      } else if (mission.pickup_lat && mission.pickup_lng) {
        map.current?.setCenter([mission.pickup_lng, mission.pickup_lat]);
      }
    }
  }, [mission, currentPosition]);

  useEffect(() => {
    if (!missionId) return;

    const subscription = supabase
      .channel(`tracking:${missionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mission_tracking_positions',
          filter: `mission_id=eq.${missionId}`,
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
  }, [missionId]);

  const loadMissionData = async () => {
    if (!user || !missionId) return;

    try {
      const { data: missionData, error: missionError } = await supabase
        .from('missions')
        .select('*')
        .eq('id', missionId)
        .single();

      if (missionError) throw missionError;
      setMission(missionData);

      const { data: positionsData } = await supabase
        .from('mission_tracking_positions')
        .select('*')
        .eq('mission_id', missionId)
        .order('recorded_at', { ascending: true });

      setPositions(positionsData || []);
      if (positionsData && positionsData.length > 0) {
        setCurrentPosition(positionsData[positionsData.length - 1]);
      }

      const { data: sessionData } = await supabase
        .from('mission_tracking_sessions')
        .select('*')
        .eq('mission_id', missionId)
        .eq('status', 'active')
        .maybeSingle();

      setSession(sessionData);

      const { data: linkData } = await supabase
        .from('mission_public_links')
        .select('*')
        .eq('mission_id', missionId)
        .eq('is_active', true)
        .maybeSingle();

      setPublicLink(linkData);
    } catch (error) {
      console.error('Error loading mission data:', error);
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
      console.log('Map loaded successfully');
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
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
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

  const generatePublicLink = async () => {
    if (!user || !missionId) return;

    try {
      const { data, error } = await supabase
        .from('mission_public_links')
        .insert({
          mission_id: missionId,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      setPublicLink(data);
      setShowShareModal(true);
    } catch (error) {
      console.error('Error generating public link:', error);
    }
  };

  const copyPublicLink = () => {
    if (!publicLink) return;
    const url = `${window.location.origin}/tracking/public/${publicLink.unique_token}`;
    navigator.clipboard.writeText(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-blue-500 absolute top-0 left-0"></div>
        </div>
      </div>
    );
  }

  if (!mission) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Mission introuvable</h2>
          <button
            onClick={() => navigate('/missions')}
            className="text-blue-600 hover:underline"
          >
            Retour aux missions
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      <div className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{mission.reference}</h1>
            <p className="text-slate-600">
              {mission.vehicle_brand} {mission.vehicle_model} - {mission.vehicle_plate}
            </p>
          </div>
          <button
            onClick={() => {
              if (publicLink) {
                setShowShareModal(true);
              } else {
                generatePublicLink();
              }
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
          >
            <Share2 className="w-5 h-5" />
            Partager
          </button>
        </div>
      </div>

      <div className="flex-1 flex">
        <div className="flex-1 relative">
          <div ref={mapContainer} className="absolute inset-0" style={{ width: '100%', height: '100%' }} />
        </div>

        <div className="w-96 bg-white border-l border-slate-200 overflow-y-auto">
          <div className="p-6 space-y-6">
            {currentPosition && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900">Données en temps réel</h3>

                <div className="grid grid-cols-2 gap-4">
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
                    <span className="text-sm font-medium text-slate-900">Dernière position</span>
                  </div>
                  <p className="text-sm text-slate-600">
                    {new Date(currentPosition.recorded_at).toLocaleString('fr-FR')}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Précision: {currentPosition.accuracy.toFixed(0)}m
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
                      <p className="text-sm font-semibold text-green-600 uppercase">Départ</p>
                      <p className="text-slate-900 font-medium">{mission.pickup_address}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-rose-500 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg relative z-10">
                      <MapPin className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="text-sm font-semibold text-red-600 uppercase">Arrivée</p>
                      <p className="text-slate-900 font-medium">{mission.delivery_address}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {positions.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-900">Historique ({positions.length})</h3>
                <div className="text-sm text-slate-600">
                  <p>Premier point: {new Date(positions[0].recorded_at).toLocaleString('fr-FR')}</p>
                  {positions.length > 1 && (
                    <p>Dernier point: {new Date(positions[positions.length - 1].recorded_at).toLocaleString('fr-FR')}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showShareModal && publicLink && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Partager le tracking</h3>
            <p className="text-slate-600 mb-4">
              Copiez ce lien pour permettre à vos clients de suivre cette mission en temps réel.
            </p>
            <div className="bg-slate-50 rounded-lg p-3 mb-4 break-all text-sm">
              {window.location.origin}/tracking/public/{publicLink.unique_token}
            </div>
            <div className="flex gap-3">
              <button
                onClick={copyPublicLink}
                className="flex-1 bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 transition"
              >
                Copier le lien
              </button>
              <button
                onClick={() => setShowShareModal(false)}
                className="px-6 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
