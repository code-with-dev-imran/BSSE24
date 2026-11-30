// Course detail — fetched from Supabase by id

import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState, useEffect } from "react";
import { FontAwesome } from "@expo/vector-icons";
import { supabase } from "../../lib/supabase";

export default function CourseDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch single course by id
    supabase
      .from("courses")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setCourse(data);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <ActivityIndicator style={styles.center} size="large" />;
  if (error)
    return (
      <View style={styles.screen}>
        <Text style={styles.body}>{error}</Text>
      </View>
    );
  if (!course)
    return (
      <View style={styles.screen}>
        <Text style={styles.body}>No course found.</Text>
      </View>
    );

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: course.code,
          // Edit button in header
          headerRight: () => (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/add-update-course",
                  params: { id: course.id },
                })
              }
              style={{ marginRight: 16 }}
            >
              <FontAwesome name="pencil" size={20} color="#7C3AED" />
            </Pressable>
          ),
        }}
      />

      <Text style={styles.title}>{course.title}</Text>
      <Text style={styles.code}>{course.code}</Text>

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Instructor</Text>
          <Text style={styles.value}>{course.instructor || "—"}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Semester</Text>
          <Text style={styles.value}>{course.semester || "—"}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Credits</Text>
          <Text style={styles.value}>{course.credits}</Text>
        </View>
      </View>

      {course.description && (
        <>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.body}>{course.description}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#EEF1F4", padding: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 24, fontWeight: "700", color: "#1B2027", marginBottom: 4 },
  code: { fontSize: 14, color: "#6B7684", marginBottom: 16 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 16, marginBottom: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#E0E0E0" },
  label: { fontSize: 15, color: "#6B7684" },
  value: { fontSize: 15, fontWeight: "600", color: "#1B2027" },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#1B2027", marginBottom: 8 },
  body: { fontSize: 15, color: "#4A535F", lineHeight: 22 },
});
