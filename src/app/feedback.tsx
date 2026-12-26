import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { Button, ErrorText, Icon, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useSession } from "@/lib/session";
import { C, F } from "@/lib/theme";

export default function Feedback() {
  const { user } = useSession();
  const [rating, setRating] = useState(0);
  const [improve, setImprove] = useState("");
  const [other, setOther] = useState("");
  const send = useMutation({
    mutationFn: () =>
      api("/api/feedback", {
        body: {
          name: user!.childName,
          mobileNumber: user!.phoneNational10,
          rating,
          improvementSuggestions: improve.trim(),
          additionalFeedback: other.trim(),
        },
      }),
    onSuccess: () => Alert.alert("Thank you!", "Your message has reached our team.", [{ text: "Done", onPress: () => (router.canGoBack() ? router.back() : router.replace("/profile")) }]),
  });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <T v="heading">How do you like Little Champ Junior?</T>
        <View style={s.stars}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${n} of 5 stars`} onPress={() => setRating(n)}>
              <Icon name={n <= rating ? "star" : "star-outline"} size={40} color={C.gold} />
            </Pressable>
          ))}
        </View>
        <T v="strong">What can we make better?</T>
        <TextInput style={s.input} multiline maxLength={2000} value={improve} onChangeText={setImprove} accessibilityLabel="What can we make better?" />
        <T v="strong">Anything else? (optional)</T>
        <TextInput style={s.input} multiline maxLength={2000} value={other} onChangeText={setOther} accessibilityLabel="Anything else?" />
        <ErrorText>{send.isError ? errorText(send.error) : null}</ErrorText>
        <Button title="Send" busy={send.isPending} disabled={!rating} onPress={() => send.mutate()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 14 },
  stars: { flexDirection: "row", gap: 12, marginBottom: 8 },
  input: {
    minHeight: 100,
    textAlignVertical: "top",
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: 14,
    padding: 14,
    fontFamily: F.semi,
    fontSize: 16,
    color: C.ink,
    backgroundColor: C.card,
  },
});
