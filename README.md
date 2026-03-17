# WebCloud - Cloud Storage & URL Shortener

<p align="center">
  <img src="public/og-image.png" alt="WebCloud" width="600">
</p>

<p align="center">
  <strong>Upload, simpan, dan bagikan file dengan mudah. Buat link pendek dengan statistik lengkap.</strong>
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#demo">Demo</a> •
  <a href="#deployment">Deployment</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#license">License</a>
</p>

---

## Features

### 📁 Cloud Storage
- Upload file dengan drag & drop
- Preview file (gambar, video, audio, PDF, dll)
- Share file dengan link pendek
- Batas upload 200MB per file

### 🔗 URL Shortener
- Buat link pendek dari URL panjang
- Custom short code
- **Statistik lengkap:**
  - IP Address (real public IP)
  - ISP/Provider Internet
  - Lokasi (GPS + Reverse Geocoding)
  - Browser & OS
  - Device type
  - Screen resolution
  - Timezone
  - Dan masih banyak lagi!

### 🎨 Modern UI
- Dark/Light mode
- Responsive design
- Glassmorphism effects
- Smooth animations

---

## Demo

Buka aplikasi dan lihat preview panel di sebelah kanan.

---

## Deployment

### Prerequisites

1. **Firebase Project** - Buat project di [Firebase Console](https://console.firebase.google.com/)
2. **Enable Services:**
   - Authentication (Email/Password & Google)
   - Realtime Database

### Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

1. Fork/Clone repository ini
2. Hubungkan ke Vercel
3. Set environment variables (lihat `.env.example`)
4. Deploy!

### Deploy to Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

1. Fork/Clone repository ini
2. Hubungkan ke Netlify
3. Set environment variables (lihat `.env.example`)
4. Deploy!

### Manual Deployment

```bash
# Clone repository
git clone <your-repo-url>
cd webcloud

# Install dependencies
bun install

# Set environment variables
cp .env.example .env.local
# Edit .env.local dengan Firebase credentials Anda

# Build for production
bun run build

# Start production server
bun run start
```

---

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS 4 + shadcn/ui
- **Database:** Firebase Realtime Database
- **Auth:** Firebase Authentication
- **File Storage:** Catbox.moe API
- **Icons:** Lucide Icons
- **Animations:** Framer Motion + Lottie

---

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase API Key | ✅ |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth Domain | ✅ |
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | Firebase Database URL | ✅ |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase Project ID | ✅ |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase Storage Bucket | ✅ |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase Sender ID | ✅ |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase App ID | ✅ |
| `NEXT_PUBLIC_SITE_URL` | Your site URL | ⬜ |

---

## License

MIT License - feel free to use for personal or commercial projects.

---

<p align="center">
  Made with ❤️ by WebCloud Team
</p>
# mycloud
