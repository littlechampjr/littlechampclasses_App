import Constants from "expo-constants";
import { router } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { useState } from "react";
import { Alert, Linking, Pressable, ScrollView, Share, StyleSheet, Switch, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Card, Chip, ErrorText, Icon, T, type IconName } from "@/components/ui";
import { SITE_URL, SUPPORT_PHONE, errorText } from "@/lib/api";
import { setRemindersEnabled, useRemindersEnabled } from "@/lib/reminders";
import { useSession } from "@/lib/session";
import { C, F } from "@/lib/theme";

export default function Profile() {
  const { user, saveProfile, signOut, deleteAccount } = useSession();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reminders, setReminders] = useRemindersEnabled();
  if (!user) return null;

  const toggleReminders = async (on: boolean) => {
    setReminders(on);
    const granted = await setRemindersEnabled(on);
    if (on && !granted) {
      setReminders(false);
      Alert.alert("Notifications are off", "To get class reminders, allow notifications for Little Champ Junior in your phone settings.", [
        { text: "Not now", style: "cancel" },
        { text: "Open settings", onPress: () => void Linking.openSettings() },
      ]);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await saveProfile({ childName: name.trim(), childGrade: grade, learningGoal: user.learningGoal });
      setEditing(false);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert(
      "Delete this account?",
      `${user.childName}'s classes, scores and questions are erased for good, and you lose access to your programs. This cannot be undone.`,
      [
        { text: "Keep account", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => void deleteAccount().catch((e: unknown) => Alert.alert("Account not deleted", errorText(e))),
        },
      ],
    );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <T v="title">Profile</T>
        <Card style={{ gap: 16 }}>
          <View style={s.row}>
            <View style={s.avatar}>
              <T v="title" color="#fff">
                {user.childName.charAt(0).toUpperCase()}
              </T>
            </View>
            <View style={{ flex: 1 }}>
              <T v="heading">{user.childName}</T>
              <T v="small">
                Class {user.childGrade} · +91 {user.phoneNational10}
              </T>
            </View>
            {editing ? null : (
              <Pressable
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                onPress={() => {
                  setName(user.childName);
                  setGrade(user.childGrade ?? 1);
                  setEditing(true);
                }}
              >
                <Icon name="create-outline" size={24} color={C.brandDark} />
              </Pressable>
            )}
          </View>
          {editing ? (
            <>
              <TextInput style={s.input} value={name} onChangeText={setName} maxLength={40} accessibilityLabel="Child's name" />
              <View style={s.grades}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
                  <Chip key={g} label={`Class ${g}`} selected={grade === g} onPress={() => setGrade(g)} />
                ))}
              </View>
              <ErrorText>{error}</ErrorText>
              <View style={s.row}>
                <Button title="Cancel" kind="outline" style={{ flex: 1 }} onPress={() => setEditing(false)} />
                <Button title="Save" style={{ flex: 1 }} busy={busy} disabled={!name.trim()} onPress={() => void save()} />
              </View>
            </>
          ) : null}
        </Card>

        <Card style={{ paddingVertical: 4 }}>
          <Row icon="ribbon" label="Weekly report card" onPress={() => router.push("/report-card")} />
          <View style={[s.link, { borderBottomWidth: 1, borderBottomColor: C.line }]}>
            <Icon name="notifications" size={20} color={C.brand} />
            <View style={{ flex: 1 }}>
              <T v="strong">Class reminders</T>
              <T v="small">15 minutes before every live class</T>
            </View>
            <Switch
              accessibilityLabel="Class reminders"
              value={Boolean(reminders)}
              disabled={reminders === null}
              onValueChange={(on) => void toggleReminders(on)}
              trackColor={{ true: C.brand, false: C.line }}
              thumbColor="#fff"
            />
          </View>
          <Row icon="help-buoy" label="Ask a doubt" onPress={() => router.push("/doubts")} />
          <Row icon="people" label="Parent-teacher meeting" onPress={() => router.push("/meetings")} />
          <Row icon="call" label="Talk to us" onPress={() => void Linking.openURL(`tel:+91${SUPPORT_PHONE}`)} />
          <Row icon="chatbubble-ellipses" label="Share feedback" onPress={() => router.push("/feedback")} />
          <Row
            icon="gift"
            label="Invite a friend"
            onPress={() => void Share.share({ message: `We learn with live classes on Little Champ Junior. Try a live demo class: ${SITE_URL}` })}
          />
          <Row icon="document-text" label="Terms of use" onPress={() => void openBrowserAsync(`${SITE_URL}/policies/terms`)} />
          <Row icon="shield-checkmark" label="Privacy policy" onPress={() => void openBrowserAsync(`${SITE_URL}/policies/privacy`)} last />
        </Card>

        <Button
          title="Log out"
          kind="outline"
          icon="log-out-outline"
          onPress={() =>
            Alert.alert("Log out?", "You will need a new code to sign in again.", [
              { text: "Stay", style: "cancel" },
              { text: "Log out", style: "destructive", onPress: () => void signOut() },
            ])
          }
        />
        <Pressable accessibilityRole="button" hitSlop={8} onPress={confirmDelete}>
          <T v="strong" color={C.red} style={{ textAlign: "center" }}>
            Delete account
          </T>
        </Pressable>
        <T v="small" style={{ textAlign: "center" }}>
          Version {Constants.expoConfig?.version}
        </T>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, label, onPress, last = false }: { icon: IconName; label: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.link, !last && { borderBottomWidth: 1, borderBottomColor: C.line }]}>
      <Icon name={icon} size={20} color={C.brand} />
      <T v="strong" style={{ flex: 1 }}>
        {label}
      </T>
      <Icon name="chevron-forward" size={18} color={C.muted} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  grades: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  input: { height: 50, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, fontFamily: F.bold, fontSize: 16, color: C.ink },
  link: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54 },
});
