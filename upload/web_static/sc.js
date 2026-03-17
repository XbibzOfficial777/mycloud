document.addEventListener('DOMContentLoaded', () => {
    // Cek halaman API, gak perlu auth check berat2
    if (document.body.id === 'api-page') return;

    const bodyId = document.body.id;

    onAuthChange(async user => {
        const protectedPages = ['dashboard-page', 'profile-page'];
        const authPages = ['login-page', 'register-page'];

        if (user) {
            // Kalau user login tapi akses halaman login/daftar, lempar ke dashboard
            if (authPages.includes(bodyId)) {
                window.location.href = 'index.html';
                return;
            }

            // Ambil profil kalo di halaman protected
            if (protectedPages.includes(bodyId)) {
                try {
                    const profile = await getUserProfile(user.uid);
                    if (bodyId === 'dashboard-page') initDashboardPage(user, profile);
                    if (bodyId === 'profile-page') initProfilePage(user, profile);
                } catch (e) {
                    console.error("Error fetching profile:", e);
                    // Fallback minimal kalo profil gagal load
                    if (bodyId === 'dashboard-page') initDashboardPage(user, null);
                }
            }
        } else {
            // Kalau gak login tapi akses dashboard/profil, tendang ke login
            if (protectedPages.includes(bodyId)) {
                window.location.href = 'login.html';
            }
        }
    });

    if (bodyId === 'login-page') initLoginPage();
    if (bodyId === 'register-page') initRegisterPage();
    if (bodyId === 'viewer-page') initViewerPage();
});

// --- UI HELPER FUNCTIONS ---

function showMessage(elementId, text, isError = true, duration = 0) {
    const el = document.getElementById(elementId);
    if (el) {
        el.textContent = text;
        // Reset classes dulu biar bersih
        el.className = `hidden px-4 py-3 rounded-lg mb-4 text-sm text-center border`;
        
        // Add Tailwind classes
        if (isError) {
            el.classList.add('bg-red-500/10', 'border-red-500', 'text-red-400', 'block');
        } else {
            el.classList.add('bg-green-500/10', 'border-green-500', 'text-green-400', 'block');
        }
        
        // Handle duration
        if (duration > 0) {
            setTimeout(() => {
                el.classList.add('hidden');
                el.classList.remove('block');
            }, duration);
        }
    }
}

function hideMessage(elementId) {
    const el = document.getElementById(elementId);
    if (el) el.classList.add('hidden');
}

function toggleButtonLoading(button, isLoading) {
    button.disabled = isLoading;
    const text = button.querySelector('.btn-text');
    const spinner = button.querySelector('.spinner');
    
    if (isLoading) {
        if(text) text.classList.add('hidden');
        if(spinner) spinner.classList.remove('hidden');
        button.classList.add('opacity-70', 'cursor-not-allowed');
    } else {
        if(text) text.classList.remove('hidden');
        if(spinner) spinner.classList.add('hidden');
        button.classList.remove('opacity-70', 'cursor-not-allowed');
    }
}

function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}


// --- PAGE INITIALIZERS ---

function initLoginPage() {
    const loginForm = document.getElementById('login-form');
    const googleLoginBtn = document.getElementById('google-login-btn');
    const forgotPasswordLink = document.getElementById('forgot-password-link');

    if(loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const button = loginForm.querySelector('button[type="submit"]');
            
            toggleButtonLoading(button, true);
            hideMessage('error-message');

            try {
                await signInWithEmail(email, password);
                // Redirect dihandle oleh onAuthChange
            } catch (error) {
                showMessage('error-message', "Login Gagal: " + error.message);
                toggleButtonLoading(button, false);
            }
        });
    }

    if(googleLoginBtn) {
        googleLoginBtn.addEventListener('click', async () => {
            try {
                await signInWithGoogle();
            } catch (error) {
                showMessage('error-message', "Google Error: " + error.message);
            }
        });
    }

    if(forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', async (e) => {
            e.preventDefault();
            const email = prompt("Masukin email buat reset password:");
            if (email) {
                try {
                    await resetPassword(email);
                    alert("Cek email lo, link reset udah dikirim!");
                } catch (error) {
                    alert("Gagal kirim link: " + error.message);
                }
            }
        });
    }
}

