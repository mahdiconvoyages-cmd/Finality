import { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Trash2, MapPin, Calendar, User, Truck, DollarSign, Camera, Copy, Clock, CheckCircle2, AlertCircle, XCircle, Activity, Phone, Mail, Navigation, TrendingUp, Eye, UserPlus, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import AssignDriverModal from '../components/AssignDriverModal';
import InspectionViewer from '../components/InspectionViewer';

interface Mission {
  id: string;
  reference: string;
  status: string;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_plate: string;
  vehicle_vin: string;
  vehicle_image_url: string;
  pickup_address: string;
  pickup_date: string;
  pickup_contact_id: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  delivery_address: string;
  delivery_date: string;
  delivery_contact_id: string;
  delivery_lat: number | null;
  delivery_lng: number | null;
  driver_id: string;
  price: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

interface Inspection {
  id: string;
  type: string;
  mileage: number;
  fuel_level: string;
  exterior_condition: string;
  interior_condition: string;
  damages: string;
  inspector_name: string;
  inspected_at: string;
}

interface Contact {
  id: string;
  name: string;
  type: string;
  email?: string;
  phone?: string;
}

interface TrackingPosition {
  id: string;
  latitude: number;
  longitude: number;
  speed: number;
  created_at: string;
}

export default function MissionView() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mission, setMission] = useState<Mission | null>(null);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [currentPosition, setCurrentPosition] = useState<TrackingPosition | null>(null);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [estimatedArrival, setEstimatedArrival] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [inspectionType, setInspectionType] = useState<'departure' | 'arrival'>('departure');
  const [showAssignDriverModal, setShowAssignDriverModal] = useState(false);
  const [showInspectionViewer, setShowInspectionViewer] = useState(false);

  const [inspectionForm, setInspectionForm] = useState({
    mileage: '',
    fuel_level: 'full',
    exterior_condition: 'good',
    interior_condition: 'good',
    damages: '',
    inspector_name: '',
  });

  useEffect(() => {
    loadData();
  }, [id, user]);

  useEffect(() => {
    if (!mission) return;

    const subscription = supabase
      .channel(`mission-tracking:${mission.id}`)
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
          calculateProgress(newPosition);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [mission]);

  const calculateProgress = (position: TrackingPosition) => {
    if (!mission || !mission.pickup_lat || !mission.pickup_lng || !mission.delivery_lat || !mission.delivery_lng) {
      return;
    }

    const totalDistance = calculateDistance(
      mission.pickup_lat,
      mission.pickup_lng,
      mission.delivery_lat,
      mission.delivery_lng
    );

    const distanceFromStart = calculateDistance(
      mission.pickup_lat,
      mission.pickup_lng,
      position.latitude,
      position.longitude
    );

    const progress = Math.min(100, (distanceFromStart / totalDistance) * 100);
    setProgressPercentage(Math.round(progress));

    const remainingDistance = calculateDistance(
      position.latitude,
      position.longitude,
      mission.delivery_lat,
      mission.delivery_lng
    );

    if (position.speed > 0) {
      const remainingTimeHours = remainingDistance / position.speed;
      const arrivalTime = new Date(Date.now() + remainingTimeHours * 3600000);
      setEstimatedArrival(arrivalTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const loadData = async () => {
    if (!user || !id) return;

    try {
      const [missionRes, inspectionsRes, contactsRes, positionsRes] = await Promise.all([
        supabase
          .from('missions')
          .select('*')
          .eq('id', id)
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('mission_inspections')
          .select('*')
          .eq('mission_id', id)
          .order('inspected_at', { ascending: false }),
        supabase
          .from('contacts')
          .select('id, name, type, email, phone')
          .eq('user_id', user.id),
        supabase
          .from('mission_tracking_positions')
          .select('*')
          .eq('mission_id', id)
          .order('created_at', { ascending: false })
          .limit(1),
      ]);

      if (missionRes.error) throw missionRes.error;
      if (!missionRes.data) {
        navigate('/missions');
        return;
      }

      setMission(missionRes.data);
      setInspections(inspectionsRes.data || []);
      setContacts(contactsRes.data || []);

      if (positionsRes.data && positionsRes.data.length > 0) {
        const latestPosition = positionsRes.data[0];
        setCurrentPosition(latestPosition);
        calculateProgress(latestPosition);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      navigate('/missions');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette mission ?')) return;

    setDeleting(true);
    try {
      const { error } = await supabase.from('missions').delete().eq('id', id);
      if (error) throw error;
      navigate('/missions');
    } catch (error) {
      console.error('Error deleting mission:', error);
      alert('Erreur lors de la suppression');
    } finally {
      setDeleting(false);
    }
  };

  const handleDuplicate = async () => {
    if (!mission || !user) return;

    try {
      const { data, error } = await supabase
        .from('missions')
        .insert([
          {
            user_id: user.id,
            reference: `${mission.reference}-COPY-${Date.now()}`,
            vehicle_brand: mission.vehicle_brand,
            vehicle_model: mission.vehicle_model,
            vehicle_plate: mission.vehicle_plate,
            vehicle_vin: mission.vehicle_vin,
            pickup_address: mission.pickup_address,
            pickup_lat: mission.pickup_lat,
            pickup_lng: mission.pickup_lng,
            pickup_contact_id: mission.pickup_contact_id,
            delivery_address: mission.delivery_address,
            delivery_lat: mission.delivery_lat,
            delivery_lng: mission.delivery_lng,
            delivery_contact_id: mission.delivery_contact_id,
            driver_id: mission.driver_id,
            price: mission.price,
            notes: mission.notes,
            status: 'pending',
          },
        ])
        .select()
        .single();

      if (error) throw error;
      navigate(`/missions/${data.id}`);
    } catch (error) {
      console.error('Error duplicating mission:', error);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!id) return;

    try {
      const { error } = await supabase
        .from('missions')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleInspectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !user) return;

    try {
      const { error } = await supabase.from('mission_inspections').insert([
        {
          mission_id: id,
          type: inspectionType,
          mileage: parseInt(inspectionForm.mileage) || null,
          fuel_level: inspectionForm.fuel_level,
          exterior_condition: inspectionForm.exterior_condition,
          interior_condition: inspectionForm.interior_condition,
          damages: inspectionForm.damages || null,
          inspector_name: inspectionForm.inspector_name || null,
        },
      ]);

      if (error) throw error;
      setShowInspectionModal(false);
      resetInspectionForm();
      loadData();
    } catch (error) {
      console.error('Error creating inspection:', error);
    }
  };

  const resetInspectionForm = () => {
    setInspectionForm({
      mileage: '',
      fuel_level: 'full',
      exterior_condition: 'good',
      interior_condition: 'good',
      damages: '',
      inspector_name: '',
    });
  };

  const getContactInfo = (contactId: string | null): Contact | null => {
    if (!contactId) return null;
    return contacts.find((c) => c.id === contactId) || null;
  };

  const getContactName = (contactId: string | null) => {
    const contact = getContactInfo(contactId);
    return contact ? contact.name : 'Non assigné';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-50 border-green-200';
      case 'in_progress': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'pending': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'cancelled': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed': return 'Terminée';
      case 'in_progress': return 'En cours';
      case 'pending': return 'En attente';
      case 'cancelled': return 'Annulée';
      default: return status;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-5 h-5" />;
      case 'in_progress': return <Activity className="w-5 h-5 animate-pulse" />;
      case 'pending': return <Clock className="w-5 h-5" />;
      case 'cancelled': return <XCircle className="w-5 h-5" />;
      default: return <AlertCircle className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-slate-200"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-teal-500 absolute top-0 left-0"></div>
        </div>
      </div>
    );
  }

  if (!mission) {
    return <div>Mission non trouvée</div>;
  }

  const departureInspection = inspections.find((i) => i.type === 'departure');
  const arrivalInspection = inspections.find((i) => i.type === 'arrival');
  const driverInfo = getContactInfo(mission.driver_id);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/missions" className="p-2 hover:bg-slate-200 rounded-lg transition">
            <ArrowLeft className="w-6 h-6 text-slate-700" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
              {mission.reference}
            </h1>
            <p className="text-slate-600">Détails de la mission</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            to={`/missions/${mission.id}/tracking`}
            className="p-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg hover:shadow-lg hover:shadow-blue-500/30 transition"
            title="Voir le tracking"
          >
            <Eye className="w-5 h-5" />
          </Link>
          <button
            onClick={handleDuplicate}
            className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
            title="Dupliquer"
          >
            <Copy className="w-5 h-5" />
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="p-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition disabled:opacity-50"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {mission.status === 'in_progress' && currentPosition && (
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200 rounded-xl p-6 shadow-lg animate-in slide-in-from-top duration-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                <Navigation className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Suivi en temps réel</h3>
                <p className="text-sm text-slate-600">Mission en cours de livraison</p>
              </div>
            </div>
            {estimatedArrival && (
              <div className="text-right">
                <p className="text-sm text-slate-600">Arrivée estimée</p>
                <p className="text-2xl font-bold text-blue-600">{estimatedArrival}</p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="font-semibold text-slate-700">Progression</span>
              <span className="font-bold text-blue-600">{progressPercentage}%</span>
            </div>
            <div className="relative h-4 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 via-cyan-500 to-blue-500 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${progressPercentage}%` }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600 mt-2">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-green-500" />
                Départ
              </span>
              <span className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {currentPosition.speed.toFixed(0)} km/h
              </span>
              <span className="flex items-center gap-1">
                Arrivée
                <MapPin className="w-3 h-3 text-red-500" />
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4 text-slate-900 flex items-center gap-2">
              <User className="w-6 h-6 text-teal-500" />
              Chauffeur
            </h2>

            {driverInfo ? (
              <>
                <div className="flex items-start gap-6 mb-4">
                  <div className="w-20 h-20 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                    {driverInfo.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-slate-900 mb-1">{driverInfo.name}</h3>
                    <p className="text-sm text-slate-600 mb-4">Chauffeur assigné</p>

                  <div className="flex flex-wrap gap-3">
                    {driverInfo.phone && (
                      <a
                        href={`tel:${driverInfo.phone}`}
                        className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:shadow-lg hover:shadow-green-500/30 transition font-semibold"
                      >
                        <Phone className="w-4 h-4" />
                        Appeler
                      </a>
                    )}
                    {driverInfo.email && (
                      <a
                        href={`mailto:${driverInfo.email}`}
                        className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition font-semibold"
                      >
                        <Mail className="w-4 h-4" />
                        Email
                      </a>
                    )}
                  </div>

                  {driverInfo.phone && (
                    <p className="text-sm text-slate-600 mt-4 flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      {driverInfo.phone}
                    </p>
                  )}
                  {driverInfo.email && (
                    <p className="text-sm text-slate-600 mt-1 flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      {driverInfo.email}
                    </p>
                  )}
                </div>
              </div>
                <button
                  onClick={() => setShowAssignDriverModal(true)}
                  className="mt-4 inline-flex items-center gap-2 text-teal-600 hover:text-teal-700 font-semibold"
                >
                  Changer de chauffeur
                </button>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <UserPlus className="w-10 h-10 text-slate-400" />
                </div>
                <p className="text-slate-600 mb-4">Aucun chauffeur assigné</p>
                <button
                  onClick={() => setShowAssignDriverModal(true)}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg hover:shadow-teal-500/30 transition"
                >
                  <UserPlus className="w-5 h-5" />
                  Assigner un chauffeur
                </button>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4 text-slate-900 flex items-center gap-2">
              <Truck className="w-6 h-6 text-orange-500" />
              Véhicule
            </h2>
            {mission.vehicle_image_url && (
              <div className="mb-6">
                <img
                  src={mission.vehicle_image_url}
                  alt="Véhicule"
                  className="w-full h-64 object-cover rounded-xl border border-slate-200"
                />
              </div>
            )}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-600 mb-1">Marque et modèle</p>
                <p className="text-lg font-bold text-slate-900">{mission.vehicle_brand} {mission.vehicle_model}</p>
              </div>
              {mission.vehicle_plate && (
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-600 mb-1">Plaque</p>
                  <p className="text-lg font-bold text-slate-900">{mission.vehicle_plate}</p>
                </div>
              )}
              {mission.vehicle_vin && (
                <div className="md:col-span-2 bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-600 mb-1">VIN</p>
                  <p className="text-lg font-mono font-bold text-slate-900">{mission.vehicle_vin}</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-6">
            <h2 className="text-xl font-bold mb-6 text-slate-900 flex items-center gap-2">
              <MapPin className="w-6 h-6 text-blue-500" />
              Itinéraire
            </h2>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1 w-1 bg-gradient-to-b from-green-500 to-red-500 my-3 min-h-[80px]"></div>
                  <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-rose-500 rounded-xl flex items-center justify-center shadow-lg">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div className="flex-1 space-y-10">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="text-sm font-semibold text-green-700 uppercase mb-2">Départ</p>
                    <p className="font-bold text-slate-900 mb-3">{mission.pickup_address}</p>
                    {mission.pickup_date && (
                      <p className="text-sm text-slate-600 flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        {new Date(mission.pickup_date).toLocaleString('fr-FR')}
                      </p>
                    )}
                    <p className="text-sm text-slate-600 flex items-center gap-2 mt-2">
                      <User className="w-4 h-4" />
                      Contact: {getContactName(mission.pickup_contact_id)}
                    </p>
                  </div>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <p className="text-sm font-semibold text-red-700 uppercase mb-2">Arrivée</p>
                    <p className="font-bold text-slate-900 mb-3">{mission.delivery_address}</p>
                    {mission.delivery_date && (
                      <p className="text-sm text-slate-600 flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        {new Date(mission.delivery_date).toLocaleString('fr-FR')}
                      </p>
                    )}
                    <p className="text-sm text-slate-600 flex items-center gap-2 mt-2">
                      <User className="w-4 h-4" />
                      Contact: {getContactName(mission.delivery_contact_id)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Camera className="w-6 h-6 text-purple-500" />
                État des lieux
              </h2>
              <button
                onClick={() => {
                  setInspectionType(departureInspection ? 'arrival' : 'departure');
                  setShowInspectionModal(true);
                }}
                className="px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-lg font-semibold hover:shadow-lg hover:shadow-teal-500/30 transition text-sm"
              >
                + Nouvelle inspection
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className={`rounded-xl border-2 ${departureInspection ? 'bg-green-50 border-green-300' : 'bg-slate-50 border-slate-200 border-dashed'}`}>
                <div className="p-4">
                  <h3 className="font-bold mb-3 text-green-700 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    Inspection départ
                  </h3>
                  {departureInspection ? (
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Kilométrage:</span>
                        <span className="font-semibold text-slate-900">{departureInspection.mileage} km</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Carburant:</span>
                        <span className="font-semibold text-slate-900">{departureInspection.fuel_level}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Extérieur:</span>
                        <span className="font-semibold text-slate-900">{departureInspection.exterior_condition}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Intérieur:</span>
                        <span className="font-semibold text-slate-900">{departureInspection.interior_condition}</span>
                      </div>
                      {departureInspection.damages && (
                        <div className="pt-2 border-t border-green-200">
                          <span className="text-slate-600">Dommages:</span>
                          <p className="text-slate-900 mt-1">{departureInspection.damages}</p>
                        </div>
                      )}
                      <p className="text-xs text-slate-500 pt-2">
                        {new Date(departureInspection.inspected_at).toLocaleString('fr-FR')}
                      </p>
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <Camera className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-slate-500 text-sm">Aucune inspection</p>
                    </div>
                  )}
                </div>
              </div>

              <div className={`rounded-xl border-2 ${arrivalInspection ? 'bg-red-50 border-red-300' : 'bg-slate-50 border-slate-200 border-dashed'}`}>
                <div className="p-4">
                  <h3 className="font-bold mb-3 text-red-700 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5" />
                    Inspection arrivée
                  </h3>
                  {arrivalInspection ? (
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Kilométrage:</span>
                        <span className="font-semibold text-slate-900">{arrivalInspection.mileage} km</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Carburant:</span>
                        <span className="font-semibold text-slate-900">{arrivalInspection.fuel_level}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Extérieur:</span>
                        <span className="font-semibold text-slate-900">{arrivalInspection.exterior_condition}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Intérieur:</span>
                        <span className="font-semibold text-slate-900">{arrivalInspection.interior_condition}</span>
                      </div>
                      {arrivalInspection.damages && (
                        <div className="pt-2 border-t border-red-200">
                          <span className="text-slate-600">Dommages:</span>
                          <p className="text-slate-900 mt-1">{arrivalInspection.damages}</p>
                        </div>
                      )}
                      <p className="text-xs text-slate-500 pt-2">
                        {new Date(arrivalInspection.inspected_at).toLocaleString('fr-FR')}
                      </p>
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <Camera className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-slate-500 text-sm">Aucune inspection</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {mission.notes && (
            <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-6">
              <h2 className="text-xl font-bold mb-4 text-slate-900">Notes</h2>
              <p className="text-slate-700 whitespace-pre-wrap bg-slate-50 rounded-lg p-4">{mission.notes}</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4 text-slate-900">Statut</h2>
            <div className="space-y-4">
              <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 ${getStatusColor(mission.status)}`}>
                {getStatusIcon(mission.status)}
                <span className="font-bold">{getStatusLabel(mission.status)}</span>
              </div>

              <div className="space-y-2">
                {(mission.status === 'completed' || mission.status === 'in_progress') && (
                  <button
                    onClick={() => setShowInspectionViewer(true)}
                    className="w-full px-4 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white rounded-lg transition font-bold flex items-center justify-center gap-2 shadow-lg hover:shadow-teal-500/30"
                  >
                    <FileText className="w-5 h-5" />
                    Voir les états des lieux
                  </button>
                )}
                {mission.status !== 'in_progress' && mission.status !== 'completed' && mission.status !== 'cancelled' && (
                  <button
                    onClick={() => handleStatusChange('in_progress')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-lg transition font-bold flex items-center justify-center gap-2 shadow-lg hover:shadow-blue-500/30"
                  >
                    <Activity className="w-5 h-5" />
                    Démarrer
                  </button>
                )}
                {mission.status === 'in_progress' && (
                  <button
                    onClick={() => handleStatusChange('completed')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white rounded-lg transition font-bold flex items-center justify-center gap-2 shadow-lg hover:shadow-green-500/30"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    Terminer
                  </button>
                )}
                {mission.status !== 'cancelled' && mission.status !== 'completed' && (
                  <button
                    onClick={() => handleStatusChange('cancelled')}
                    className="w-full px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition font-bold flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-5 h-5" />
                    Annuler
                  </button>
                )}
              </div>
            </div>
          </div>

          {mission.price > 0 && (
            <div className="bg-gradient-to-br from-amber-50 to-yellow-50 border-2 border-amber-200 rounded-xl p-6">
              <div className="flex items-center gap-2 text-amber-700 mb-2">
                <DollarSign className="w-6 h-6" />
                <span className="text-sm font-semibold uppercase">Prix</span>
              </div>
              <p className="text-4xl font-black text-amber-900">{mission.price.toLocaleString('fr-FR')}€</p>
            </div>
          )}

          <div className="bg-white border border-slate-200 shadow-sm rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4 text-slate-900">Timeline</h2>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-2 h-2 bg-teal-500 rounded-full mt-2"></div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Mission créée</p>
                  <p className="text-xs text-slate-600">{new Date(mission.created_at).toLocaleString('fr-FR')}</p>
                </div>
              </div>
              {mission.updated_at !== mission.created_at && (
                <div className="flex gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Dernière mise à jour</p>
                    <p className="text-xs text-slate-600">{new Date(mission.updated_at).toLocaleString('fr-FR')}</p>
                  </div>
                </div>
              )}
              {inspections.map((inspection) => (
                <div key={inspection.id} className="flex gap-3">
                  <div className={`w-2 h-2 rounded-full mt-2 ${inspection.type === 'departure' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Inspection {inspection.type === 'departure' ? 'départ' : 'arrivée'}
                    </p>
                    <p className="text-xs text-slate-600">{new Date(inspection.inspected_at).toLocaleString('fr-FR')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showInspectionModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <h2 className="text-3xl font-bold mb-6 text-slate-900">
              Inspection {inspectionType === 'departure' ? 'au départ' : "à l'arrivée"}
            </h2>

            <form onSubmit={handleInspectionSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Kilométrage (km)
                  </label>
                  <input
                    type="number"
                    value={inspectionForm.mileage}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, mileage: e.target.value })}
                    className="w-full bg-white border-2 border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Niveau de carburant
                  </label>
                  <select
                    value={inspectionForm.fuel_level}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, fuel_level: e.target.value })}
                    className="w-full bg-white border-2 border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    <option value="full">Plein</option>
                    <option value="3/4">3/4</option>
                    <option value="1/2">1/2</option>
                    <option value="1/4">1/4</option>
                    <option value="empty">Vide</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    État extérieur
                  </label>
                  <select
                    value={inspectionForm.exterior_condition}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, exterior_condition: e.target.value })}
                    className="w-full bg-white border-2 border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    <option value="excellent">Excellent</option>
                    <option value="good">Bon</option>
                    <option value="fair">Moyen</option>
                    <option value="poor">Mauvais</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    État intérieur
                  </label>
                  <select
                    value={inspectionForm.interior_condition}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, interior_condition: e.target.value })}
                    className="w-full bg-white border-2 border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    <option value="excellent">Excellent</option>
                    <option value="good">Bon</option>
                    <option value="fair">Moyen</option>
                    <option value="poor">Mauvais</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  Nom de l'inspecteur
                </label>
                <input
                  type="text"
                  value={inspectionForm.inspector_name}
                  onChange={(e) => setInspectionForm({ ...inspectionForm, inspector_name: e.target.value })}
                  className="w-full bg-white border-2 border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  Dommages / Notes
                </label>
                <textarea
                  value={inspectionForm.damages}
                  onChange={(e) => setInspectionForm({ ...inspectionForm, damages: e.target.value })}
                  rows={4}
                  className="w-full bg-white border-2 border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Décrire les dommages ou observations..."
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-bold py-4 rounded-xl hover:shadow-lg hover:shadow-teal-500/50 transition"
                >
                  Enregistrer l'inspection
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowInspectionModal(false);
                    resetInspectionForm();
                  }}
                  className="px-8 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition font-bold"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAssignDriverModal && mission && (
        <AssignDriverModal
          missionId={mission.id}
          requirements={{
            pickupLat: mission.pickup_lat || 0,
            pickupLng: mission.pickup_lng || 0,
            pickupDate: mission.pickup_date ? new Date(mission.pickup_date) : undefined,
            requiredLicense: undefined,
          }}
          onClose={() => setShowAssignDriverModal(false)}
          onAssigned={() => {
            setShowAssignDriverModal(false);
            loadData();
          }}
        />
      )}

      {showInspectionViewer && mission && (
        <InspectionViewer
          missionId={mission.id}
          onClose={() => setShowInspectionViewer(false)}
        />
      )}
    </div>
  );
}
