import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

export default function DevisScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Feather name="file-text" size={64} color="#06b6d4" />
        <Text style={styles.title}>Devis</Text>
        <Text style={styles.description}>Gestion des devis</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b1220' },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: 'white', marginTop: 20 },
  description: { fontSize: 16, color: '#9ca3af', textAlign: 'center', marginTop: 12 },
});