function initRegisterPage() {
    const registerForm = document.getElementById('register-form');

    if(registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirm-password').value;
            const button = registerForm.querySelector('button[type="submit"]');

            if (password !== confirmPassword) {
                showMessage('error-message', "Password gak sama woy, cek lagi.");
                return;
            }

            toggleButtonLoading(button, true);
            hideMessage('error-message');
            hideMessage('success-message');

            try {
                await signUpWithEmail(email, password);
                showMessage('success-message', "Mantap! Akun jadi. Otw login...", false);
                setTimeout(() => window.location.href = 'login.html', 2000);
            } catch (error) {
                showMessage('error-message', error.message);
                toggleButtonLoading(button, false);
            }
        });
    }
}

function initDashboardPage(user, profile) {
    const navPfp = document.getElementById('nav-pfp');
    const navNickname = document.getElementById('nav-nickname');
    const logoutBtn = document.getElementById('logout-btn');
    const fileInput = document.getElementById('file-input');
    const selectFileBtn = document.getElementById('select-file-btn');
    const fileNameDisplay = document.getElementById('file-name-display');
    const uploadBtn = document.getElementById('upload-btn');
    const fileListContainer = document.getElementById('file-list-container');
    const progressContainer = document.getElementById('upload-progress-container');
    const progressBar = document.getElementById('progress-bar-inner');
    const progressPercentage = document.getElementById('upload-percentage');
    const uploadStatus = document.getElementById('upload-status');

    // Update header info
    if (navNickname) {
        navNickname.textContent = (profile && profile.nickname) ? profile.nickname : user.email.split('@')[0];
    }
    if (navPfp && profile && profile.pfp) {
        navPfp.src = profile.pfp;
    }

    if(logoutBtn) logoutBtn.addEventListener('click', signOutUser);

    if(selectFileBtn) selectFileBtn.addEventListener('click', () => fileInput.click());

    if(fileInput) {
        fileInput.addEventListener('change', () => {
            if (fileInput.files.length > 0) {
                fileNameDisplay.textContent = fileInput.files[0].name;
                fileNameDisplay.classList.add('text-primary', 'font-bold');
                uploadBtn.disabled = false;
            } else {
                fileNameDisplay.textContent = 'Tidak ada file dipilih';
                fileNameDisplay.classList.remove('text-primary', 'font-bold');
                uploadBtn.disabled = true;
            }
        });
    }

    if(uploadBtn) {
        uploadBtn.addEventListener('click', async () => {
            const file = fileInput.files[0];
            if (!file) return;

            uploadBtn.disabled = true;
            selectFileBtn.disabled = true;
            progressContainer.classList.remove('hidden');
            progressBar.style.width = '0%';
            progressPercentage.textContent = '0%';
            uploadStatus.textContent = 'Lagi siap-siap...';

            try {
                await uploadFileAsChunks(user.uid, file, (progress) => {
                    progressBar.style.width = `${progress}%`;
                    progressPercentage.textContent = `${progress}%`;
                    
                    if(progress < 30) uploadStatus.textContent = 'Membaca file...';
                    else if(progress < 80) uploadStatus.textContent = 'Mengupload chunks...';
                    else uploadStatus.textContent = 'Finishing...';
                });
                alert('Success! File lo udah di awan.');
            } catch (error) {
                console.error(error);
                alert('Yah gagal: ' + error.message);
            } finally {
                uploadBtn.disabled = false;
                selectFileBtn.disabled = false;
                fileInput.value = '';
                fileNameDisplay.textContent = 'Tidak ada file dipilih';
                fileNameDisplay.classList.remove('text-primary', 'font-bold');
                progressContainer.classList.add('hidden');
            }
        });
    }

    // Load Files
    getUserFiles(user.uid, (files) => {
        if (!fileListContainer) return;
        
        fileListContainer.innerHTML = '';
        if (Object.keys(files).length === 0) {
            fileListContainer.innerHTML = `
                <div class="col-span-full text-center py-10 bg-card rounded-2xl border border-dashed border-gray-700">
                    <i class="fas fa-ghost text-4xl text-gray-600 mb-3"></i>
                    <p class="text-gray-400">Belum ada file nih. Upload dong!</p>
                </div>
            `;
            return;
        }

        // Render Cards
        for (const fileId in files) {
            const fileData = files[fileId].metadata;
            if (!fileData) continue;
            
            const card = document.createElement('div');
            // Card Styles
            card.className = 'bg-card p-5 rounded-2xl border border-gray-700 hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-1 group';
            
            let iconClass = 'fa-file text-gray-400';
            if (fileData.type.startsWith('image/')) iconClass = 'fa-file-image text-purple-400';
            else if (fileData.type.startsWith('video/')) iconClass = 'fa-file-video text-red-400';
            else if (fileData.type.startsWith('audio/')) iconClass = 'fa-file-audio text-yellow-400';
            else if (fileData.type === 'application/pdf') iconClass = 'fa-file-pdf text-red-500';
            else if (fileData.type.includes('zip') || fileData.type.includes('rar')) iconClass = 'fa-file-archive text-yellow-600';

            card.innerHTML = `
                <div class="flex items-start justify-between mb-4">
                    <div class="bg-dark p-3 rounded-lg">
                        <i class="fas ${iconClass} text-2xl"></i>
                    </div>
                    <span class="text-xs font-mono text-gray-500 bg-gray-800 px-2 py-1 rounded">${formatBytes(fileData.size)}</span>
                </div>
                <h4 class="font-bold text-gray-200 truncate mb-1" title="${fileData.name}">${fileData.name}</h4>
                <p class="text-xs text-gray-500 mb-4">${new Date(fileData.createdAt).toLocaleDateString()}</p>
                
                <div class="grid grid-cols-3 gap-2 mt-auto">
                    <button class="btn-api bg-gray-700 hover:bg-primary text-white py-2 rounded-lg text-xs transition" data-id="${fileId}" title="API Link"><i class="fas fa-link"></i> API</button>
                    <button class="btn-share bg-gray-700 hover:bg-green-500 text-white py-2 rounded-lg text-xs transition" data-id="${fileId}" title="Share"><i class="fas fa-share-alt"></i></button>
                    <button class="btn-delete bg-gray-700 hover:bg-red-500 text-white py-2 rounded-lg text-xs transition" data-id="${fileId}" title="Delete"><i class="fas fa-trash"></i></button>
                </div>
            `;
            fileListContainer.appendChild(card);
        }
    });

    // Event Delegation for Buttons
    fileListContainer.addEventListener('click', (e) => {
        const target = e.target.closest('button');
        if (!target) return;

        const fileId = target.dataset.id;
        if (target.classList.contains('btn-share')) showShareModal(fileId, 'share');
        if (target.classList.contains('btn-api')) showShareModal(fileId, 'api');
        if (target.classList.contains('btn-delete')) {
            if (confirm('Yakin mau hapus file ini permanen?')) {
                deleteFile(user.uid, fileId)
                    .then(() => {/* Auto update via listener */})
                    .catch(err => alert('Gagal hapus: ' + err.message));
            }
        }
    });
}

