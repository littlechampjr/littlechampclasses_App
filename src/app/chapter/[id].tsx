import { useLocalSearchParams } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Card, Icon, Loading, Message, T, type IconName } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useChapter } from "@/lib/queries";
import { C } from "@/lib/theme";
import { openVideo } from "@/lib/video";

export default function ChapterScreen() {
  const { id, enrollmentId } = useLocalSearchParams<{ id: string; enrollmentId: string }>();
  const chapter = useChapter(enrollmentId, id);
  if (chapter.isPending) return <Loading />;
  if (chapter.isError) {
    return <Message icon="cloud-offline" title="Could not open this chapter" text={errorText(chapter.error)} action={{ label: "Try again", onPress: () => void chapter.refetch() }} />;
  }
  const c = chapter.data;
  const pdfs = [
    { title: "Class notes", items: c.classNotes },
    { title: "Chapter PDFs", items: c.chapterPdfs },
    { title: "Homework solutions", items: c.dhaSolutions },
  ].filter((group) => group.items.length > 0);

  return (
    <ScrollView contentContainerStyle={s.page}>
      <View>
        <T v="small">{c.chapterMeta.subjectLabel}</T>
        <T v="title">{c.chapterMeta.chapterTitle}</T>
      </View>
      {c.lectures.length > 0 ? (
        <View style={s.section}>
          <T v="heading">Videos</T>
          {c.lectures.map((l) => (
            <Item
              key={l.id}
              icon="play"
              color={C.brand}
              title={l.title}
              detail={[l.teacherName, l.durationSec ? `${Math.max(1, Math.round(l.durationSec / 60))} min` : ""].filter(Boolean).join(" · ")}
              onPress={() => openVideo({ title: l.title, url: l.videoUrl })}
            />
          ))}
        </View>
      ) : null}
      {pdfs.map((group) => (
        <View key={group.title} style={s.section}>
          <T v="heading">{group.title}</T>
          {group.items.map((p) => (
            <Item key={p.id} icon="document-text" color={C.sky} title={p.title} detail={p.publishedAtLabel} onPress={() => void openBrowserAsync(p.pdfUrl)} />
          ))}
        </View>
      ))}
      {c.lectures.length === 0 && pdfs.length === 0 ? (
        <Message icon="time" title="Coming soon" text="Your teacher has not added videos or notes to this chapter yet." />
      ) : null}
    </ScrollView>
  );
}

function Item({ icon, color, title, detail, onPress }: { icon: IconName; color: string; title: string; detail: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.85 }}>
      <Card style={s.item}>
        <View style={[s.badge, { backgroundColor: color }]}>
          <Icon name={icon} size={20} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <T v="strong">{title}</T>
          {detail ? <T v="small">{detail}</T> : null}
        </View>
        <Icon name="chevron-forward" size={20} color={C.muted} />
      </Card>
    </Pressable>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 20, flexGrow: 1 },
  section: { gap: 12 },
  item: { flexDirection: "row", alignItems: "center", gap: 14 },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
