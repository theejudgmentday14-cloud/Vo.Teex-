import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, updateProfile, signOut,
  RecaptchaVerifier, signInWithPhoneNumber
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
  getFirestore, collection, addDoc, query, orderBy, onSnapshot,
  serverTimestamp, doc, deleteDoc, setDoc, getDoc, getDocs, limit, updateDoc, arrayUnion, where
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import {
  getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-storage.js";

/*
  1. Create a Firebase project.
  2. Add a Web App in Firebase project settings.
  3. Paste that app's config below.
*/
const firebaseConfig = {
  apiKey: "AIzaSyA6TvvR4-hUJk2cidO0c7LfHDF_QVS_BKM",
  authDomain: "votex-t.firebaseapp.com",
  projectId: "votex-t",
  storageBucket: "votex-t.firebasestorage.app",
  messagingSenderId: "1039468345419",
  appId: "1:1039468345419:web:e59ee7a8743f26f32235ce",
  measurementId: "G-QK43BE7B5D"
};

const $ = (id) => document.getElementById(id);
const authPanel = $("authPanel");
const appPanel = $("appPanel");
const authForm = $("authForm");
const postForm = $("postForm");
const template = $("postTemplate");
let authMode = "login";
let currentUser = null;
let unsubscribeFeed = null;
let unsubscribeReels = null;
let unsubscribeUsers = null;
let unsubscribeMessages = null;
let activeChatUser = null;
let activeGroupId = null;
let activeGroupName = "";
let activeProfileData = {};
let unsubscribeGroups = null;
let unsubscribeRequests = null;
let toastTimer;
let confirmationResult = null;
let recaptchaVerifier = null;
let pendingPhone = "";

if (Object.values(firebaseConfig).some(v => v.startsWith("PASTE_"))) {
  $("authMessage").textContent = "Setup required: add your Firebase web app config in public/app.js.";
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
}
function safeText(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}
function initials(name) {
  return (safeText(name, "W").trim()[0] || "W").toUpperCase();
}
function formatDate(timestamp) {
  if (!timestamp?.toDate) return "Just now";
  return timestamp.toDate().toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}
function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === "signup";
  $("loginTab").classList.toggle("active", !signup);
  $("signupTab").classList.toggle("active", signup);
  $("nameField").classList.toggle("hidden", !signup);
  $("authTitle").textContent = signup ? "Join the community" : "Welcome back";
  $("authSubtitle").textContent = signup ? "Create an account to start sharing." : "Log in to your community account.";
  $("authSubmit").textContent = signup ? "Create account" : "Log in";
  $("password").autocomplete = signup ? "new-password" : "current-password";
  $("authMessage").textContent = "";
  confirmationResult = null;
  $("phoneCodeField").classList.add("hidden");
  $("phoneCode").value = "";
}
$("loginTab").addEventListener("click", () => setAuthMode("login"));
$("signupTab").addEventListener("click", () => setAuthMode("signup"));
$("email").addEventListener("input", () => {
  const value = $("email").value.trim();
  const phoneMode = /^\+?[0-9\s().-]{7,20}$/.test(value) && !value.includes("@");
  $("password").required = !phoneMode;
  $("password").closest(".field").classList.toggle("hidden", phoneMode);
  if (!phoneMode) {
    confirmationResult = null;
    $("phoneCodeField").classList.add("hidden");
    $("authSubmit").textContent = authMode === "signup" ? "Create account" : "Log in";
  }
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  $("authSubmit").disabled = true;
  $("authMessage").textContent = "";
  const identity = $("email").value.trim();
  const password = $("password").value;
  const isPhone = /^\+?[0-9\s().-]{7,20}$/.test(identity) && !identity.includes("@");
  try {
    if (isPhone) {
      const phone = identity.replace(/[\s().-]/g, "");
      if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
        throw new Error("Enter your phone with country code, e.g. +260971234567.");
      }
      if (!confirmationResult) {
        if (authMode === "signup") {
          const displayName = $("displayName").value.trim();
          if (displayName.length < 2) throw new Error("Please enter a display name (at least 2 characters).");
        }
        if (!recaptchaVerifier) {
          recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", { size: "normal" });
        }
        await recaptchaVerifier.render();
        confirmationResult = await signInWithPhoneNumber(auth, phone, recaptchaVerifier);
        pendingPhone = phone;
        $("phoneCodeField").classList.remove("hidden");
        $("authSubmit").textContent = "Verify phone number";
        $("authMessage").textContent = "We sent an SMS code. Enter it above, then tap Verify phone number.";
        return;
      }
      const credential = await confirmationResult.confirm($("phoneCode").value.trim());
      if (authMode === "signup") {
        const displayName = $("displayName").value.trim();
        await updateProfile(credential.user, { displayName });
        await setDoc(doc(db, "users", credential.user.uid), {
          displayName, phoneNumber: pendingPhone, createdAt: serverTimestamp()
        });
        await setDoc(doc(db, "publicProfiles", credential.user.uid), {
          displayName, proMode: false, createdAt: serverTimestamp()
        });
      }
      confirmationResult = null;
      toast("Phone verified. Welcome!");
    } else {
      if (!identity.includes("@")) throw new Error("Enter a valid email address or an international phone number such as +260971234567.");
      confirmationResult = null;
      $("phoneCodeField").classList.add("hidden");
      if (authMode === "signup") {
        const displayName = $("displayName").value.trim();
        if (displayName.length < 2) throw new Error("Please enter a display name (at least 2 characters).");
        const credential = await createUserWithEmailAndPassword(auth, identity, password);
        await updateProfile(credential.user, { displayName });
        await setDoc(doc(db, "users", credential.user.uid), {
          displayName, email: identity, createdAt: serverTimestamp()
        });
        await setDoc(doc(db, "publicProfiles", credential.user.uid), {
          displayName, proMode: false, createdAt: serverTimestamp()
        });
        toast("Your account is ready. Welcome!");
      } else {
        await signInWithEmailAndPassword(auth, identity, password);
      }
    }
  } catch (error) {
    confirmationResult = null;
    $("authMessage").textContent = friendlyError(error);
    if (recaptchaVerifier) { try { await recaptchaVerifier.clear(); } catch (_) {} recaptchaVerifier = null; }
  } finally {
    $("authSubmit").disabled = false;
    if (!confirmationResult) $("authSubmit").textContent = authMode === "signup" ? "Create account" : "Log in";
  }
});

