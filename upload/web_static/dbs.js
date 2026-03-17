// Konfigurasi Firebase Anda
const firebaseConfig = {
    apiKey: "AIzaSyAk-0bfLE8m00HMHGR4HFctW58KRWi_Psw",
    authDomain: "xbibz-tools.firebaseapp.com",
    databaseURL: "https://xbibz-tools-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "xbibz-tools",
    storageBucket: "xbibz-tools.appspot.com",
    messagingSenderId: "728866559765",
    appId: "1:728866559765:web:c44d19112638a86a377b1c"
};

// Inisialisasi Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.database();

// --- AUTHENTICATION FUNCTIONS ---

function signUpWithEmail(email, password) {
    return auth.createUserWithEmailAndPassword(email, password);
}
function signInWithEmail(email, password) {
    return auth.signInWithEmailAndPassword(email, password);
}
function signInWithGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    return auth.signInWithPopup(provider);
}
function signOutUser() {
    return auth.signOut();
}
function resetPassword(email) {
    return auth.sendPasswordResetEmail(email);
}
function onAuthChange(callback) {
    return auth.onAuthStateChanged(callback);
}


// --- DATABASE FUNCTIONS (FILE HANDLING) ---

const CHUNK_SIZE = 1 * 1024 * 1024; 

async function uploadFileAsChunks(userId, file, onProgress) {
    const fileId = db.ref().child('files').push().key;
    const fileRef = db.ref(`users/${userId}/files/${fileId}`);
    
    const metadata = {
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        createdAt: firebase.database.ServerValue.TIMESTAMP,
        chunkCount: Math.ceil(file.size / CHUNK_SIZE)
    };

    await fileRef.child('metadata').set(metadata);
    onProgress(5); 

    const chunksRef = fileRef.child('chunks');
    const reader = new FileReader();
    let chunkIndex = 0;

    return new Promise((resolve, reject) => {
        function readNextChunk() {
            if (chunkIndex * CHUNK_SIZE >= file.size) {
                onProgress(100);
                resolve(fileId);
                return;
            }

            const start = chunkIndex * CHUNK_SIZE;
            const end = Math.min(start + CHUNK_SIZE, file.size);
            const blob = file.slice(start, end);
            
            reader.onload = async (e) => {
                try {
                    const base64Chunk = e.target.result.split(',')[1];
                    await chunksRef.child(chunkIndex).set(base64Chunk);
                    
                    chunkIndex++;
                    const progress = 5 + Math.round((chunkIndex / metadata.chunkCount) * 95);
                    onProgress(progress);
                    
                    readNextChunk();
                } catch (error) {
                    console.error("Error uploading chunk:", error);
                    reject(error);
                }
            };

            reader.onerror = (error) => {
                console.error("FileReader error:", error);
                reject(error);
            };

            reader.readAsDataURL(blob);
        }
        
        readNextChunk();
    });
}

function getUserFiles(userId, callback) {
    const userFilesRef = db.ref(`users/${userId}/files`);
    userFilesRef.on('value', (snapshot) => {
        const filesData = snapshot.val() || {};
        callback(filesData);
    });
}

async function getFileData(fileId, onProgress) {
    const usersRef = db.ref('users');
    const snapshot = await usersRef.once('value');
    const users = snapshot.val();
    
    let fileData = null;
    let ownerId = null;

    if (users) {
        for (const userId in users) {
            if (users[userId].files && users[userId].files[fileId]) {
                fileData = users[userId].files[fileId];
                ownerId = userId;
                break;
            }
        }
    }

    if (!fileData || !fileData.metadata) {
        throw new Error("File not found or metadata is missing.");
    }

    const metadata = fileData.metadata;
    const chunkCount = metadata.chunkCount;
    const chunksRef = db.ref(`users/${ownerId}/files/${fileId}/chunks`);
    
    const decodedChunks = [];
    let totalSize = 0;
    onProgress(0);

    for (let i = 0; i < chunkCount; i++) {
        const chunkSnapshot = await chunksRef.child(i).once('value');
        const base64Chunk = chunkSnapshot.val();
        if (!base64Chunk) {
            throw new Error(`Chunk ${i} is missing.`);
        }

        const byteCharacters = atob(base64Chunk);
        const byteArray = new Uint8Array(byteCharacters.length);
        for (let j = 0; j < byteCharacters.length; j++) {
            byteArray[j] = byteCharacters.charCodeAt(j);
        }
        
        decodedChunks.push(byteArray);
        totalSize += byteArray.length;

        const progress = Math.round(((i + 1) / chunkCount) * 100);
        onProgress(progress);
    }

    const finalByteArray = new Uint8Array(totalSize);
    let offset = 0;
    for (const chunk of decodedChunks) {
        finalByteArray.set(chunk, offset);
        offset += chunk.length;
    }
    
    const blob = new Blob([finalByteArray], { type: metadata.type });
    const blobUrl = URL.createObjectURL(blob);

    return { blobUrl, metadata };
}

function deleteFile(userId, fileId) {
    const fileRef = db.ref(`users/${userId}/files/${fileId}`);
    return fileRef.remove();
}

// --- NEW PROFILE FUNCTIONS ---

/**
 * Menyimpan data profil pengguna (nickname dan foto profil).
 * @param {string} userId
 * @param {object} profileData - { nickname: string, pfp: string (base64) }
 * @returns {Promise<void>}
 */
function saveUserProfile(userId, profileData) {
    const profileRef = db.ref(`profiles/${userId}`);
    return profileRef.update(profileData);
}

/**
 * Mengambil data profil pengguna.
 * @param {string} userId
 * @returns {Promise<object|null>}
 */
async function getUserProfile(userId) {
    const profileRef = db.ref(`profiles/${userId}`);
    const snapshot = await profileRef.once('value');
    return snapshot.val();
}