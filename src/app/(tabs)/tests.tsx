import { router } from "expo-router";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card, Icon, Loading, Message, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useTests } from "@/lib/queries";
import { C } from "@/lib/theme";

export default function Tests() {
  const tests = useTests();
  if (tests.isPending) return <Loading />;
  if (tests.isError) {
    return <Message icon="cloud-offline" title="Could not load tests" text={errorText(tests.error)} action={{ label: "Try again", onPress: () => void tests.refetch() }} />;
  }
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      <FlatList
        data={tests.data}
        keyExtractor={(t) => t.id}
        contentContainerStyle={s.list}
        onRefresh={() => void tests.refetch()}
        refreshing={tests.isRefetching}
        ListHeaderComponent={
          <View style={{ marginBottom: 4 }}>
            <T v="title">Practice tests</T>
            <T v="small" style={{ fontSize: 14 }}>
              Short tests to check what you have learned
            </T>
          </View>
        }
        ListEmptyComponent={<Message icon="trophy" title="No tests yet" text="New tests will show up here." />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => pressed && { opacity: 0.85 }}
            onPress={() => router.push({ pathname: "/test/[id]", params: { id: item.id } })}
          >
            <Card style={s.card}>
              <View style={s.badge}>
                <Icon name="document-text" size={24} color={C.brand} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <T v="strong">{item.title}</T>
                <T v="small">
                  {item.questionCount} questions · {item.durationMins} min · {item.totalMarks} marks
                </T>
              </View>
              <Icon name="chevron-forward" size={20} color={C.muted} />
            </Card>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  list: { padding: 20, gap: 12, flexGrow: 1 },
  card: { flexDirection: "row", alignItems: "center", gap: 14 },
  badge: { width: 48, height: 48, borderRadius: 14, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" },
});
