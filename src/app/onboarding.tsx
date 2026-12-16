import { useState } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Chip, ErrorText, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useSession } from "@/lib/session";
import { C, F } from "@/lib/theme";

export default function Onboarding() {
  const { saveProfile } = useSession();
  const [childName, setChildName] = useState("");
  const [grade, setGrade] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!grade) return;
    setBusy(true);
    setError(null);
    try {
      await saveProfile({ childName: childName.trim(), childGrade: grade, learningGoal: "School Curriculum" });
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 4 }}>
            <T v="title">Who is learning?</T>
            <T v="small" style={{ fontSize: 15 }}>
              Teachers and classmates will see this name in class.
            </T>
          </View>
          <TextInput
            style={s.input}
            value={childName}
            onChangeText={setChildName}
            placeholder="Child's first name"
            placeholderTextColor={C.muted}
            maxLength={40}
            autoCapitalize="words"
            accessibilityLabel="Child's first name"
          />
          <T v="heading">Which class?</T>
          <View style={s.grades}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
              <Chip key={g} label={`Class ${g}`} selected={grade === g} onPress={() => setGrade(g)} />
            ))}
          </View>
          <ErrorText>{error}</ErrorText>
          <Button title="Start learning" onPress={() => void save()} busy={busy} disabled={!childName.trim() || !grade} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: "center", padding: 24, gap: 20, maxWidth: 480, width: "100%", alignSelf: "center" },
  input: {
    height: 54,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: 14,
    paddingHorizontal: 16,
    backgroundColor: C.card,
    fontFamily: F.bold,
    fontSize: 17,
    color: C.ink,
  },
  grades: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});