function friendlyError(error) {
  const messages = {
    "auth/email-already-in-use": "That email already has an account. Try logging in.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-phone-number": "Enter your phone number with country code, e.g. +260971234567.",
    "auth/invalid-verification-code": "That SMS code is incorrect. Try again.",
    "auth/code-expired": "That SMS code expired. Request a new one.",
    "auth/captcha-check-failed": "Complete the reCAPTCHA check and try again.",
    "auth/weak-password": "Use a password with at least 6 characters.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/network-request-failed": "Network error. Check your internet connection."
  };
  return messages[error.code] || error.message || "Something went wrong. Please try again.";
}

$("logoutBtn").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  const signedIn = Boolean(user);
  authPanel.classList.toggle("hidden", signedIn);
  appPanel.classList.toggle("hidden", !signedIn);
  $("logoutBtn").classList.toggle("hidden", !signedIn);
  $("userLabel").textContent = signedIn ? (user.displayName || user.email || user.phoneNumber) : "Not signed in";
  if (signedIn) {
    const name = user.displayName || "Community member";
    $("sideName").textContent = name;
    $("sideEmail").textContent = user.email || user.phoneNumber || "Community member";
    $("sideAvatar").textContent = initials(name);
    $("composerAvatar").textContent = initials(name);
    startFeed();
    startReels();
    startChatDirectory();
    startGroups();
    startFriendRequests();
    loadOwnProfile();
    // Create a public, email-free profile for accounts created before chat was added.
    setDoc(doc(db, "publicProfiles", user.uid), { displayName: name }, { merge: true }).catch(() => {});
  } else {
    if (unsubscribeFeed) unsubscribeFeed();
    if (unsubscribeReels) unsubscribeReels();
    if (unsubscribeUsers) unsubscribeUsers();
    if (unsubscribeMessages) unsubscribeMessages();
    if (unsubscribeGroups) unsubscribeGroups();
    if (unsubscribeRequests) unsubscribeRequests();
    activeChatUser = null; activeGroupId = null;
    $("feedList").innerHTML = "";
  }
});

$("postFile").addEventListener("change", () => {
  const file = $("postFile").files[0];
  $("fileName").textContent = file ? `${file.name} · ${formatBytes(file.size)}` : "No file selected";
});

postForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;
  const body = $("postText").value.trim();
  const file = $("postFile").files[0];
  if (!body && !file) return $("postMessage").textContent = "Write something or choose a file.";
  if (file && file.size > 25 * 1024 * 1024) return $("postMessage").textContent = "That file is larger than 25 MB.";
  $("postSubmit").disabled = true;
  $("postMessage").textContent = "";
  let uploadedPath = null;
  try {
    let attachment = null;
    if (file) {
      const safeName = file.name.replace(/[^\w.\-() ]/g, "_").slice(0, 120);
      const fileId = crypto.randomUUID();
      uploadedPath = `posts/${currentUser.uid}/${fileId}_${safeName}`;
      const fileRef = ref(storage, uploadedPath);
      $("uploadTrack").classList.remove("hidden");
      $("uploadProgress").style.width = "0%";
      await new Promise((resolve, reject) => {
        const task = uploadBytesResumable(fileRef, file, {
          contentType: file.type || "application/octet-stream"
        });
        task.on("state_changed",
          snapshot => {
            const percent = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            $("uploadProgress").style.width = `${percent}%`;
          },
          reject,
          resolve
        );
      });
      const url = await getDownloadURL(fileRef);
      attachment = {
        name: safeName, size: file.size, contentType: file.type || "application/octet-stream",
        storagePath: uploadedPath, downloadURL: url
      };
    }
    await addDoc(collection(db, "posts"), {
      uid: currentUser.uid,
      authorName: currentUser.displayName || "Community member",
      body,
      attachment,
      createdAt: serverTimestamp()
    });
    $("postText").value = "";
    $("postFile").value = "";
    $("fileName").textContent = "No file selected";
    $("postMessage").textContent = "";
    toast("Your post has been published.");
  } catch (error) {
    if (uploadedPath) {
      try { await deleteObject(ref(storage, uploadedPath)); } catch (_) {}
    }
    $("postMessage").textContent = friendlyError(error);
  } finally {
    $("postSubmit").disabled = false;
    setTimeout(() => $("uploadTrack").classList.add("hidden"), 500);
  }
});

// Reels: short video uploads stored in Firebase Storage and listed in Firestore.
$("reelFile").addEventListener("change", () => {
  const file = $("reelFile").files[0];
  $("reelFileName").textContent = file ? `${file.name} · ${formatBytes(file.size)}` : "No video selected";
});

$("reelForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;
  const file = $("reelFile").files[0];
  const caption = $("reelCaption").value.trim();
  if (!file) return $("reelMessage").textContent = "Choose a video first.";
  if (!file.type.startsWith("video/")) return $("reelMessage").textContent = "Please choose a video file.";
  if (file.size > 25 * 1024 * 1024) return $("reelMessage").textContent = "Videos must be 25 MB or smaller.";
  $("reelSubmit").disabled = true;
  $("reelMessage").textContent = "Uploading your Reel…";
  let path = null;
  try {
    const safeName = file.name.replace(/[^\w.\-() ]/g, "_").slice(0, 100);
    path = `reels/${currentUser.uid}/${crypto.randomUUID()}_${safeName}`;
    const videoRef = ref(storage, path);
    $("reelUploadTrack").classList.remove("hidden");
    $("reelUploadProgress").style.width = "0%";
    await new Promise((resolve, reject) => {
      const task = uploadBytesResumable(videoRef, file, { contentType: file.type });
      task.on("state_changed", snap => {
        $("reelUploadProgress").style.width = `${snap.bytesTransferred / snap.totalBytes * 100}%`;
      }, reject, resolve);
    });
    const videoURL = await getDownloadURL(videoRef);
    await addDoc(collection(db, "reels"), {
      uid: currentUser.uid, authorName: currentUser.displayName || "Community member",
      caption, videoURL, storagePath: path, videoName: safeName, createdAt: serverTimestamp()
    });
    $("reelCaption").value = ""; $("reelFile").value = "";
    $("reelFileName").textContent = "No video selected";
    $("reelMessage").textContent = "Your Reel is live!";
  } catch (error) {
    if (path) { try { await deleteObject(ref(storage, path)); } catch (_) {} }
    $("reelMessage").textContent = friendlyError(error);
  } finally {
    $("reelSubmit").disabled = false;
    setTimeout(() => $("reelUploadTrack").classList.add("hidden"), 600);
  }
});

