import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  deleteDoc,
  writeBatch,
  onSnapshot,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

const { createApp } = Vue;

let auth, db;
if (isFirebaseConfigured) {
  const fbApp = initializeApp(firebaseConfig);
  auth = getAuth(fbApp);
  db = getFirestore(fbApp);
}

createApp({
  data() {
    return {
      firebaseConfigured: isFirebaseConfigured,
      user: null,
      authMode: "login",
      authForm: { email: "", password: "" },
      authError: "",
      authLoading: false,

      rows: [],
      loadingRows: false,
      unsubscribeSnapshot: null,

      errorMessage: "",
      saving: false,

      newRow: { author: "", title: "", digital: false, realCopy: false }
    };
  },

  mounted() {
    if (!this.firebaseConfigured) return;

    onAuthStateChanged(auth, (firebaseUser) => {
      this.user = firebaseUser;
      if (firebaseUser) {
        this.subscribeToRows(firebaseUser.uid);
      } else {
        this.rows = [];
        if (this.unsubscribeSnapshot) {
          this.unsubscribeSnapshot();
          this.unsubscribeSnapshot = null;
        }
      }
    });
  },

  methods: {
    // ---------- AUTH ----------
    async handleAuthSubmit() {
      this.authError = "";
      this.authLoading = true;
      try {
        if (this.authMode === "login") {
          await signInWithEmailAndPassword(auth, this.authForm.email, this.authForm.password);
        } else {
          await createUserWithEmailAndPassword(auth, this.authForm.email, this.authForm.password);
        }
        this.authForm.password = "";
      } catch (err) {
        this.authError = this.friendlyAuthError(err);
      } finally {
        this.authLoading = false;
      }
    },

    async handleLogout() {
      await signOut(auth);
    },

    friendlyAuthError(err) {
      const code = err.code || "";
      if (code.includes("email-already-in-use")) return "That email is already registered. Try signing in instead.";
      if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) return "Incorrect email or password.";
      if (code.includes("weak-password")) return "Password should be at least 6 characters.";
      if (code.includes("invalid-email")) return "Please enter a valid email address.";
      return "Something went wrong. Please try again.";
    },

    // ---------- DATA (per-user Firestore collection) ----------
    subscribeToRows(uid) {
      this.loadingRows = true;
      const rowsRef = collection(db, "users", uid, "books");
      const q = query(rowsRef, orderBy("createdAt", "asc"));

      this.unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
        this.rows = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        this.loadingRows = false;
      }, (err) => {
        this.errorMessage = "Failed to load your data: " + err.message;
        this.loadingRows = false;
      });
    },

    // ---------- CSV IMPORT ----------
    handleFileUpload(event) {
      this.errorMessage = "";
      const file = event.target.files[0];
      if (!file) return;

      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.trim().toLowerCase(),
        complete: async (results) => {
          try {
            const parsedRows = this.normalizeRows(results.data);
            if (parsedRows.length === 0) {
              this.errorMessage = "The CSV was parsed but no valid rows were found.";
              return;
            }
            await this.saveRowsBatch(parsedRows);
          } catch (err) {
            this.errorMessage = err.message;
          } finally {
            if (this.$refs.fileInput) this.$refs.fileInput.value = "";
          }
        },
        error: (err) => {
          this.errorMessage = "Failed to parse CSV: " + err.message;
        }
      });
    },

    normalizeRows(data) {
      const requiredHeaders = ["author", "title", "digital", "real copy"];
      const foundHeaders = data.length ? Object.keys(data[0]) : [];
      const missing = requiredHeaders.filter(h => !foundHeaders.includes(h));

      if (missing.length) {
        throw new Error(
          "CSV is missing expected column(s): " + missing.join(", ") +
          ". Found columns: " + foundHeaders.join(", ")
        );
      }

      return data.map(row => ({
        author: (row["author"] || "").trim(),
        title: (row["title"] || "").trim(),
        digital: this.toBoolean(row["digital"]),
        realCopy: this.toBoolean(row["real copy"])
      }));
    },

    toBoolean(value) {
      if (typeof value !== "string") return false;
      const v = value.trim().toLowerCase();
      return v === "true" || v === "yes" || v === "1" || v === "y";
    },

    async saveRowsBatch(newRows) {
      this.saving = true;
      try {
        const batch = writeBatch(db);
        const rowsRef = collection(db, "users", this.user.uid, "books");
        newRows.forEach(r => {
          const newDocRef = doc(rowsRef);
          batch.set(newDocRef, { ...r, createdAt: Date.now() });
        });
        await batch.commit();
      } catch (err) {
        this.errorMessage = "Failed to save rows: " + err.message;
      } finally {
        this.saving = false;
      }
    },

    // ---------- MANUAL ADD / DELETE ----------
    async addRow() {
      if (!this.newRow.author || !this.newRow.title) return;
      this.saving = true;
      try {
        const rowsRef = collection(db, "users", this.user.uid, "books");
        await addDoc(rowsRef, {
          author: this.newRow.author.trim(),
          title: this.newRow.title.trim(),
          digital: !!this.newRow.digital,
          realCopy: !!this.newRow.realCopy,
          createdAt: Date.now()
        });
        this.newRow = { author: "", title: "", digital: false, realCopy: false };
      } catch (err) {
        this.errorMessage = "Failed to add row: " + err.message;
      } finally {
        this.saving = false;
      }
    },

    async deleteRow(rowId) {
      this.saving = true;
      try {
        await deleteDoc(doc(db, "users", this.user.uid, "books", rowId));
      } catch (err) {
        this.errorMessage = "Failed to remove row: " + err.message;
      } finally {
        this.saving = false;
      }
    },

    async clearAllRows() {
      if (!confirm("Remove all rows? This cannot be undone.")) return;
      this.saving = true;
      try {
        const batch = writeBatch(db);
        this.rows.forEach(r => {
          batch.delete(doc(db, "users", this.user.uid, "books", r.id));
        });
        await batch.commit();
      } catch (err) {
        this.errorMessage = "Failed to clear rows: " + err.message;
      } finally {
        this.saving = false;
      }
    }
  }
}).mount("#app");
