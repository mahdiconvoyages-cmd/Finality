import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Configuration Supabase pour React Native avec Expo
// SYNCHRONIZED WITH WEB PROJECT - Uses same database instance
const SUPABASE_URL = Constants.expoConfig?.extra?.SUPABASE_URL || 'https://erdxgujquowvkhmudaai.supabase.co';
const SUPABASE_ANON_KEY = Constants.expoConfig?.extra?.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVyZHhndWpxdW93dmtobXVkYWFpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk4NTM3MTMsImV4cCI6MjA3NTQyOTcxM30.p3h0WyuRSyQI3pBN6v-R9-gcsK4qhujh3gjsl_LOad8';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