function startReels() {
  if (unsubscribeReels) unsubscribeReels();
  const reelsQuery = query(collection(db, "reels"), orderBy("createdAt", "desc"), limit(40));
  unsubscribeReels = onSnapshot(reelsQuery, snapshot => {
    const list = $("reelList"); list.innerHTML = "";
    if (snapshot.empty) { list.innerHTML = '<div class="empty-state">No Reels yet. Upload the first short video!</div>'; return; }
    snapshot.forEach(item => {
      const reel = item.data();
      const card = document.createElement("article"); card.className = "panel reel-card";
      const video = document.createElement("video"); video.src = reel.videoURL; video.controls = true;
      video.playsInline = true; video.preload = "metadata";
      const info = document.createElement("div"); info.className = "reel-info";
      const author = document.createElement("strong"); author.textContent = safeText(reel.authorName, "Member");
      const caption = document.createElement("p"); caption.textContent = safeText(reel.caption);
      info.append(author, caption);
      if (currentUser?.uid === reel.uid) {
        const remove = document.createElement("button"); remove.className = "delete-post"; remove.type = "button"; remove.textContent = "×";
        remove.setAttribute("aria-label", "Delete Reel");
        remove.addEventListener("click", async () => {
          if (!confirm("Delete this Reel?")) return;
          try { await deleteDoc(doc(db, "reels", item.id)); if (reel.storagePath) await deleteObject(ref(storage, reel.storagePath)); }
          catch (error) { toast(friendlyError(error)); }
        });
        info.append(remove);
      }
      card.append(video, info); list.append(card);
    });
  }, error => { $("reelList").textContent = `Could not load Reels: ${error.message}`; });
}

// Private chats, group chats (maximum 300 members), friend requests and Pro follows.
function conversationId(a, b) { return [a, b].sort().join("_"); }
function startChatDirectory() {
  if (unsubscribeUsers) unsubscribeUsers();
  const peopleQuery = query(collection(db, "publicProfiles"), limit(100));
  unsubscribeUsers = onSnapshot(peopleQuery, snapshot => {
    const list = $("chatUsers"); list.innerHTML = "";
    const people = snapshot.docs.filter(person => person.id !== currentUser.uid);
    if (!people.length) { list.innerHTML = '<div class="empty-state">No other members yet. Invite someone to join.</div>'; return; }
    people.forEach(person => {
      const data = person.data();
      const row = document.createElement("div"); row.className = "member-row";
      const open = document.createElement("button"); open.type = "button"; open.className = "chat-user member-open";
      open.textContent = safeText(data.displayName, "Community member") + (data.proMode ? " · PRO" : "");
      open.addEventListener("click", () => openChat(person.id, safeText(data.displayName, "Community member")));
      const actions = document.createElement("div"); actions.className = "member-actions";
      const friend = document.createElement("button"); friend.type = "button"; friend.className = "mini-action"; friend.textContent = "Add friend";
      friend.addEventListener("click", () => sendFriendRequest(person.id));
      actions.append(friend);
      if (data.proMode) {
        const follow = document.createElement("button"); follow.type = "button"; follow.className = "mini-action"; follow.textContent = "Follow";
        follow.addEventListener("click", () => followProMember(person.id)); actions.append(follow);
      }
      if (activeGroupId) {
        const add = document.createElement("button"); add.type = "button"; add.className = "mini-action"; add.textContent = "Add to group";
        add.addEventListener("click", () => addGroupMember(activeGroupId, person.id)); actions.append(add);
      }
      row.append(open, actions); list.append(row);
    });
  }, error => { $("chatUsers").textContent = `Could not load members: ${error.message}`; });
}

