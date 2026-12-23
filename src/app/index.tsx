import { useAuth } from '@/context/auth-provider';
import SignIn from '@/screens/SignIn';
import SignUp from '@/screens/SignUp';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

type CarSide = 'Left side' | 'Right side' | 'Front' | 'Rear';

type Annotation = {
  id: string;
  side: CarSide;
  x: number;
  y: number;
  text: string;
  photoUri?: string;
};

const CAR_SIDES: CarSide[] = ['Left side', 'Right side', 'Front', 'Rear'];
const VIEWBOX_WIDTH = 320;
const VIEWBOX_HEIGHT = 190;

export default function App() {
  const { isAuthenticated, logout } = useAuth();
  const { width: screenWidth } = useWindowDimensions();
  const [showSignUp, setShowSignUp] = useState(false);
  const [activeSide, setActiveSide] = useState<CarSide>('Left side');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<{ x: number; y: number } | null>(null);
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [annotations, setAnnotations] = useState<Annotation[]>([]);

  const canvasWidth = Math.max(280, Math.min(screenWidth - 64, 560));
  const canvasHeight = (canvasWidth * VIEWBOX_HEIGHT) / VIEWBOX_WIDTH;
  const sideAnnotations = annotations.filter((annotation) => annotation.side === activeSide);

  const handleCarPress = (event: { nativeEvent: { locationX: number; locationY: number } }) => {
    const { locationX, locationY } = event.nativeEvent;
    setSelectedPoint({
      x: Math.max(0, Math.min(1, locationX / canvasWidth)),
      y: Math.max(0, Math.min(1, locationY / canvasHeight)),
    });
    setDescription('');
    setPhotoUri(undefined);
    setModalVisible(true);
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera access needed', 'Allow camera access to attach a damage photo.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const saveAnnotation = () => {
    if (!description.trim()) {
      Alert.alert('Add a comment', 'Describe the damage before saving this note.');
      return;
    }
    if (!selectedPoint) return;

    setAnnotations((current) => [
      ...current,
      {
        id: `${Date.now()}-${current.length}`,
        side: activeSide,
        x: selectedPoint.x,
        y: selectedPoint.y,
        text: description.trim(),
        photoUri,
      },
    ]);
    setModalVisible(false);
    setDescription('');
    setPhotoUri(undefined);
  };

  if (!isAuthenticated) {
    if (showSignUp) {
      return <SignUp onNavigateToSignIn={() => setShowSignUp(false)} />;
    }
    return <SignIn onNavigateToSignUp={() => setShowSignUp(true)} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>RENTACAR · VEHICLE CHECK</Text>
          <Text style={styles.headerTitle}>Car Inspector</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => {
            logout();
            setAnnotations([]);
          }}
          style={styles.logoutButton}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.instruction}>Mark every area of the car that needs attention.</Text>

        <View style={styles.sidePicker} accessibilityRole="tablist">
          {CAR_SIDES.map((side) => {
            const count = annotations.filter((annotation) => annotation.side === side).length;
            const selected = activeSide === side;
            return (
              <TouchableOpacity
                key={side}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setActiveSide(side)}
                style={[styles.sideTab, selected && styles.sideTabSelected]}
              >
                <Text style={[styles.sideTabText, selected && styles.sideTabTextSelected]}>
                  {side}
                </Text>
                {count > 0 && <Text style={[styles.sideCount, selected && styles.sideCountSelected]}>{count}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.diagramCard}>
          <View style={styles.diagramHeading}>
            <View>
              <Text style={styles.viewLabel}>{activeSide}</Text>
              <Text style={styles.viewHint}>Tap the car where you found damage</Text>
            </View>
            <View style={styles.markerLegend}>
              <View style={styles.legendDot} />
              <Text style={styles.legendText}>{sideAnnotations.length} marked</Text>
            </View>
          </View>

          <View
            onStartShouldSetResponder={() => true}
            onResponderRelease={handleCarPress}
            style={[styles.carCanvas, { width: canvasWidth, height: canvasHeight }]}
          >
            <Svg width={canvasWidth} height={canvasHeight} viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}>
              <CarIllustration side={activeSide} />
            </Svg>
            {sideAnnotations.map((annotation, index) => (
              <View
                key={`marker-${annotation.id}`}
                pointerEvents="none"
                style={[
                  styles.markerNumber,
                  {
                    left: `${annotation.x * 100}%`,
                    top: `${annotation.y * 100}%`,
                  },
                ]}
              >
                <Text style={styles.markerNumberText}>{index + 1}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.diagramFootnote}>Damage marks are saved with this vehicle check.</Text>
        </View>

        <View style={styles.notesHeader}>
          <View>
            <Text style={styles.notesTitle}>Damage notes</Text>
            <Text style={styles.notesSubtitle}>All sides · {annotations.length} total</Text>
          </View>
          <View style={styles.totalBadge}>
            <Text style={styles.totalBadgeText}>{annotations.length}</Text>
          </View>
        </View>

        {annotations.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>+</Text></View>
            <Text style={styles.emptyTitle}>No damage recorded</Text>
            <Text style={styles.emptyCopy}>Select a side and tap a spot on the car to add a note or photo.</Text>
          </View>
        ) : (
          <FlatList
            data={annotations}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.noteList}
            renderItem={({ item, index }) => (
              <View style={styles.noteCard}>
                <View style={styles.noteTopline}>
                  <View style={styles.noteIndex}><Text style={styles.noteIndexText}>{String(index + 1).padStart(2, '0')}</Text></View>
                  <View style={styles.noteMeta}>
                    <Text style={styles.noteSide}>{item.side}</Text>
                    <Text style={styles.notePosition}>
                      {Math.round(item.x * 100)}% across · {Math.round(item.y * 100)}% down
                    </Text>
                  </View>
                </View>
                <Text style={styles.noteText}>{item.text}</Text>
                {item.photoUri && <Image source={{ uri: item.photoUri }} style={styles.notePhoto} resizeMode="cover" />}
              </View>
            )}
          />
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeadingRow}>
              <View>
                <Text style={styles.modalEyebrow}>DAMAGE REPORT · {activeSide.toUpperCase()}</Text>
                <Text style={styles.modalTitle}>Add a note</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeButton} accessibilityLabel="Close note form">
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.modalLabel}>Comment</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Describe the scratch, dent, crack..."
              placeholderTextColor="#8A96A8"
              multiline
              value={description}
              onChangeText={setDescription}
              textAlignVertical="top"
            />

            <Text style={styles.modalLabel}>Photo evidence <Text style={styles.optionalText}>OPTIONAL</Text></Text>
            <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
              {photoUri ? (
                <>
                  <Image source={{ uri: photoUri }} style={styles.photoPreview} />
                  <View style={styles.photoCopy}>
                    <Text style={styles.photoTitle}>Photo attached</Text>
                    <Text style={styles.photoHint}>Tap to retake</Text>
                  </View>
                  <Text style={styles.photoCheck}>✓</Text>
                </>
              ) : (
                <>
                  <View style={styles.cameraIcon}><Text style={styles.cameraIconText}>⌾</Text></View>
                  <View style={styles.photoCopy}>
                    <Text style={styles.photoTitle}>Take a photo</Text>
                    <Text style={styles.photoHint}>Capture this spot on the vehicle</Text>
                  </View>
                  <Text style={styles.photoArrow}>›</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setModalVisible(false);
                  setDescription('');
                  setPhotoUri(undefined);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveAnnotation}>
                <Text style={styles.saveButtonText}>Save note</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function CarIllustration({ side }: { side: CarSide }) {
  const bodyFill = '#E5EAF1';
  const bodyStroke = '#27364B';
  const glassFill = '#B8C6D8';
  const wheel = (cx: number, cy: number, r = 20) => (
    <G key={`${cx}-${cy}`}>
      <Circle cx={cx} cy={cy} r={r} fill="#182338" />
      <Circle cx={cx} cy={cy} r={r * 0.45} fill="#C9D3DF" />
    </G>
  );

  if (side === 'Front' || side === 'Rear') {
    const isFront = side === 'Front';
    return (
      <G>
        <Path d="M65 143 L76 77 Q82 63 104 56 L216 56 Q238 63 244 77 L255 143 Z" fill={bodyFill} stroke={bodyStroke} strokeWidth="4" strokeLinejoin="round" />
        <Path d="M94 75 Q100 65 112 63 L208 63 Q220 65 226 75 L235 101 L85 101 Z" fill={glassFill} stroke={bodyStroke} strokeWidth="3" strokeLinejoin="round" />
        <Path d="M160 64 L160 100" stroke={bodyStroke} strokeWidth="3" />
        {isFront ? (
          <>
            <Path d="M85 114 Q112 106 133 111 L133 133 Q108 137 82 130 Z" fill="#F7D77B" stroke={bodyStroke} strokeWidth="3" />
            <Path d="M187 111 Q208 106 235 114 L238 130 Q212 137 187 133 Z" fill="#F7D77B" stroke={bodyStroke} strokeWidth="3" />
            <Path d="M132 118 Q160 113 188 118 L184 137 L136 137 Z" fill="#75849A" stroke={bodyStroke} strokeWidth="3" />
          </>
        ) : (
          <>
            <Path d="M80 111 L126 111 L122 133 L76 129 Z" fill="#E66A70" stroke={bodyStroke} strokeWidth="3" />
            <Path d="M194 111 L240 111 L244 129 L198 133 Z" fill="#E66A70" stroke={bodyStroke} strokeWidth="3" />
            <Path d="M130 118 L190 118 L190 136 L130 136 Z" fill="#D0D8E3" stroke={bodyStroke} strokeWidth="3" />
          </>
        )}
        {wheel(100, 145, 17)}
        {wheel(220, 145, 17)}
      </G>
    );
  }

  return (
    <G transform={side === 'Right side' ? `translate(${VIEWBOX_WIDTH} 0) scale(-1 1)` : undefined}>
      <Path d="M28 130 L48 91 L99 85 L139 47 L220 47 L259 91 L291 97 L291 132 L28 132 Z" fill={bodyFill} stroke={bodyStroke} strokeWidth="4" strokeLinejoin="round" />
      <Path d="M110 84 L143 54 L174 54 L174 84 Z" fill={glassFill} stroke={bodyStroke} strokeWidth="3" />
      <Path d="M183 54 L215 54 L245 84 L183 84 Z" fill={glassFill} stroke={bodyStroke} strokeWidth="3" />
      {wheel(83, 132, 21)}
      {wheel(235, 132, 21)}
      <Path d="M28 111 L48 111" stroke="#F7D77B" strokeWidth="6" strokeLinecap="round" />
      <Path d="M280 111 L291 111" stroke="#E66A70" strokeWidth="6" strokeLinecap="round" />
    </G>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F6FA' },
  header: {
    minHeight: 76,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E4EAF1',
    paddingHorizontal: 22,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: { color: '#8090A5', fontSize: 9, fontWeight: '800', letterSpacing: 1.6, marginBottom: 3 },
  headerTitle: { fontSize: 23, fontWeight: '800', color: '#142033', letterSpacing: -0.5 },
  logoutButton: { backgroundColor: '#FFF0F0', paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10 },
  logoutText: { color: '#D74B50', fontWeight: '700', fontSize: 13 },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 36 },
  instruction: { color: '#52627A', fontSize: 15, lineHeight: 22, marginBottom: 14 },
  sidePicker: {
    flexDirection: 'row',
    backgroundColor: '#E8EDF4',
    borderRadius: 13,
    padding: 4,
    marginBottom: 14,
  },
  sideTab: {
    flex: 1,
    minHeight: 39,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 4,
  },
  sideTabSelected: { backgroundColor: '#FFFFFF', shadowColor: '#22324A', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  sideTabText: { color: '#6A7890', fontSize: 11, fontWeight: '700' },
  sideTabTextSelected: { color: '#1C2A40' },
  sideCount: { color: '#8492A5', fontSize: 10, fontWeight: '800' },
  sideCountSelected: { color: '#D74B50' },
  diagramCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 15,
    shadowColor: '#25354A',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  diagramHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  viewLabel: { color: '#1B2940', fontSize: 15, fontWeight: '800' },
  viewHint: { color: '#8895A7', fontSize: 10, marginTop: 2 },
  markerLegend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E5484D' },
  legendText: { color: '#79869A', fontSize: 10, fontWeight: '700' },
  carCanvas: { alignSelf: 'center', justifyContent: 'center', alignItems: 'center' },
  markerNumber: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    marginLeft: -13,
    marginTop: -13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5484D',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#142033',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  markerNumberText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  diagramFootnote: { color: '#9AA5B4', fontSize: 10, textAlign: 'center', marginTop: 2 },
  notesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 23, marginBottom: 11 },
  notesTitle: { color: '#1A2940', fontSize: 18, fontWeight: '800' },
  notesSubtitle: { color: '#8390A2', fontSize: 11, marginTop: 2 },
  totalBadge: { backgroundColor: '#E8EDF4', minWidth: 30, height: 30, paddingHorizontal: 8, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  totalBadgeText: { color: '#34445C', fontWeight: '800', fontSize: 12 },
  emptyState: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EAF1', borderRadius: 16, padding: 22, alignItems: 'center' },
  emptyIcon: { width: 34, height: 34, backgroundColor: '#EDF2F8', borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyIconText: { color: '#61728A', fontSize: 21, fontWeight: '400', lineHeight: 25 },
  emptyTitle: { color: '#35455D', fontSize: 13, fontWeight: '800' },
  emptyCopy: { maxWidth: 250, color: '#8A96A8', fontSize: 11, textAlign: 'center', lineHeight: 16, marginTop: 4 },
  noteList: { gap: 9 },
  noteCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EAF1', borderRadius: 14, padding: 13 },
  noteTopline: { flexDirection: 'row', alignItems: 'center', marginBottom: 9 },
  noteIndex: { width: 31, height: 31, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF0F0', marginRight: 9 },
  noteIndexText: { color: '#D74B50', fontSize: 11, fontWeight: '900' },
  noteMeta: { flex: 1 },
  noteSide: { color: '#26364D', fontSize: 12, fontWeight: '800' },
  notePosition: { color: '#8B97A8', fontSize: 10, marginTop: 2 },
  noteText: { color: '#526176', fontSize: 13, lineHeight: 19 },
  notePhoto: { width: '100%', height: 170, borderRadius: 10, marginTop: 10, backgroundColor: '#EDF1F6' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(14, 24, 39, 0.48)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 22, paddingTop: 10, paddingBottom: 28 },
  modalHandle: { width: 38, height: 4, borderRadius: 2, backgroundColor: '#D6DDE6', alignSelf: 'center', marginBottom: 18 },
  modalHeadingRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 },
  modalEyebrow: { color: '#7C899B', fontSize: 9, fontWeight: '800', letterSpacing: 1.25, marginBottom: 4 },
  modalTitle: { color: '#17253B', fontSize: 22, fontWeight: '800' },
  closeButton: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F0F3F7', alignItems: 'center', justifyContent: 'center' },
  closeButtonText: { color: '#536278', fontSize: 23, lineHeight: 25 },
  modalLabel: { color: '#33435A', fontSize: 11, fontWeight: '800', marginBottom: 7 },
  optionalText: { color: '#9AA5B4', fontSize: 8, letterSpacing: 0.8 },
  textArea: { minHeight: 94, borderRadius: 12, backgroundColor: '#F3F6FA', borderWidth: 1, borderColor: '#E4EAF1', padding: 12, color: '#26364D', fontSize: 14, marginBottom: 17 },
  photoButton: { minHeight: 68, flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', padding: 9, marginBottom: 20 },
  cameraIcon: { width: 42, height: 42, backgroundColor: '#EDF2F8', borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  cameraIconText: { color: '#526780', fontSize: 24, lineHeight: 27 },
  photoCopy: { flex: 1 },
  photoTitle: { color: '#293950', fontSize: 12, fontWeight: '800' },
  photoHint: { color: '#8B97A8', fontSize: 10, marginTop: 3 },
  photoArrow: { color: '#8794A5', fontSize: 24, paddingHorizontal: 5 },
  photoCheck: { color: '#2E9C72', fontSize: 18, fontWeight: '900', paddingHorizontal: 8 },
  photoPreview: { width: 48, height: 48, borderRadius: 8, marginRight: 10, backgroundColor: '#E5EAF1' },
  modalActions: { flexDirection: 'row', gap: 10 },
  cancelButton: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 46, borderRadius: 11, backgroundColor: '#EDF1F6' },
  cancelButtonText: { color: '#58677D', fontSize: 13, fontWeight: '800' },
  saveButton: { flex: 1.4, alignItems: 'center', justifyContent: 'center', minHeight: 46, borderRadius: 11, backgroundColor: '#1D6FDB' },
  saveButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
});
