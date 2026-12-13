import { useContext, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { File } from "expo-file-system";
import { decode } from "base64-arraybuffer";
import { AuthContext } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

export default function Profile() {
  const [form, setForm] = useState({ name: "", email: "", password: "", description: "" });

  const [errors, setErrors] = useState({});

  const { user } = useContext(AuthContext);
  const path = `${user.id}/profile.jpeg`; // the folder is the user id
  const [photoUrl, setPhotoUrl] = useState(null);
  const [busy, setBusy] = useState(true);
  const [permission, requestPermission] = ImagePicker.useMediaLibraryPermissions();

  // READ: runs when the screen opens.
  useEffect(() => {
    // The bucket is private, so ask for a link that works for one hour.
    supabase.storage
      .from("photos")
      .createSignedUrl(path, 60 * 60)
      .then(({ data, error }) => {
        // "Object not found" only means no picture has been uploaded yet.
        if (error && !error.message.includes("not found")) {
          Alert.alert("Could not load picture", error.message);
        }
        setPhotoUrl(data?.signedUrl ?? null);
        setBusy(false);
      });
  }, []);

  async function choosePhoto() {
    // 1. ASK, at the moment of use
    if (!permission.granted) {
      const answer = await requestPermission();
      if (!answer.granted) {
        if (answer.canAskAgain) {
          Alert.alert("Permission needed", "We need your photos to set a profile picture.");
        } else {
          // The box will not appear again. Only Settings can change it.
          Alert.alert("Permission needed", "Allow photo access in Settings.", [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: () => Linking.openSettings() },
          ]);
        }
        return;
      }
    }

    // 2. GET a picture from the gallery
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (result.canceled) return;

    // 3. SEND it to Supabase Storage
    const asset = result.assets[0];
    const oldPhoto = photoUrl;
    setPhotoUrl(asset.uri); // show the chosen picture straight away
    setBusy(true);
    try {
      const base64 = await new File(asset.uri).base64();
      const { error } = await supabase.storage.from("photos").upload(path, decode(base64), {
        contentType: asset.mimeType ?? "image/jpeg",
        upsert: true, // replace the old picture
      });
      if (error) throw error;
    } catch (e) {
      setPhotoUrl(oldPhoto); // it was not saved, so put the old one back
      Alert.alert("Upload failed", e.message);
    } finally {
      setBusy(false);
    }
  }

  function update(key, text) {
    setForm((old) => ({ ...old, [key]: text }));
  }

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!form.email.includes("@")) e.email = "That does not look like an email";
    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 8) e.password = "Password must be at least 8 characters";
    if (!form.description.trim()) e.description = "Description is required";
    return e;
  }

  function onSubmit() {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    Alert.alert("Success", "Profile updated successfully");
    console.log("Profile data:", form);
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Profile</Text>

        <Pressable
          style={styles.photoWrapper}
          onPress={choosePhoto}
          disabled={busy || !permission}
        >
          <View style={styles.photoCircle}>
            {photoUrl ? (
              <Image source={photoUrl} style={styles.photo} />
            ) : busy ? (
              <ActivityIndicator />
            ) : (
              <Text style={styles.noPhoto}>No photo</Text>
            )}
          </View>
          <Text style={styles.photoLink}>{busy ? "Please wait..." : "Choose a picture"}</Text>
        </Pressable>

        <Text style={styles.label}>Name <Text style={styles.star}>*</Text></Text>
        <TextInput
          style={styles.input}
          value={form.name}
          onChangeText={(t) => update("name", t)}
          placeholder="Your name"
          autoCorrect={false}
        />
        {errors.name && <Text style={styles.error}>{errors.name}</Text>}

        <Text style={styles.label}>Email <Text style={styles.star}>*</Text></Text>
        <TextInput
          style={styles.input}
          value={form.email}
          onChangeText={(t) => update("email", t)}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {errors.email && <Text style={styles.error}>{errors.email}</Text>}

        <Text style={styles.label}>Password <Text style={styles.star}>*</Text></Text>
        <TextInput
          style={styles.input}
          value={form.password}
          onChangeText={(t) => update("password", t)}
          placeholder="At least 8 characters"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
        {errors.password && <Text style={styles.error}>{errors.password}</Text>}

        <Text style={styles.label}>Description <Text style={styles.star}>*</Text></Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={form.description}
          onChangeText={(t) => update("description", t)}
          placeholder="Tell us about yourself"
          multiline
          textAlignVertical="top"
        />
        {errors.description && <Text style={styles.error}>{errors.description}</Text>}

        <Pressable style={styles.button} onPress={onSubmit}>
          <Text style={styles.buttonText}>Save profile</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: "#EEF1F4" },
  content: { padding: 16, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: "700", color: "#1B2027", marginBottom: 8 },
  label: { fontSize: 14, fontWeight: "600", color: "#4A535F", marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D5DAE0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: "#1B2027",
  },
  photoWrapper: { alignItems: "center", marginVertical: 8 },
  photoCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D5DAE0",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photo: { width: "100%", height: "100%" },
  noPhoto: { fontSize: 13, color: "#6B7684" },
  photoLink: { marginTop: 8, fontSize: 14, fontWeight: "600", color: "#7C3AED" },
  star: { color: "#D93025" },
  multiline: { minHeight: 100 },
  error: { fontSize: 13, color: "#D93025", marginTop: 4 },
  button: {
    backgroundColor: "#18A999",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 20,
  },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});
