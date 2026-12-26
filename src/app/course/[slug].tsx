import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Card, Chip, ErrorText, Icon, Loading, Message, T } from "@/components/ui";
import { ApiError, api, errorText, rupees, serverNow } from "@/lib/api";
import { PaymentCancelled, bookDemo, buyCourse } from "@/lib/payments";
import { useDashboard } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { C, F, subjectStyle } from "@/lib/theme";
import type { Coupon, Course, CoursePricing } from "@/lib/types";

export default function CourseScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const dashboard = useDashboard();
  const course = useQuery({
    queryKey: ["course", slug],
    queryFn: async () => (await api<{ course: Course }>(`/api/courses/${slug}`)).course,
  });
  const full = Boolean(course.data?.purchaseFlow);
  const pricing = useQuery({
    queryKey: ["pricing", slug],
    queryFn: () => api<CoursePricing>(`/api/courses/${slug}/purchase/pricing`),
    enabled: full,
  });
  const [picked, setPicked] = useState<string | null>(null);
  const [coupon, setCoupon] = useState<Coupon | null>(null);

  const pay = useMutation({
    mutationFn: ({ course: c, batchId }: { course: Course; batchId: string }) => {
      const order = { slug: c.slug, title: c.marketingTitle, batchId, phone: user!.phoneNational10 };
      return c.purchaseFlow ? buyCourse({ ...order, couponCode: coupon?.code ?? null }) : bookDemo({ ...order, grade: user!.childGrade ?? 1 });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      Alert.alert("You're in!", "Your classes are ready in the Classes tab.", [{ text: "See classes", onPress: () => router.dismissTo("/classes") }]);
    },
    onError: (e) => {
      if (e instanceof PaymentCancelled) Alert.alert("Payment not completed", "You have not been enrolled. You can try again any time.");
      else if (e instanceof ApiError && e.status === 0)
        Alert.alert("We are checking your payment", "Your internet dropped. If money was taken, your class will appear in a few minutes. Please do not pay again.");
      // 503 is the server's payment setup, not something a parent can fix: keep its wording out of the app.
      else if (e instanceof ApiError && e.status === 503)
        Alert.alert("Booking is paused", "Online payment is not available right now. Please try again in a few minutes, or call us to book.");
      else Alert.alert("Could not book", errorText(e));
    },
  });

  if (course.isPending) return <Loading />;
  if (course.isError) {
    return <Message icon="alert-circle" title="Could not open this program" text={errorText(course.error)} action={{ label: "Try again", onPress: () => void course.refetch() }} />;
  }
  const c = course.data;
  const { colors, icon } = subjectStyle(c.track);
  const open = c.batches.filter((b) => Date.parse(b.endsAt) > serverNow());
  const batch = open.find((b) => b.id === picked) ?? open[0];
  const forSale = (full || c.bookDemoEnabled) && batch;
  // Any batch of this program counts: a child in batch B must not be offered batch A again.
  const enrolled = dashboard.data?.enrollments.some((e) => e.courseId === c.id || e.batchId === batch?.id);
  const price = coupon ? coupon.finalAmountPaise / 100 : pricing.data ? pricing.data.basePayablePaise / 100 : c.priceRupees;
  const wasPrice = coupon && pricing.data ? pricing.data.basePayablePaise / 100 : c.compareAtPriceRupees;

  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <LinearGradient colors={colors} style={s.hero}>
          <Icon name={icon} size={110} color="rgba(255,255,255,0.16)" style={{ position: "absolute", right: -6, bottom: -14 }} />
          <T v="title" color="#fff">
            {c.marketingTitle}
          </T>
          <T color="#fff">{c.description}</T>
        </LinearGradient>
        <Card style={{ gap: 12 }}>
          {[...c.marketingBullets, ...(c.purchaseFlow?.scheduleBullets ?? [])].map((b) => (
            <View key={b} style={{ flexDirection: "row", gap: 10 }}>
              <Icon name="checkmark-circle" size={20} color={C.green} />
              <T style={{ flex: 1 }}>{b}</T>
            </View>
          ))}
        </Card>
        {c.purchaseFlow?.detailSections.map((d) => (
          <Card key={d.title} style={{ gap: 6 }}>
            <T v="strong">
              {d.emoji} {d.title}
            </T>
            {d.bullets.map((b) => (
              <T key={b} v="small" style={{ fontSize: 14 }}>
                • {b}
              </T>
            ))}
          </Card>
        ))}
        {forSale ? (
          <View style={{ gap: 10 }}>
            <T v="heading">{open.length > 1 ? "Choose your batch" : "Batch"}</T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {open.map((b) => (
                <Chip key={b.id} label={`${b.code} · ${b.dateRangeLabel}`} selected={b.id === batch.id} onPress={() => setPicked(b.id)} />
              ))}
            </View>
          </View>
        ) : null}
        {full && forSale && !enrolled ? <CouponBox slug={c.slug} applied={coupon} onChange={setCoupon} /> : null}
      </ScrollView>
      <View style={s.bottom}>
        {enrolled ? (
          <Button title="You have joined · Open study room" style={{ flex: 1 }} onPress={() => router.dismissTo("/study")} />
        ) : forSale ? (
          <>
            <View>
              <T v="heading">{rupees(price)}</T>
              {wasPrice ? (
                <T v="small" style={{ textDecorationLine: "line-through" }}>
                  {rupees(wasPrice)}
                </T>
              ) : null}
            </View>
            <Button
              title={full ? "Join program" : "Book demo"}
              style={{ flex: 1 }}
              busy={pay.isPending}
              // The price shown must be the one charged, so wait for the server's figure.
              disabled={full && !pricing.data}
              onPress={() => pay.mutate({ course: c, batchId: batch.id })}
            />
          </>
        ) : (
          <T v="strong" style={{ flex: 1, textAlign: "center" }}>
            New batches open soon
          </T>
        )}
      </View>
    </SafeAreaView>
  );
}

