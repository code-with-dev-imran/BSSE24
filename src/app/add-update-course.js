// Add or Edit course — if id param exists it's edit mode, otherwise add mode

import { useContext, useState, useEffect } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { Controller, useForm } from "react-hook-form";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import Input from "../components/Input";
import { supabase } from "../lib/supabase";
import { AuthContext } from "../context/AuthContext";

export default function AddUpdateCourse() {
  const params = useLocalSearchParams();
  const id = params.id;
  const isEdit = !!id;
  console.log("params:", params, "id:", id, "isEdit:", isEdit);
  const router = useRouter();
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(isEdit);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState(null);

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      code: "",
      title: "",
      credits: "",
      semester: "",
      instructor: "",
      description: "",
    },
  });

  // In edit mode, fetch existing course and pre-fill the form
  useEffect(() => {
    if (!isEdit) return;
    supabase
      .from("courses")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (error) {
          setServerError(error.message);
        } else {
          reset({
            code: data.code || "",
            title: data.title || "",
            credits: String(data.credits || ""),
            semester: data.semester || "",
            instructor: data.instructor || "",
            description: data.description || "",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  const addCourse = async (formData) => {
    const { error } = await supabase.from("courses").insert({
      user_id: user.id,
      code: formData.code,
      title: formData.title,
      credits: Number(formData.credits),
      semester: formData.semester || null,
      instructor: formData.instructor || null,
      description: formData.description || null,
    });
    if (error) throw error;
  };

  const updateCourse = async (formData) => {
    const { error, data } = await supabase
      .from("courses")
      .update({
        code: formData.code,
        title: formData.title,
        credits: Number(formData.credits),
        semester: formData.semester || null,
        instructor: formData.instructor || null,
        description: formData.description || null,
      })
      .eq("id", id);

      console.log("=========>",error, data)
    if (error) throw error;
  };

  const onSubmit = async (formData) => {
    setBusy(true);
    setServerError(null);
    try {
      isEdit ? await updateCourse(formData) : await addCourse(formData);
      router.back();
    } catch (error) {
      setServerError(error.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ActivityIndicator style={styles.center} size="large" />;

  return (
    <>
    <Stack.Screen options={{ title: isEdit ? "Edit Course" : "Add Course" }} />
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#EEF1F4" }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.screen}
      >
        {serverError && <Text style={styles.serverError}>{serverError}</Text>}

        {/* Course Code — required */}
        <Controller
          control={control}
          name="code"
          rules={{ required: "Course code is required" }}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <Input
              label="Course Code"
              required
              value={value}
              onChangeText={onChange}
              error={error?.message}
              placeholder="e.g. CS-101"
            />
          )}
        />

        {/* Title — required */}
        <Controller
          control={control}
          name="title"
          rules={{ required: "Title is required" }}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <Input
              label="Title"
              required
              value={value}
              onChangeText={onChange}
              error={error?.message}
              placeholder="e.g. Intro to Programming"
            />
          )}
        />

        {/* Credits — required, must be a number */}
        <Controller
          control={control}
          name="credits"
          rules={{
            required: "Credits is required",
            pattern: { value: /^[0-9]+$/, message: "Must be a number" },
          }}
          render={({ field: { onChange, value }, fieldState: { error } }) => (
            <Input
              label="Credits"
              required
              value={value}
              onChangeText={onChange}
              error={error?.message}
              placeholder="e.g. 3"
              keyboardType="numeric"
            />
          )}
        />

        {/* Semester — optional */}
        <Controller
          control={control}
          name="semester"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Semester"
              value={value}
              onChangeText={onChange}
              placeholder="e.g. Fall 2024"
            />
          )}
        />

        {/* Instructor — optional */}
        <Controller
          control={control}
          name="instructor"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Instructor"
              value={value}
              onChangeText={onChange}
              placeholder="e.g. Sir Imran"
            />
          )}
        />

        {/* Description — optional */}
        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, value } }) => (
            <Input
              label="Description"
              value={value}
              onChangeText={onChange}
              placeholder="Brief description"
              multiline
            />
          )}
        />

        <Pressable
          style={[styles.button, busy && styles.buttonDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={busy}
        >
          <Text style={styles.buttonText}>
            {busy
              ? isEdit ? "Saving..." : "Adding..."
              : isEdit ? "Save Changes" : "Add Course"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, paddingTop: 24 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  serverError: {
    backgroundColor: "#FDECEA",
    color: "#E53935",
    padding: 12,
    borderRadius: 10,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 8,
  },
  button: {
    backgroundColor: "#7C3AED",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 24,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#FFF", fontSize: 16, fontWeight: "700" },
});
