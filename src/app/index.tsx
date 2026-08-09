import { useAuth } from '@/context/auth-provider';
import SignIn from '@/screens/SignIn';
import SignUp from '@/screens/SignUp';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  FlatList,
  Alert,
  GestureResponderEvent,
} from 'react-native';
import Svg, { Path, Line, Circle, G } from 'react-native-svg';

export default function App() {
  // Authentication State
  const { isAuthenticated, logout } = useAuth();
  const [showSignUp, setShowSignUp] = useState(false);

  // Car Annotations State
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState<{ x: number; y: number } | null>(null);
  const [description, setDescription] = useState('');
  const [annotations, setAnnotations] = useState<{ id: string; x: number; y: number; text: string }[]>([]);

  // --- Handle Touch on SVG ---
  const handleSvgTouch = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;

    // Guard against undefined/NaN values
    const x = Math.round(locationX || 0);
    const y = Math.round(locationY || 0);

    setSelectedCoords({ x, y });
    setModalVisible(true);
  };

  // --- Save Annotation Note ---
  const handleSaveDescription = () => {
    if (!description.trim()) {
      Alert.alert('Empty Note', 'Please enter a description or cancel.');
      return;
    }

    if (!selectedCoords) return;
    setAnnotations((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        x: selectedCoords.x,
        y: selectedCoords.y,
        text: description,
      },
    ]);

    setDescription('');
    setModalVisible(false);
  };

  // --- AUTHENTICATION SCREEN ---
  if (!isAuthenticated) {
    if (showSignUp) {
      return <SignUp onNavigateToSignIn={() => setShowSignUp(false)} />;
    }
    return <SignIn onNavigateToSignUp={() => setShowSignUp(true)} />;
  }

  // --- MAIN APP SCREEN ---
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Car Inspector</Text>
        <TouchableOpacity
          onPress={() => {
            logout();
            setAnnotations([]);
          }}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.instruction}>
        Tap anywhere on the car image to add a note or log damage:
      </Text>

      {/* SVG Car Container */}
      <View style={styles.canvasContainer}>
        <View
          style={{ width: 320, height: 200 }}
          onStartShouldSetResponder={() => true}
          onResponderRelease={handleSvgTouch}
        >
          <Svg width="320" height="200" viewBox="0 0 320 200">
            {/* Background Car Body */}
            <Path
              d="M 30 130 L 50 90 L 100 85 L 140 45 L 220 45 L 260 90 L 290 95 L 290 130 Z"
              fill="#E2E8F0"
              stroke="#1E293B"
              strokeWidth="3"
            />

            {/* Front Window */}
            <Path
              d="M 145 52 L 175 52 L 175 85 L 110 85 Z"
              fill="#94A3B8"
              stroke="#1E293B"
              strokeWidth="2"
            />

            {/* Rear Window */}
            <Path
              d="M 182 52 L 215 52 L 248 85 L 182 85 Z"
              fill="#94A3B8"
              stroke="#1E293B"
              strokeWidth="2"
            />

            {/* Front Wheel */}
            <G>
              <Circle cx="85" cy="130" r="22" fill="#0F172A" />
              <Circle cx="85" cy="130" r="10" fill="#CBD5E1" />
            </G>

            {/* Rear Wheel */}
            <G>
              <Circle cx="235" cy="130" r="22" fill="#0F172A" />
              <Circle cx="235" cy="130" r="10" fill="#CBD5E1" />
            </G>

            {/* Render Tapped Pin Annotations */}
            {annotations.map((anno) => {
              const size = 8; // Half-size of the X arms (16px total width/height)
              return (
                <G key={anno.id}>
                  {/* First diagonal line (Top-Left to Bottom-Right) */}
                  <Line
                    x1={anno.x - size}
                    y1={anno.y - size}
                    x2={anno.x + size}
                    y2={anno.y + size}
                    stroke="#EF4444"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  {/* Second diagonal line (Bottom-Left to Top-Right) */}
                  <Line
                    x1={anno.x - size}
                    y1={anno.y + size}
                    x2={anno.x + size}
                    y2={anno.y - size}
                    stroke="#EF4444"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </G>
              );
            })}
          </Svg>
        </View>
      </View>

      {/* Logged Notes List */}
      <View style={styles.listContainer}>
        <Text style={styles.listHeader}>Logged Notes ({annotations.length})</Text>
        <FlatList
          data={annotations}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <View style={styles.noteCard}>
              <Text style={styles.noteBadge}>#{index + 1} ({item.x}, {item.y})</Text>
              <Text style={styles.noteText}>{item.text}</Text>
            </View>
          )}
        />
      </View>

      {/* Input Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Note / Description</Text>
            {selectedCoords && (
              <Text style={styles.coordsText}>
                Coordinates: X={selectedCoords.x}, Y={selectedCoords.y}
              </Text>
            )}

            <TextInput
              style={styles.textArea}
              placeholder="e.g. Scratched bumper, cracked glass..."
              multiline
              numberOfLines={4}
              value={description}
              onChangeText={setDescription}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelBtn]}
                onPress={() => {
                  setModalVisible(false);
                  setDescription('');
                }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.saveBtn]}
                onPress={handleSaveDescription}
              >
                <Text style={styles.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  logoutText: {
    color: '#EF4444',
    fontWeight: '600',
  },
  instruction: {
    fontSize: 14,
    color: '#64748B',
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
  },
  canvasContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
    marginTop: 20,
  },
  listHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 12,
  },
  noteCard: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2563EB',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  noteBadge: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#64748B',
    marginBottom: 4,
  },
  noteText: {
    fontSize: 14,
    color: '#1E293B',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 4,
  },
  coordsText: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 16,
  },
  textArea: {
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 12,
    height: 100,
    textAlignVertical: 'top',
    fontSize: 15,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  cancelBtn: {
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: {
    color: '#475569',
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
