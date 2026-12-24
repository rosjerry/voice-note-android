import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  FlatList,
  PermissionsAndroid,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import {SafeAreaProvider, useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  startCapture,
  stopCapture,
  type CapturePhase,
  type CaptureResult,
} from './capture';
import type {Note} from './domain/note';
import {loadNotes} from './storage';

type Phase = 'idle' | CapturePhase;

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState<Note[]>([]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [status, setStatus] = useState('Tap the Capture Button, then speak.');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    loadNotes()
      .then(setNotes)
      .catch(() => {
        setStatus('Could not load saved notes.');
      });
  }, []);

  const onCapturePress = useCallback(async () => {
    if (phase === 'capturing') {
      await stopCapture();
      return;
    }
    if (phase !== 'idle') {
      return;
    }

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: 'Microphone',
        message: 'Voice Note records on this device only. Nothing is uploaded.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      },
    );
    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      setStatus('Microphone permission is required to Capture.');
      return;
    }

    let currentPhase: Phase = 'capturing';
    setPhase('capturing');
    setStatus(statusForPhase('capturing'));

    try {
      const result = await startCapture(nextPhase => {
        currentPhase = nextPhase;
        setPhase(nextPhase);
        setStatus(statusForPhase(nextPhase));
      });
      setPhase('idle');
      if (!result) {
        setStatus('Nothing captured. Tap the Capture Button and speak.');
        return;
      }
      setNotes(current => [result.note, ...current]);
      setExpandedId(result.note.id);
      setStatus(statusForResult(result));
    } catch (error) {
      setPhase('idle');
      setStatus(statusForFailure(currentPhase, error));
    }
  }, [phase]);

  const busy = phase !== 'idle';
  const capturing = phase === 'capturing';
  const buttonLabel = useMemo(() => {
    if (capturing) {
      return 'Stop';
    }
    if (busy) {
      return '…';
    }
    return 'Capture';
  }, [busy, capturing]);

  return (
    <View style={[styles.screen, {paddingTop: insets.top, paddingBottom: insets.bottom}]}>
      <View style={styles.header}>
        <Text style={styles.title}>Voice Note</Text>
        <Text style={styles.status}>{status}</Text>
      </View>
      <FlatList
        data={notes}
        keyExtractor={item => item.id}
        contentContainerStyle={notes.length === 0 ? styles.emptyList : styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>No notes yet. Capture one and it will show up here.</Text>
        }
        renderItem={({item}) => {
          const open = expandedId === item.id;
          return (
            <Pressable
              onPress={() => setExpandedId(open ? null : item.id)}
              style={styles.note}>
              <Text style={styles.noteTitle}>{item.title.trim() || 'Untitled'}</Text>
              <Text style={styles.noteMeta}>{formatWhen(item.createdAt)}</Text>
              <Text style={styles.noteBody} numberOfLines={open ? undefined : 3}>
                {item.transcript.trim() || 'No transcript yet.'}
              </Text>
            </Pressable>
          );
        }}
      />
      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Capture Button"
          disabled={busy && !capturing}
          onPress={() => {
            onCapturePress().catch(() => {
              setPhase('idle');
              setStatus('Capture failed.');
            });
          }}
          style={[
            styles.captureButton,
            capturing && styles.captureButtonActive,
            busy && !capturing && styles.captureButtonBusy,
          ]}>
          <Text style={styles.captureLabel}>{buttonLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function statusForPhase(phase: CapturePhase): string {
  if (phase === 'capturing') {
    return 'Listening… tap again to stop, or pause and wait.';
  }
  if (phase === 'preparingSpeechRecognition') {
    return 'Preparing Whisper… first run copies about 148 MB.';
  }
  if (phase === 'transcribing') {
    return 'Transcribing on device. A short clip usually finishes within a minute.';
  }
  if (phase === 'preparingTitleGeneration') {
    return 'Preparing Gemma 1B… first run copies about 584 MB.';
  }
  return 'Generating a Title on device…';
}

function statusForResult(result: CaptureResult): string {
  if (result.speechRecognitionError) {
    return `Saved the Recording. Speech Recognition failed: ${result.speechRecognitionError}`;
  }
  if (result.titleGenerationError) {
    return `Saved the Transcript. Title Generation failed: ${result.titleGenerationError}`;
  }
  if (result.note.transcript.trim()) {
    return 'Saved. Tap the Capture Button for another Note.';
  }
  return 'Saved, but Speech Recognition heard no words.';
}

function statusForFailure(phase: Phase, error: unknown): string {
  if (phase !== 'idle' && phase !== 'capturing') {
    return error instanceof Error
      ? `Could not save the Note. ${error.message}`
      : 'Could not save the Note.';
  }
  return error instanceof Error ? error.message : 'Capture failed.';
}

function formatWhen(createdAt: number): string {
  try {
    return new Date(createdAt).toLocaleString();
  } catch {
    return '';
  }
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0f1419',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    color: '#f4f7fb',
    fontSize: 28,
    fontWeight: '600',
    marginBottom: 8,
  },
  status: {
    color: '#b7c2ce',
    fontSize: 15,
    lineHeight: 21,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  emptyList: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  empty: {
    color: '#8a96a3',
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  note: {
    backgroundColor: '#1a222b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  noteTitle: {
    color: '#f4f7fb',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  noteMeta: {
    color: '#8a96a3',
    fontSize: 12,
    marginBottom: 8,
  },
  noteBody: {
    color: '#c5d0db',
    fontSize: 15,
    lineHeight: 21,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  captureButton: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#3d7ea6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonActive: {
    backgroundColor: '#c23b3b',
  },
  captureButtonBusy: {
    opacity: 0.5,
  },
  captureLabel: {
    color: '#f4f7fb',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default App;
