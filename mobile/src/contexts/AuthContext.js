import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../config/supabase';
import Toast from 'react-native-toast-message';
import { Linking } from 'react-native';

const AuthContext = createContext(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isExchanging, setIsExchanging] = useState(false);
  const [handledUrls, setHandledUrls] = useState(new Set());

  useEffect(() => {
    // Configuration du listener d'état d'authentification
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // Vérification de la session existante
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Handle OAuth deep links
  useEffect(() => {
    const handleUrl = async (event) => {
      try {
        const url = typeof event === 'string' ? event : event.url;
        if (!url) return;
        if (!(url.startsWith('fleetcheck://') && url.includes('/auth/callback'))) return;
        if (handledUrls.has(url)) return;
        setHandledUrls(prev => new Set([...prev, url]));
        if (isExchanging) return;
        setIsExchanging(true);
        const { data, error } = await supabase.auth.exchangeCodeForSession(url);
        if (error) {
          console.warn('[OAuth] Session exchange error:', error?.message);
        }
        if (data?.session) {
          Toast.show({ type: 'success', text1: 'Connexion Google réussie' });
        }
      } catch (e) {
        console.warn('[OAuth] Deep link handling error', e?.message || e);
      } finally {
        setIsExchanging(false);
      }
    };

    const sub = Linking.addEventListener('url', handleUrl);
    Linking.getInitialURL().then((initialUrl) => {
      if (initialUrl) handleUrl(initialUrl);
    });
    return () => sub.remove();
  }, [isExchanging, handledUrls]);

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      Toast.show({
        type: 'error',
        text1: 'Erreur de connexion',
        text2: error.message,
      });
    } else {
      Toast.show({
        type: 'success',
        text1: 'Connexion réussie',
        text2: 'Bienvenue !',
      });
    }

    return { error };
  };

  const signUp = async (email, password) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      Toast.show({
        type: 'error',
        text1: "Erreur d'inscription",
        text2: error.message,
      });
    } else {
      Toast.show({
        type: 'success',
        text1: 'Compte créé',
        text2: 'Vérifiez votre email pour confirmer votre compte.',
      });
    }

    return { error };
  };

  const signInWithGoogle = async () => {
    try {
      const redirectTo = `fleetcheck://auth/callback`;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (error) {
        Toast.show({ type: 'error', text1: 'Google', text2: error.message });
        return { error };
      }
      if (data?.url) {
        await Linking.openURL(data.url);
      } else {
        Toast.show({ type: 'error', text1: 'Google', text2: "URL d'authentification introuvable" });
        return { error: new Error('missing oauth url') };
      }
      return {};
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Google', text2: e?.message || 'Erreur inconnue' });
      return { error: e };
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      Toast.show({
        type: 'error',
        text1: 'Erreur de déconnexion',
        text2: error.message,
      });
    } else {
      Toast.show({
        type: 'success',
        text1: 'Déconnexion réussie',
        text2: 'À bientôt !',
      });
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      session, 
      loading, 
      signIn, 
      signUp, 
      signInWithGoogle, 
      signOut, 
      isAuthenticated: !!user 
    }}>
      {children}
    </AuthContext.Provider>
  );
};
