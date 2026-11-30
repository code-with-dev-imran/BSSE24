import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useState, useCallback, useContext, useEffect } from "react";
import { FontAwesome } from "@expo/vector-icons";
import { supabase } from "../../lib/supabase";
import { SavedContext } from "../../context/SavedContext";

export default function Courses() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState([]);
  const { saved, toggle } = useContext(SavedContext);

  const handleDelete = (item) => {
    Alert.alert("Delete", `Are you sure you want to delete ${item.title}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          supabase.from("courses").delete().eq("id", item.id).then(() => {
            setData((old) => old.filter((c) => c.id !== item.id));
          });
        },
      },
    ]);
  };


  useFocusEffect(useCallback(() => {
    supabase.from('courses').select('*').order('created_at', { ascending: false }).then(({ error, data }) => {
      if (error) {
        setError(error)
        setLoading(false)
      } else {
        setData(data);
        setLoading(false)

      }
    })
  }, []))


  if (loading) return <ActivityIndicator style={styles.center} size="large" />;
  if (error) return <Text style={styles.msg}>{error}</Text>;

  return (
    <View style={styles.screen}>
      <FlatList
        ListEmptyComponent={<Text style={styles.msg}>Nothing here yet.</Text>}
        data={data}
        keyExtractor={(item) => String(item.id)}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() =>
              router.push({
                pathname: "/course/[id]",
                params: { id: item.id },
              })
            }
          >
            <View style={styles.info}>
              <Text style={styles.code}>{item.code}</Text>
              <Text style={styles.title}>{item.title}</Text>
            </View>
            <Pressable onPress={() => toggle(item)} hitSlop={10} style={{ marginRight: 12 }}>
              <FontAwesome
                name={saved.some((c) => c.id === item.id) ? "star" : "star-o"}
                size={22}
                color="#F5B301"
              />
            </Pressable>
            <Pressable onPress={() => handleDelete(item)} hitSlop={10}>
              <FontAwesome name="trash-o" size={20} color="#E53935" />
            </Pressable>
          </Pressable>
        )}
      />

    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#EEF1F4", padding: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  msg: { flex: 1, textAlign: "center", marginTop: 40, fontSize: 15, color: "#6B7684" },
  row: { backgroundColor: "#FFFFFF", padding: 16, borderRadius: 10, flexDirection: "row", alignItems: "center" },
  info: { flex: 1 },
  code: { fontSize: 12, color: "#6B7684" },
  title: { fontSize: 17, fontWeight: "700", color: "#1B2027" },
  gap: { height: 10 },
});
