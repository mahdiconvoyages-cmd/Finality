import { supabase } from '../lib/supabase';

export type MissionStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export async function updateMissionStatus(missionId: string, status: MissionStatus) {
  if (!missionId) throw new Error('missionId required');
  const { error } = await supabase
    .from('missions')
    .update({ status })
    .eq('id', missionId);
  if (error) throw error;
  return { ok: true } as const;
}

export async function createMission(payload: {
  title: string;
  reference: string;
  created_by: string;
  status: MissionStatus;
  driver_id: string | null;
  vehicle_brand: string;
  vehicle_model: string;
  pickup_address: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  pickup_date: string; // ISO
  pickup_contact_name: string | null;
  pickup_contact_phone: string | null;
  delivery_address: string;
  delivery_lat: number | null;
  delivery_lng: number | null;
  delivery_contact_name: string | null;
  delivery_contact_phone: string | null;
}) {
  const { data, error } = await supabase
    .from('missions')
    .insert(payload as any)
    .select('id')
    .single();
  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const, id: data?.id as string };
}