async function loadOwnProfile() {
  try {
    const snap = await getDoc(doc(db, "publicProfiles", currentUser.uid));
    activeProfileData = snap.exists() ? snap.data() : {};
    $("proModeToggle").checked = Boolean(activeProfileData.proMode);
    $("proModeStatus").textContent = activeProfileData.proMode ? "Pro mode is on: other members can follow you." : "Turn on Pro mode to let members follow you.";
  } catch (error) { toast(friendlyError(error)); }
}
$("proModeToggle").addEventListener("change", async () => {
  if (!currentUser) return;
  const enabled = $("proModeToggle").checked;
  try {
    await setDoc(doc(db, "publicProfiles", currentUser.uid), { displayName: currentUser.displayName || "Community member", proMode: enabled }, { merge: true });
    activeProfileData.proMode = enabled;
    $("proModeStatus").textContent = enabled ? "Pro mode is on: other members can follow you." : "Pro mode is off: new follows are disabled.";
    toast(enabled ? "Pro mode enabled." : "Pro mode disabled.");
  } catch (error) { $("proModeToggle").checked = !enabled; toast(friendlyError(error)); }
});

async function sendFriendRequest(targetUid) {
  try {
    const requestId = `${targetUid}_${currentUser.uid}`;
    const requestRef = doc(db, "friendRequests", requestId);
    if ((await getDoc(requestRef)).exists()) return toast("Friend request already sent.");
    await setDoc(requestRef, { fromUid: currentUser.uid, fromName: currentUser.displayName || "Member", toUid: targetUid, status: "pending", createdAt: serverTimestamp() });
    toast("Friend request sent.");
  } catch (error) { toast(friendlyError(error)); }
}
async function followProMember(targetUid) {
  try {
    const profile = await getDoc(doc(db, "publicProfiles", targetUid));
    if (!profile.exists() || profile.data().proMode !== true) return toast("This member is not in Pro mode.");
    await setDoc(doc(db, "publicProfiles", targetUid, "followers", currentUser.uid), { uid: currentUser.uid, createdAt: serverTimestamp() });
    toast("You are now following this Pro member.");
  } catch (error) { toast(friendlyError(error)); }
}
function startFriendRequests() {
  if (unsubscribeRequests) unsubscribeRequests();
  const requestsQuery = query(collection(db, "friendRequests"), where("toUid", "==", currentUser.uid), limit(50));
  unsubscribeRequests = onSnapshot(requestsQuery, snapshot => {
    const box = $("friendRequests"); box.innerHTML = "";
    const pending = snapshot.docs.filter(item => item.data().status === "pending");
    if (!pending.length) { box.textContent = "No pending friend requests."; return; }
    pending.forEach(item => {
      const data = item.data(); const row = document.createElement("div"); row.className = "request-row";
      const label = document.createElement("span"); label.textContent = `Request from ${safeText(data.fromName, "a member")}`;
      const accept = document.createElement("button"); accept.type = "button"; accept.className = "mini-action"; accept.textContent = "Accept";
      accept.addEventListener("click", async () => { try { await updateDoc(doc(db, "friendRequests", item.id), { status: "accepted" }); toast("Friend request accepted."); } catch (error) { toast(friendlyError(error)); } });
      row.append(label, accept); box.append(row);
    });
  }, error => { box.textContent = `Could not load requests: ${error.message}`; });
}

