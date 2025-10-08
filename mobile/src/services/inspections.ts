import { supabase } from '../lib/supabase';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type InspectionPayload = {
  missionId: string;
  type: 'departure' | 'arrival';
  km: string;
  keysCount?: number;
  fuel: number;
  photos?: Record<string, string | null>; // local URIs
  signature?: string | null; // base64
  arrivalDocUri?: string | null; // local URI
  reference?: string;
  createdAt?: string;
};

const QUEUE_KEY = 'pending_inspections_v1';

export async function enqueueInspection(payload: InspectionPayload) {
  const listRaw = await AsyncStorage.getItem(QUEUE_KEY);
  const list = listRaw ? JSON.parse(listRaw) : [];
  list.push({ ...payload, createdAt: new Date().toISOString() });
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(list));
}

async function uploadToStorage(bucket: string, path: string, data: Blob, contentType: string) {
  const { data: up, error } = await supabase.storage.from(bucket).upload(path, data, {
    contentType,
    upsert: true,
  });
  if (error) throw error;
  return up?.path as string;
}

async function uriToBlob(uri: string): Promise<{ blob: Blob; contentType: string } | null> {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) return null;
    const res = await fetch(uri);
    const blob = await res.blob();
    const typeFromBlob = (blob as any).type as string | undefined;
    let contentType = typeFromBlob || 'application/octet-stream';
    if (contentType === 'application/octet-stream') {
      const ext = uri.split('.').pop()?.toLowerCase();
      if (ext === 'png') contentType = 'image/png';
      else if (ext === 'jpg' || ext === 'jpeg') contentType = 'image/jpeg';
      else if (ext === 'pdf') contentType = 'application/pdf';
    }
    return { blob, contentType };
  } catch {
    return null;
  }
}

export async function saveInspection(payload: InspectionPayload): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    const bucket = 'inspections';
    const uploads: Record<string, string> = {};
    const ts = Date.now();

    // Upload guided photos
    if (payload.photos) {
      for (const [key, uri] of Object.entries(payload.photos)) {
        if (!uri) continue;
        const converted = await uriToBlob(uri);
        if (!converted) continue;
        const path = `${payload.missionId}/${payload.type}/${ts}_${key}.jpg`;
        const p = await uploadToStorage(bucket, path, converted.blob, converted.contentType);
        uploads[`photo_${key}`] = p;
      }
    }
    // Upload arrival doc if any
    if (payload.arrivalDocUri) {
      const converted = await uriToBlob(payload.arrivalDocUri);
      if (converted) {
        const path = `${payload.missionId}/${payload.type}/${ts}_doc.${converted.contentType.includes('pdf') ? 'pdf' : 'jpg'}`;
        const p = await uploadToStorage(bucket, path, converted.blob, converted.contentType);
        uploads['arrival_doc'] = p;
      }
    }

    // Insert row
    const { data, error } = await supabase
      .from('inspections')
      .insert({
        mission_id: payload.missionId,
        type: payload.type,
        km: payload.km,
        keys_count: payload.keysCount ?? null,
        fuel: payload.fuel,
        photos: uploads,
        signature: payload.signature ?? null,
        reference: payload.reference ?? null,
      })
      .select('id')
      .single();
    if (error) throw error;
    return { ok: true, id: data?.id };
  } catch (e: any) {
    return { ok: false, error: e?.message || 'save failed' };
  }
}

export async function pushOrQueueInspection(payload: InspectionPayload) {
  const res = await saveInspection(payload);
  if (!res.ok) await enqueueInspection(payload);
  return res;
}

export async function flushInspectionQueue() {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  if (!raw) return { pushed: 0, remaining: 0 };
  const list: InspectionPayload[] = JSON.parse(raw);
  const remaining: InspectionPayload[] = [];
  let pushed = 0;
  for (const item of list) {
    const res = await saveInspection(item);
    if (res.ok) pushed++; else remaining.push(item);
  }
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return { pushed, remaining: remaining.length };
}
