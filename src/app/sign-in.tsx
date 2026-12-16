import { Image } from "expo-image";
import { openBrowserAsync } from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputInstance } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, ErrorText, T } from "@/components/ui";
import { SITE_URL, api, errorText } from "@/lib/api";
import { useSession } from "@/lib/session";
import { C, F } from "@/lib/theme";

const RESEND_AFTER_SEC = 30;

export default function SignIn() {
  const { signIn } = useSession();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const codeInput = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const run = async (job: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await job();
    } catch (e) {
      setError(errorText(e));
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      await api("/api/auth/send-otp", { body: { phone } });
      setStep("code");
      setCode("");
      setWait(RESEND_AFTER_SEC);
    });

  const verify = (value: string) => run(() => signIn(phone, value));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          <Image source={require("@assets/logo.png")} style={s.logo} contentFit="contain" accessibilityLabel="Little Champ Junior" />
          <View style={{ gap: 6, alignItems: "center" }}>
            <T v="title" style={{ textAlign: "center" }}>
              {step === "phone" ? "Live classes your child will love" : "Enter the 6-digit code"}
            </T>
            <T v="small" style={{ textAlign: "center", fontSize: 15, lineHeight: 21 }}>
              {step === "phone" ? "Classes 1 to 8 · Learn, ask and play every day" : `Sent by SMS to +91 ${phone}`}
            </T>
          </View>

          {step === "phone" ? (
            <View style={s.field}>
              <T v="strong" color={C.muted}>
                +91
              </T>
              <TextInput
                style={s.input}
                value={phone}
                onChangeText={(t) => setPhone(t.replace(/\D/g, "").slice(-10))}
                placeholder="Parent's mobile number"
                placeholderTextColor={C.muted}
                keyboardType="phone-pad"
                autoComplete="tel-national"
                textContentType="telephoneNumber"
                accessibilityLabel="Parent's mobile number"
                onSubmitEditing={() => phone.length === 10 && void sendCode()}
              />
            </View>
          ) : (
            <Pressable style={s.boxes} onPress={() => codeInput.current?.focus()} accessibilityLabel="Code">
              {Array.from({ length: 6 }, (_, i) => (
                <View key={i} style={[s.box, i === code.length && { borderColor: C.brand }]}>
                  <T v="title">{code[i] ?? ""}</T>
                </View>
              ))}
              <TextInput
                ref={codeInput}
                style={s.hiddenInput}
                value={code}
                autoFocus
                caretHidden
                maxLength={6}
                keyboardType="number-pad"
                autoComplete="sms-otp"
                textContentType="oneTimeCode"
                accessibilityLabel="6-digit code"
                onChangeText={(t) => {
                  const next = t.replace(/\D/g, "").slice(0, 6);
                  setCode(next);
                  if (next.length === 6) void verify(next);
                }}
              />
            </Pressable>
          )}

          <ErrorText>{error}</ErrorText>

          {step === "phone" ? (
            <Button title="Get code" onPress={() => void sendCode()} busy={busy} disabled={!/^[6-9]\d{9}$/.test(phone)} />
          ) : (
            <>
              <Button title="Continue" onPress={() => void verify(code)} busy={busy} disabled={code.length !== 6} />
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Pressable hitSlop={10} onPress={() => { setStep("phone"); setError(null); }}>
                  <T v="strong" color={C.brandDark}>
                    Change number
                  </T>
                </Pressable>
                <Pressable hitSlop={10} disabled={wait > 0 || busy} onPress={() => void sendCode()}>
                  <T v="strong" color={wait > 0 ? C.muted : C.brandDark}>
                    {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
                  </T>
                </Pressable>
              </View>
            </>
          )}

          <T v="small" style={{ textAlign: "center" }}>
            By continuing, a parent or guardian agrees to our{" "}
            <T v="small" color={C.brandDark} onPress={() => void openBrowserAsync(`${SITE_URL}/policies/terms`)}>
              Terms
            </T>{" "}
            and{" "}
            <T v="small" color={C.brandDark} onPress={() => void openBrowserAsync(`${SITE_URL}/policies/privacy`)}>
              Privacy Policy
            </T>
            .
          </T>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: "center", padding: 24, gap: 20, maxWidth: 480, width: "100%", alignSelf: "center" },
  logo: { width: "86%", aspectRatio: 7377 / 1780, alignSelf: "center" },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: 14,
    paddingHorizontal: 16,
    backgroundColor: C.card,
  },
  input: { flex: 1, height: 54, fontFamily: F.bold, fontSize: 17, color: C.ink },
  boxes: { flexDirection: "row", gap: 8, justifyContent: "center" },
  box: {
    flex: 1,
    maxWidth: 52,
    height: 56,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.card,
    alignItems: "center",
    justifyContent: "center",
  },
  hiddenInput: { position: "absolute", opacity: 0.02, width: "100%", height: "100%" },
});