function showShareModal(fileId, type) {
    const modal = document.getElementById('share-modal');
    const title = document.getElementById('modal-title');
    const description = document.getElementById('modal-description');
    const linkInput = document.getElementById('share-link-input');
    const copyBtn = document.getElementById('copy-link-btn');
    const closeBtn = modal.querySelector('.close-btn');
    const copyStatus = document.getElementById('copy-status');

    let shareLink;
    const baseUrl = window.location.origin + window.location.pathname.replace('index.html', '');
    
    if (type === 'api') {
        title.textContent = 'API Direct Link';
        description.textContent = 'Link langsung ke file mentah (raw).';
        shareLink = `${baseUrl}jir.html?id=${fileId}&raw=true`;
    } else {
        title.textContent = 'Bagikan File';
        description.textContent = 'Link buat preview file di viewer.';
        shareLink = `${baseUrl}jir.html?id=${fileId}`;
    }
    
    linkInput.value = shareLink;
    modal.classList.remove('hidden');
    modal.classList.add('flex'); // Pake flex buat centering

    copyBtn.onclick = () => {
        linkInput.select();
        document.execCommand('copy');
        copyStatus.classList.remove('hidden');
        setTimeout(() => copyStatus.classList.add('hidden'), 2000);
    };
    
    const closeModal = () => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    };

    closeBtn.onclick = closeModal;
    window.onclick = (event) => { if (event.target == modal) closeModal(); };
}

