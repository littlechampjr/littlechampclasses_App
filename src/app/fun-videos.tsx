import { FlatList, StyleSheet, useWindowDimensions } from "react-native";
import { BiteTile } from "@/components/fun";
import { Loading, Message } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useFunVideos } from "@/lib/queries";

export default function QuickBites() {
  const bites = useFunVideos("bite");
  const { width } = useWindowDimensions();
  const tile = (width - 20 * 2 - 12) / 2;
  if (bites.isPending) return <Loading />;
  if (bites.isError) {
    return <Message icon="cloud-offline" title="Could not load videos" text={errorText(bites.error)} action={{ label: "Try again", onPress: () => void bites.refetch() }} />;
  }
  return (
    <FlatList
      data={bites.data}
      keyExtractor={(v) => v.id}
      numColumns={2}
      columnWrapperStyle={{ gap: 12 }}
      contentContainerStyle={s.list}
      onRefresh={() => void bites.refetch()}
      refreshing={bites.isRefetching}
      ListEmptyComponent={<Message icon="play-circle" title="No videos yet" text="New Quick Bites come every week." />}
      renderItem={({ item }) => <BiteTile video={item} width={tile} />}
    />
  );
}

const s = StyleSheet.create({ list: { padding: 20, gap: 20, flexGrow: 1 } });