async function createGroupChat(event) {
  event.preventDefault();
  const name = $("groupName").value.trim();
  if (!name) return;
  try {
    const group = await addDoc(collection(db, "groups"), { name, ownerUid: currentUser.uid, members: [currentUser.uid], createdAt: serverTimestamp() });
    $("groupName").value = ""; toast("Group created. Add members from the member list (maximum 300). ");
    openGroupChat(group.id, name, [currentUser.uid]);
  } catch (error) { toast(friendlyError(error)); }
}
$("groupForm").addEventListener("submit", createGroupChat);
function startGroups() {
  if (unsubscribeGroups) unsubscribeGroups();
  const groupsQuery = query(collection(db, "groups"), where("members", "array-contains", currentUser.uid), limit(100));
  unsubscribeGroups = onSnapshot(groupsQuery, snapshot => {
    const list = $("groupList"); list.innerHTML = "";
    if (snapshot.empty) list.innerHTML = '<div class="empty-state">You have not joined a group yet.</div>';
    snapshot.forEach(item => {
      const data = item.data(); const button = document.createElement("button"); button.type = "button"; button.className = "chat-user";
      button.textContent = `${safeText(data.name, "Group chat")} (${data.members.length}/300)`;
      button.classList.toggle("selected", activeGroupId === item.id);
      button.addEventListener("click", () => openGroupChat(item.id, data.name, data.members)); list.append(button);
    });
  }, error => { $("groupList").textContent = `Could not load groups: ${error.message}`; });
}
async function addGroupMember(groupId, uid) {
  try {
    const groupRef = doc(db, "groups", groupId); const snap = await getDoc(groupRef);
    if (!snap.exists()) return toast("Group not found.");
    const members = snap.data().members || [];
    if (members.includes(uid)) return toast("That member is already in the group.");
    if (members.length >= 300) return toast("This group has reached its 300-member limit.");
    await updateDoc(groupRef, { members: arrayUnion(uid) });
    toast("Member added to group.");
    const updated = await getDoc(groupRef); if (activeGroupId === groupId) openGroupChat(groupId, updated.data().name, updated.data().members);
  } catch (error) { toast(friendlyError(error)); }
}
async function openGroupChat(groupId, name, members) {
  activeGroupId = groupId; activeGroupName = name; activeChatUser = null;
  $("chatHeader").textContent = `${name} · ${members.length}/300 members`;
  $("chatInput").disabled = false; $("chatSend").disabled = false;
  if (unsubscribeMessages) unsubscribeMessages();
  const messagesQuery = query(collection(db, "groups", groupId, "messages"), orderBy("createdAt", "asc"), limit(150));
  unsubscribeMessages = onSnapshot(messagesQuery, snapshot => {
    const box = $("chatMessages"); box.innerHTML = "";
    if (snapshot.empty) box.innerHTML = '<div class="empty-state">This group is ready. Send the first message.</div>';
    snapshot.forEach(messageDoc => renderMessage(messageDoc.data(), box));
    box.scrollTop = box.scrollHeight;
  }, error => { $("chatMessages").textContent = `Could not load group messages: ${error.message}`; });
  startChatDirectory();
}
async function openChat(uid, displayName) {
  activeGroupId = null; activeChatUser = { uid, displayName };
  $("chatHeader").textContent = `Chat with ${displayName}`;
  $("chatInput").disabled = false; $("chatSend").disabled = false;
  const id = conversationId(currentUser.uid, uid);
  if (unsubscribeMessages) unsubscribeMessages();
  try {
    await setDoc(doc(db, "conversations", id), { participants: [currentUser.uid, uid].sort() }, { merge: true });
    const messagesQuery = query(collection(db, "conversations", id, "messages"), orderBy("createdAt", "asc"), limit(100));
    unsubscribeMessages = onSnapshot(messagesQuery, snapshot => {
      const box = $("chatMessages"); box.innerHTML = "";
      if (snapshot.empty) box.innerHTML = '<div class="empty-state">Say hello and start the conversation.</div>';
      snapshot.forEach(messageDoc => renderMessage(messageDoc.data(), box));
      box.scrollTop = box.scrollHeight;
    }, error => { $("chatMessages").textContent = `Could not load messages: ${error.message}`; });
  } catch (error) { toast(friendlyError(error)); }
  startChatDirectory();
}
function renderMessage(data, box) {
  const bubble = document.createElement("div"); bubble.className = `message-bubble ${data.uid === currentUser.uid ? "mine" : "theirs"}`;
  const content = document.createElement("p"); content.textContent = safeText(data.text);
  const time = document.createElement("small"); time.textContent = `${safeText(data.authorName, "Member")} · ${formatDate(data.createdAt)}`;
  bubble.append(content, time); box.append(bubble);
}
$("chatForm").addEventListener("submit", async event => {
  event.preventDefault();
  const text = $("chatInput").value.trim();
  if (!text || !currentUser || (!activeChatUser && !activeGroupId)) return;
  $("chatSend").disabled = true;
  try {
    const message = { uid: currentUser.uid, authorName: currentUser.displayName || "Member", text, createdAt: serverTimestamp() };
    if (activeGroupId) await addDoc(collection(db, "groups", activeGroupId, "messages"), message);
    else await addDoc(collection(db, "conversations", conversationId(currentUser.uid, activeChatUser.uid), "messages"), message);
    $("chatInput").value = "";
  } catch (error) { toast(friendlyError(error)); }
  finally { $("chatSend").disabled = false; }
});