function CouponBox({ slug, applied, onChange }: { slug: string; applied: Coupon | null; onChange: (c: Coupon | null) => void }) {
  const [code, setCode] = useState("");
  const offers = useQuery({
    queryKey: ["coupons", slug],
    queryFn: async () => (await api<{ items: { code: string; label: string }[] }>(`/api/courses/${slug}/purchase/coupons`)).items,
  });
  const apply = useMutation({
    mutationFn: (value: string) => api<Coupon>(`/api/courses/${slug}/purchase/validate-coupon`, { body: { code: value } }),
    onSuccess: onChange,
  });

  if (applied) {
    return (
      <Card style={s.applied}>
        <Icon name="pricetag" size={20} color={C.green} />
        <View style={{ flex: 1 }}>
          <T v="strong">{applied.code} applied</T>
          <T v="small">You save {rupees(applied.couponDiscountPaise / 100)}</T>
        </View>
        <Button title="Remove" kind="outline" onPress={() => onChange(null)} />
      </Card>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      <T v="heading">Have a coupon?</T>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <TextInput
          style={s.input}
          value={code}
          onChangeText={(v) => setCode(v.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="Coupon code"
          placeholderTextColor={C.muted}
          accessibilityLabel="Coupon code"
        />
        <Button title="Apply" kind="outline" busy={apply.isPending} disabled={!code.trim()} onPress={() => apply.mutate(code.trim())} />
      </View>
      <ErrorText>{apply.isError ? errorText(apply.error) : null}</ErrorText>
      {offers.data?.map((o) => (
        <Card key={o.code} style={s.applied}>
          <View style={{ flex: 1 }}>
            <T v="strong">{o.code}</T>
            <T v="small">{o.label}</T>
          </View>
          <Button title="Use" kind="outline" disabled={apply.isPending} onPress={() => apply.mutate(o.code)} />
        </Card>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  hero: { borderRadius: 22, padding: 20, minHeight: 170, justifyContent: "flex-end", gap: 6, overflow: "hidden" },
  bottom: { flexDirection: "row", alignItems: "center", gap: 16, padding: 20, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  applied: { flexDirection: "row", alignItems: "center", gap: 12 },
  input: { flex: 1, height: 48, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, fontFamily: F.bold, fontSize: 16, color: C.ink, backgroundColor: C.card },
});