function initProfilePage(user, profile) {
    const pfpPreview = document.getElementById('pfp-preview');
    const pfpInput = document.getElementById('pfp-input');
    const nicknameInput = document.getElementById('nickname-input');
    const saveProfileBtn = document.getElementById('save-profile-btn');
    const resetBtn = document.getElementById('reset-password-btn');
    
    // Set static values
    document.getElementById('user-email-display').value = user.email;
    document.getElementById('user-id-display').value = user.uid;

    let newPfpData = null;

    // Load Data
    if (profile) {
        nicknameInput.value = profile.nickname || '';
        if (profile.pfp) pfpPreview.src = profile.pfp;
    }

    pfpInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 50 * 1024 * 1024) {
            alert('File kegedean woy! Maks 50MB.');
            return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
            pfpPreview.src = event.target.result;
            newPfpData = event.target.result;
        };
        reader.readAsDataURL(file);
    });

    saveProfileBtn.addEventListener('click', async () => {
        toggleButtonLoading(saveProfileBtn, true);
        hideMessage('profile-message');

        const dataToSave = { nickname: nicknameInput.value.trim() };
        if (newPfpData) dataToSave.pfp = newPfpData;

        try {
            await saveUserProfile(user.uid, dataToSave);
            showMessage('profile-message', 'Profil update sukses!', false, 3000);
        } catch (error) {
            showMessage('profile-message', 'Gagal update: ' + error.message, true, 3000);
        } finally {
            toggleButtonLoading(saveProfileBtn, false);
        }
    });

    resetBtn.addEventListener('click', async () => {
        resetBtn.disabled = true;
        resetBtn.innerText = 'Mengirim...';
        try {
            await resetPassword(user.email);
            showMessage('reset-message', 'Link reset terkirim ke email!', false, 3000);
        } catch (error) {
            alert("Error: " + error.message);
        } finally {
            setTimeout(() => {
                resetBtn.disabled = false;
                resetBtn.innerText = 'Kirim Link Reset Password';
            }, 3000);
        }
    });
}