function startFeed() {
  if (unsubscribeFeed) unsubscribeFeed();
  const postsQuery = query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(50));
  unsubscribeFeed = onSnapshot(postsQuery, (snapshot) => {
    const feed = $("feedList");
    feed.innerHTML = "";
    if (snapshot.empty) {
      feed.innerHTML = '<div class="empty-state">No posts yet. Be the first to share something!</div>';
      return;
    }
    snapshot.forEach((postSnapshot) => renderPost(postSnapshot.id, postSnapshot.data(), feed));
  }, (error) => {
    $("feedList").innerHTML = `<div class="empty-state">Could not load posts: ${escapeHtml(error.message)}</div>`;
  });
}

function escapeHtml(value) {
  return safeText(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  }[char]));
}

async function renderPost(postId, post, feed) {
  const fragment = template.content.cloneNode(true);
  const card = fragment.querySelector(".post-card");
  const name = safeText(post.authorName, "Community member");
  fragment.querySelector(".post-avatar").textContent = initials(name);
  fragment.querySelector(".author-name").textContent = name;
  fragment.querySelector(".post-date").textContent = formatDate(post.createdAt);
  const body = fragment.querySelector(".post-body");
  body.textContent = safeText(post.body);
  if (!post.body) body.remove();

  const attachment = post.attachment;
  if (attachment?.downloadURL) {
    const box = fragment.querySelector(".attachment");
    box.classList.remove("hidden");
    fragment.querySelector(".attachment-name").textContent = safeText(attachment.name, "Download file");
    fragment.querySelector(".attachment-size").textContent = formatBytes(attachment.size);
    const link = fragment.querySelector(".button-download");
    link.href = attachment.downloadURL;
    link.download = safeText(attachment.name, "download");
  } else {
    fragment.querySelector(".attachment").remove();
  }

  const deleteButton = fragment.querySelector(".delete-post");
  if (currentUser?.uid === post.uid) {
    deleteButton.classList.remove("hidden");
    deleteButton.addEventListener("click", async () => {
      if (!confirm("Delete this post? This cannot be undone.")) return;
      try {
        if (post.attachment?.storagePath) {
          try { await deleteObject(ref(storage, post.attachment.storagePath)); } catch (_) {}
        }
        await deleteDoc(doc(db, "posts", postId));
        toast("Post deleted.");
      } catch (error) { toast(friendlyError(error)); }
    });
  }

  const likeRef = doc(db, "posts", postId, "likes", currentUser.uid);
  const likeButton = fragment.querySelector(".like-button");
  const likeCount = fragment.querySelector(".like-count");
  async function refreshLikes() {
    const likes = await getDocs(collection(db, "posts", postId, "likes"));
    likeCount.textContent = likes.size;
    const liked = (await getDoc(likeRef)).exists();
    likeButton.classList.toggle("liked", liked);
    likeButton.firstChild.textContent = liked ? "♥ " : "♡ ";
  }
  refreshLikes().catch(() => {});
  likeButton.addEventListener("click", async () => {
    try {
      if ((await getDoc(likeRef)).exists()) await deleteDoc(likeRef);
      else await setDoc(likeRef, { uid: currentUser.uid, createdAt: serverTimestamp() });
      await refreshLikes();
    } catch (error) { toast(friendlyError(error)); }
  });

  const commentsBox = fragment.querySelector(".comments");
  const commentCount = fragment.querySelector(".comment-count");
  async function loadComments() {
    try {
      const commentQuery = query(collection(db, "posts", postId, "comments"), orderBy("createdAt", "asc"), limit(30));
      const comments = await getDocs(commentQuery);
      commentsBox.innerHTML = "";
      commentCount.textContent = `${comments.size} comments`;
      comments.forEach(commentDoc => {
        const data = commentDoc.data();
        const item = document.createElement("div");
        item.className = "comment";
        const author = document.createElement("strong");
        author.textContent = safeText(data.authorName, "Member");
        const message = document.createElement("span");
        message.textContent = safeText(data.text);
        item.append(author, message);
        commentsBox.appendChild(item);
      });
    } catch (error) { console.error("Comments could not load", error); }
  }
  await loadComments();
  fragment.querySelector(".comment-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = event.currentTarget.querySelector(".comment-input");
    const text = input.value.trim();
    if (!text) return;
    try {
      await addDoc(collection(db, "posts", postId, "comments"), {
        uid: currentUser.uid, authorName: currentUser.displayName || "Community member",
        text, createdAt: serverTimestamp()
      });
      input.value = "";
      await loadComments();
    } catch (error) { toast(friendlyError(error)); }
  });
  feed.appendChild(fragment);
}
