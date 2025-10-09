import { useEffect, useState } from 'react';
import { Calendar, Users, MapPin, Clock, Euro, Plus, X, Check, ChevronLeft, ChevronRight, Search, Filter, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

interface Mission {
  id: string;
  reference: string;
  pickup_address: string;
  delivery_address: string;
  pickup_date: string;
  delivery_date: string;
  status: string;
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_plate: string;
  vehicle_image_url: string;
  price: number;
  notes: string;
  created_at: string;
}

interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company_name: string;
  role: string;
  has_calendar_access: boolean;
  is_active: boolean;
}

interface Assignment {
  id: string;
  mission_id: string;
  contact_id: string;
  payment_ht: number;
  commission: number;
  status: string;
  assigned_at: string;
  mission?: Mission;
  contact?: Contact;
}

interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  mission_id: string;
  contact_id: string;
  color: string;
}

export default function TeamMissions() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'calendar' | 'team' | 'assignments'>('calendar');
  const [missions, setMissions] = useState<Mission[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');

  const [assignmentForm, setAssignmentForm] = useState({
    contact_id: '',
    payment_ht: 0,
    commission: 0,
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);

    try {
      await Promise.all([
        loadMissions(),
        loadContacts(),
        loadAssignments(),
        loadCalendarEvents(),
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMissions = async () => {
    const { data, error } = await supabase
      .from('missions')
      .select('*')
      .eq('user_id', user!.id)
      .order('pickup_date', { ascending: true });

    if (error) throw error;
    setMissions(data || []);
  };

  const loadContacts = async () => {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('user_id', user!.id)
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) throw error;
    setContacts(data || []);
  };

  const loadAssignments = async () => {
    const { data, error } = await supabase
      .from('mission_assignments')
      .select(`
        *,
        mission:missions(*),
        contact:contacts(*)
      `)
      .eq('user_id', user!.id)
      .order('assigned_at', { ascending: false });

    if (error) throw error;
    setAssignments(data || []);
  };

  const loadCalendarEvents = async () => {
    const { data, error } = await supabase
      .from('calendar_events')
      .select('*')
      .eq('user_id', user!.id);

    if (error) throw error;
    setCalendarEvents(data || []);
  };

  const handleAssignMission = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedMission || !assignmentForm.contact_id) return;

    try {
      const { error } = await supabase
        .from('mission_assignments')
        .insert([{
          mission_id: selectedMission.id,
          contact_id: assignmentForm.contact_id,
          user_id: user!.id,
          assigned_by: user!.id,
          payment_ht: assignmentForm.payment_ht,
          commission: assignmentForm.commission,
          notes: assignmentForm.notes,
        }]);

      if (error) throw error;

      await loadData();
      setShowAssignModal(false);
      setSelectedMission(null);
      setAssignmentForm({
        contact_id: '',
        payment_ht: 0,
        commission: 0,
        notes: '',
      });
    } catch (error) {
      console.error('Error assigning mission:', error);
      alert('Erreur lors de l\'assignation de la mission');
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek };
  };

  const getEventsForDay = (day: number) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    return calendarEvents.filter(event => {
      const eventDate = new Date(event.start_date);
      return eventDate.toDateString() === date.toDateString();
    });
  };

  const getMissionsForDay = (day: number) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    return missions.filter(mission => {
      const missionDate = new Date(mission.pickup_date);
      return missionDate.toDateString() === date.toDateString();
    });
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          contact.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || contact.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const unassignedMissions = missions.filter(mission =>
    !assignments.some(a => a.mission_id === mission.id)
  );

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

  const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);
  const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mb-2">
            Gestion d'équipe & Missions
          </h1>
          <p className="text-slate-600 text-lg">Planifiez et assignez vos missions</p>
        </div>
        <Link
          to="/missions/create"
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl hover:from-teal-600 hover:to-cyan-600 transition-all shadow-lg hover:shadow-xl"
        >
          <Plus className="w-5 h-5" />
          Nouvelle mission
        </Link>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('calendar')}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === 'calendar'
              ? 'text-teal-600 border-b-2 border-teal-600'
              : 'text-slate-600 hover:text-teal-600'
          }`}
        >
          <Calendar className="w-5 h-5 inline mr-2" />
          Calendrier
        </button>
        <button
          onClick={() => setActiveTab('team')}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === 'team'
              ? 'text-teal-600 border-b-2 border-teal-600'
              : 'text-slate-600 hover:text-teal-600'
          }`}
        >
          <Users className="w-5 h-5 inline mr-2" />
          Équipe
        </button>
        <button
          onClick={() => setActiveTab('assignments')}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === 'assignments'
              ? 'text-teal-600 border-b-2 border-teal-600'
              : 'text-slate-600 hover:text-teal-600'
          }`}
        >
          <Check className="w-5 h-5 inline mr-2" />
          Assignations ({assignments.length})
        </button>
      </div>

      {activeTab === 'calendar' && (
        <div className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={previousMonth}
              className="p-2 hover:bg-slate-100 rounded-lg transition"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h2 className="text-2xl font-bold">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h2>
            <button
              onClick={nextMonth}
              className="p-2 hover:bg-slate-100 rounded-lg transition"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {dayNames.map(day => (
              <div key={day} className="text-center font-bold text-slate-600 py-2">
                {day}
              </div>
            ))}

            {Array.from({ length: startingDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square"></div>
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dayMissions = getMissionsForDay(day);
              const dayEvents = getEventsForDay(day);
              const isToday = new Date().toDateString() === new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toDateString();

              return (
                <div
                  key={day}
                  className={`aspect-square border rounded-lg p-2 hover:border-teal-500 transition ${
                    isToday ? 'bg-teal-50 border-teal-500' : 'bg-white'
                  }`}
                >
                  <div className={`text-sm font-semibold mb-1 ${isToday ? 'text-teal-600' : 'text-slate-700'}`}>
                    {day}
                  </div>
                  <div className="space-y-1">
                    {dayMissions.slice(0, 2).map(mission => (
                      <div
                        key={mission.id}
                        className="text-xs bg-teal-500 text-white px-1 py-0.5 rounded truncate cursor-pointer hover:bg-teal-600"
                        title={`${mission.reference} - ${mission.vehicle_brand} ${mission.vehicle_model}`}
                      >
                        {mission.reference}
                      </div>
                    ))}
                    {dayMissions.length > 2 && (
                      <div className="text-xs text-slate-500">
                        +{dayMissions.length - 2} plus
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'team' && (
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher un contact..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">Tous les rôles</option>
              <option value="driver">Chauffeur</option>
              <option value="manager">Manager</option>
              <option value="dispatcher">Dispatcher</option>
            </select>
            <Link
              to="/contacts"
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all shadow-lg"
            >
              <UserPlus className="w-5 h-5" />
              Ajouter
            </Link>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredContacts.map(contact => (
              <div
                key={contact.id}
                className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-xl p-6 hover:shadow-xl transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                      {contact.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{contact.name}</h3>
                      <p className="text-sm text-slate-600">{contact.role}</p>
                    </div>
                  </div>
                  {contact.has_calendar_access && (
                    <div className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                      Calendrier ✓
                    </div>
                  )}
                </div>
                <div className="space-y-2 text-sm text-slate-600">
                  <p>{contact.email}</p>
                  <p>{contact.phone}</p>
                  {contact.company_name && <p className="font-semibold">{contact.company_name}</p>}
                </div>
                <div className="mt-4 flex gap-2">
                  <button className="flex-1 px-4 py-2 bg-teal-50 text-teal-600 rounded-lg hover:bg-teal-100 transition text-sm font-semibold">
                    Voir missions
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'assignments' && (
        <div className="space-y-6">
          {unassignedMissions.length > 0 && (
            <div className="backdrop-blur-xl bg-amber-500/10 border border-amber-400/30 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-amber-900 mb-4">
                Missions non assignées ({unassignedMissions.length})
              </h3>
              <div className="space-y-3">
                {unassignedMissions.map(mission => (
                  <div
                    key={mission.id}
                    className="flex items-center justify-between bg-white rounded-xl p-4"
                  >
                    <div className="flex-1">
                      <h4 className="font-semibold text-slate-900">{mission.reference}</h4>
                      <p className="text-sm text-slate-600 mt-1">
                        {mission.vehicle_brand} {mission.vehicle_model} {mission.vehicle_plate && `• ${mission.vehicle_plate}`}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {mission.pickup_address}
                        </span>
                        <span>
                          → {mission.delivery_address}
                        </span>
                      </div>
                      <p className="text-sm text-teal-600 font-semibold mt-2">
                        {new Date(mission.pickup_date).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedMission(mission);
                        setShowAssignModal(true);
                      }}
                      className="px-4 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-lg hover:from-teal-600 hover:to-cyan-600 transition"
                    >
                      Assigner
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="backdrop-blur-xl bg-white/70 border border-slate-200 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              Toutes les assignations
            </h3>
            <div className="space-y-3">
              {assignments.map(assignment => (
                <div
                  key={assignment.id}
                  className="border border-slate-200 rounded-xl p-4 hover:shadow-lg transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-semibold text-slate-900">{assignment.mission?.reference}</h4>
                      <p className="text-sm text-slate-600 mt-1">
                        {assignment.mission?.vehicle_brand} {assignment.mission?.vehicle_model}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {assignment.contact?.name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {new Date(assignment.assigned_at).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-teal-600">
                        {assignment.payment_ht.toFixed(2)}€ HT
                      </div>
                      {assignment.commission > 0 && (
                        <div className="text-xs text-slate-600">
                          Commission: {assignment.commission.toFixed(2)}€
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showAssignModal && selectedMission && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-slate-900">Assigner une mission</h3>
              <button
                onClick={() => setShowAssignModal(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-4 p-4 bg-teal-50 rounded-xl">
              <h4 className="font-semibold text-slate-900">{selectedMission.reference}</h4>
              <p className="text-sm text-slate-600 mt-1">
                {selectedMission.vehicle_brand} {selectedMission.vehicle_model} {selectedMission.vehicle_plate && `• ${selectedMission.vehicle_plate}`}
              </p>
              <div className="flex items-center gap-2 mt-2 text-sm text-slate-600">
                <MapPin className="w-4 h-4" />
                <span>{selectedMission.pickup_address} → {selectedMission.delivery_address}</span>
              </div>
              <p className="text-sm text-teal-600 font-semibold mt-2">
                {new Date(selectedMission.pickup_date).toLocaleDateString('fr-FR', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>

            <form onSubmit={handleAssignMission} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Contact / Chauffeur
                </label>
                <select
                  value={assignmentForm.contact_id}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, contact_id: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  required
                >
                  <option value="">Sélectionner un contact</option>
                  {contacts.map(contact => (
                    <option key={contact.id} value={contact.id}>
                      {contact.name} - {contact.role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Paiement HT (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={assignmentForm.payment_ht}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, payment_ht: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Commission (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={assignmentForm.commission}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, commission: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={assignmentForm.notes}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, notes: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  rows={3}
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="flex-1 px-6 py-3 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 text-white rounded-xl hover:from-teal-600 hover:to-cyan-600 transition shadow-lg"
                >
                  Assigner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