async function initViewerPage() {
    const params = new URLSearchParams(window.location.search);
    const fileId = params.get('id');
    const isRaw = params.get('raw') === 'true';

    const loader = document.getElementById('loader');
    const mainContent = document.getElementById('viewer-main-content');
    const errorDisplay = document.getElementById('error-display');
    const viewerErrorMsg = document.getElementById('viewer-error-message');
    const dlProgressContainer = document.getElementById('download-progress-container');
    const dlProgressBar = document.getElementById('download-progress-bar-inner');
    const dlStatus = document.getElementById('download-status');

    if (!fileId) {
        loader.classList.add('hidden');
        errorDisplay.classList.remove('hidden');
        viewerErrorMsg.textContent = 'ID File ga ada di URL.';
        return;
    }

    try {
        if (isRaw) {
            // Raw Mode Stylings (Minimalist Black)
            document.body.innerHTML = '';
            document.body.style.background = '#000';
            document.body.style.margin = '0';
            document.body.style.display = 'flex';
            document.body.style.justifyContent = 'center';
            document.body.style.alignItems = 'center';
            document.body.style.height = '100vh';
        } else {
            dlProgressContainer.classList.remove('hidden');
        }

        const { blobUrl, metadata } = await getFileData(fileId, (progress) => {
            if (!isRaw && dlProgressBar) {
                dlProgressBar.style.width = `${progress}%`;
                dlStatus.textContent = `Downloading chunks... ${progress}%`;
            }
        });

        // Handle Raw Mode
        if (isRaw) {
            if (metadata.type.startsWith('image/')) {
                document.write(`<img src="${blobUrl}" style="max-width:100%; max-height:100vh;">`);
            } else if (metadata.type.startsWith('video/')) {
                document.write(`<video src="${blobUrl}" controls autoplay style="width:100%; height:100vh;"></video>`);
            } else if (metadata.type.startsWith('audio/')) {
                document.write(`<audio src="${blobUrl}" controls autoplay></audio>`);
            } else {
                // Auto download for others
                const a = document.createElement('a');
                a.href = blobUrl;
                a.download = metadata.name;
                document.body.appendChild(a);
                a.click();
                document.write(`<div style="color:white; font-family:sans-serif;">Downloading ${metadata.name}...</div>`);
            }
            return;
        }

        // Handle Viewer UI Mode
        loader.classList.add('hidden');
        mainContent.classList.remove('hidden');
        
        const contentPreview = document.getElementById('content-preview');
        const fileDetails = document.getElementById('file-details');
        
        // Render Preview
        let previewHtml = '';
        if (metadata.type.startsWith('image/')) {
            previewHtml = `<img src="${blobUrl}" alt="${metadata.name}" class="rounded-lg shadow-lg max-h-[60vh]">`;
        } else if (metadata.type.startsWith('video/')) {
            previewHtml = `<video src="${blobUrl}" controls class="w-full rounded-lg shadow-lg"></video>`;
        } else if (metadata.type.startsWith('audio/')) {
            previewHtml = `
                <div class="text-center w-full">
                    <i class="fas fa-music text-6xl text-primary mb-4 animate-bounce"></i>
                    <audio src="${blobUrl}" controls class="w-full"></audio>
                </div>`;
        } else {
             previewHtml = `
                <div class="text-center py-10">
                    <i class="fas fa-file-alt text-6xl text-gray-500 mb-4"></i>
                    <p class="text-gray-400">Preview ga tersedia buat tipe ini.</p>
                </div>`;
        }
        contentPreview.innerHTML = previewHtml;

        // Render Details
        fileDetails.innerHTML = `
            <h2 class="text-2xl font-bold text-white mb-2">${metadata.name}</h2>
            <div class="grid grid-cols-2 gap-4 text-sm text-gray-400 mb-6">
                <div><i class="fas fa-tag mr-2"></i> ${metadata.type}</div>
                <div><i class="fas fa-hdd mr-2"></i> ${formatBytes(metadata.size)}</div>
            </div>
            <a href="${blobUrl}" download="${metadata.name}" class="block w-full bg-primary hover:bg-indigo-600 text-center text-white font-bold py-3 rounded-xl transition shadow-lg">
                <i class="fas fa-download mr-2"></i> Download File
            </a>
        `;

    } catch (error) {
        if (!isRaw) {
            loader.classList.add('hidden');
            errorDisplay.classList.remove('hidden');
            viewerErrorMsg.textContent = error.message;
        } else {
            document.write(`Error: ${error.message}`);
        }
    }
}
