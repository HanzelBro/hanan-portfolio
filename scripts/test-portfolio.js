import assert from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import {
  profileData,
  experiencesData,
  projectsData,
  skillsData,
  projectCategories,
  educationData,
  certificationCategories,
  certificationsData,
  testScoresData,
  languagesData,
  marqueeStack
} from '../src/data/portfolioData.js'
import { parseSpotifyUrl } from '../src/utils/spotify.js'
import { LOFI_TRACKS } from '../src/composables/useAmbientAudio.js'
import { buildCvModel, buildCvFilename } from '../src/utils/cvPdfGenerator.js'

console.log('=== Running Portfolio Self-Checks ===')

// 1. Data Structure Assertions
assert.strictEqual(profileData.name, 'Hanan Alghazali', 'Nama profil harus Hanan Alghazali')
assert.ok(profileData.linkedin.includes('hanan-alghazali-larp'), 'Tautan LinkedIn harus sesuai')
assert.strictEqual(profileData.email, 'hanan.alghazali.id@gmail.com', 'Email profil harus sesuai LinkedIn')
assert.strictEqual(profileData.github, 'https://github.com/HanzelBro', 'Tautan GitHub harus sesuai')
assert.ok(profileData.credly.includes('hanan-alghazali-larp'), 'Tautan Credly harus sesuai')
assert.ok(experiencesData.length >= 4, 'Harus ada minimal 4 data pengalaman/organisasi/prestasi')
assert.ok(projectsData.length >= 6, 'Harus ada minimal 6 data proyek')
assert.ok(educationData.length >= 2, 'Harus ada minimal 2 data pendidikan')
assert.strictEqual(certificationCategories.length, 4, 'Harus ada 4 kategori sertifikasi')
assert.ok(certificationsData.length >= 23, 'Harus ada minimal 23 data sertifikasi dan badge')
const validCertCategories = new Set(['cloud-ai', 'competition', 'other'])
assert.ok(certificationsData.filter(c => c.highlight).length >= 6, 'Tab Unggulan harus memiliki minimal 6 sertifikat')
for (const catId of validCertCategories) {
  assert.ok(certificationsData.some(c => c.category === catId), `Kategori sertifikasi ${catId} harus memiliki data`)
}
for (const cert of certificationsData) {
  assert.ok(validCertCategories.has(cert.category), `Kategori sertifikasi tidak valid pada: ${cert.name}`)
  assert.ok(typeof cert.url === 'string' && cert.url.startsWith('https://'), `URL sertifikasi tidak valid pada: ${cert.name}`)
}
const poetTest = testScoresData.find(t => t.name.includes('Poltesa English Online Test'))
assert.ok(poetTest && poetTest.date === 'Okt 2025', 'Tanggal POET harus Okt 2025')
assert.ok(testScoresData.length >= 2, 'Harus ada minimal 2 skor tes')
assert.ok(languagesData.length >= 2, 'Harus ada minimal 2 data bahasa')
assert.ok(skillsData.length >= 3, 'Harus ada minimal 3 kategori keahlian')
assert.ok(projectCategories.length >= 4, 'Harus ada kategori proyek')
assert.ok(typeof profileData.avatar === 'string' && profileData.avatar.startsWith('/images/'), 'Foto profil lokal harus tersedia')
assert.ok(Array.isArray(profileData.roles) && profileData.roles.length >= 3, 'Minimal 3 rotating roles harus tersedia')
assert.ok(Array.isArray(marqueeStack) && marqueeStack.length >= 8, 'Marquee stack harus memiliki minimal 8 item')
const publicDir = path.resolve('public')
const avatarDiskPath = path.join(publicDir, profileData.avatar.replace(/^\//, ''))
assert.ok(fs.existsSync(avatarDiskPath) && fs.statSync(avatarDiskPath).size > 4096, 'File avatar lokal harus ada dan > 4 KB')
for (const proj of projectsData) {
  assert.ok(typeof proj.image === 'string' && proj.image.startsWith('/images/'), `Preview gambar harus diset pada proyek: ${proj.title}`)
  const imgDiskPath = path.join(publicDir, proj.image.replace(/^\//, ''))
  assert.ok(fs.existsSync(imgDiskPath) && fs.statSync(imgDiskPath).size > 4096, `File gambar proyek tidak valid pada: ${proj.title}`)
}

// 2. Project Filter Logic Test
const filterByCategory = (cat) => projectsData.filter(p => cat === 'all' || p.category === cat)
assert.strictEqual(filterByCategory('all').length, projectsData.length, 'Kategori all harus memuat semua proyek')
assert.ok(filterByCategory('opensource').length > 0, 'Kategori opensource harus memiliki data')
assert.ok(filterByCategory('competition').length > 0, 'Kategori competition harus memiliki data')

// 3. Search Filter Logic Test
const filterBySearch = (query) => {
  const q = query.toLowerCase().trim()
  return projectsData.filter(p => 
    p.title.toLowerCase().includes(q) ||
    p.summary.toLowerCase().includes(q) ||
    p.techStack.some(t => t.toLowerCase().includes(q))
  )
}
assert.ok(filterBySearch('Antigravity').length > 0, 'Pencarian Antigravity harus menemukan hasil')
assert.ok(filterBySearch('KMIPN').length > 0, 'Pencarian KMIPN harus menemukan hasil')
assert.ok(filterBySearch('SpiruTwin').length > 0, 'Pencarian SpiruTwin harus menemukan hasil')
assert.ok(filterBySearch('SocratesRead').length > 0, 'Pencarian SocratesRead harus menemukan hasil')
assert.ok(filterBySearch('JageSambas').length > 0, 'Pencarian JageSambas harus menemukan hasil')
assert.strictEqual(filterBySearch('nonexistentquery12345').length, 0, 'Query acak harus menghasilkan 0 (memicu empty state)')

// 4. Form Validation Logic Test
const validate = (form) => {
  if (!form.name || form.name.trim().length < 2) return false
  if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return false
  if (!form.subject || !form.subject.trim()) return false
  if (!form.message || form.message.trim().length < 10) return false
  return true
}

assert.strictEqual(validate({ name: '', email: '', subject: '', message: '' }), false, 'Form kosong harus gagal')
assert.strictEqual(validate({ name: 'H', email: 'test@example.com', subject: 'proyek', message: '1234567890' }), false, 'Nama < 2 char harus gagal')
assert.strictEqual(validate({ name: 'Hanan', email: 'invalid-email', subject: 'proyek', message: '1234567890' }), false, 'Email tidak valid harus gagal')
assert.strictEqual(validate({ name: 'Hanan', email: 'hanan@example.com', subject: 'proyek', message: 'Singkat' }), false, 'Pesan < 10 char harus gagal')
assert.strictEqual(validate({ name: 'Hanan', email: 'hanan@example.com', subject: 'proyek', message: 'Halo, ini pesan pengujian validasi kontak yang valid.' }), true, 'Form valid harus lolos')

// 5. 3-Page Router, Sub-Tabs, Mobile Bottom Dock & Mobile-Native Meta Assertions
const routerPath = path.resolve('src/composables/useRouter.js')
const certsSectionPath = path.resolve('src/components/CertificationsSection.vue')
const mobileNavPath = path.resolve('src/components/MobileBottomNav.vue')
const featuredPath = path.resolve('src/components/FeaturedProjects.vue')
const trackRecordPath = path.resolve('src/components/TrackRecordPage.vue')
const petComposablePath = path.resolve('src/composables/usePet.js')
const vtComposablePath = path.resolve('src/composables/useViewTransition.js')
const petCanvasPath = path.resolve('src/components/AntigravityPetCanvas.vue')
const petDockPath = path.resolve('src/components/AntigravityPetDock.vue')
const soundComposablePath = path.resolve('src/composables/useSound.js')
const ambientComposablePath = path.resolve('src/composables/useAmbientAudio.js')
const spotifyUtilPath = path.resolve('src/utils/spotify.js')
const audioControlMenuPath = path.resolve('src/components/AudioControlMenu.vue')
const footerSectionPath = path.resolve('src/components/FooterSection.vue')
const safeRailLabPath = path.resolve('src/components/SafeRailLab.vue')
const spiruTwinLabPath = path.resolve('src/components/SpiruTwinLab.vue')
const featuredCertsPath = path.resolve('src/components/FeaturedCertifications.vue')
const labModalPath = path.resolve('src/components/LabModal.vue')
const printableCvPath = path.resolve('src/components/PrintableCV.vue')
const cvSheetPath = path.resolve('src/components/CvSheet.vue')
const cvModalPath = path.resolve('src/components/CvModal.vue')
const cvPdfUtilPath = path.resolve('src/utils/cvPdfGenerator.js')
const mainCssPath = path.resolve('src/assets/main.css')
const indexHtmlPath = path.resolve('index.html')
assert.ok(fs.existsSync(routerPath), 'src/composables/useRouter.js harus tersedia')
assert.ok(fs.existsSync(certsSectionPath), 'src/components/CertificationsSection.vue harus tersedia')
assert.ok(fs.existsSync(mobileNavPath), 'src/components/MobileBottomNav.vue harus tersedia')
assert.ok(fs.existsSync(featuredPath), 'src/components/FeaturedProjects.vue harus tersedia')
assert.ok(fs.existsSync(trackRecordPath), 'src/components/TrackRecordPage.vue harus tersedia')
assert.ok(fs.existsSync(petComposablePath), 'src/composables/usePet.js harus tersedia')
assert.ok(fs.existsSync(vtComposablePath), 'src/composables/useViewTransition.js harus tersedia')
assert.ok(fs.existsSync(petCanvasPath), 'src/components/AntigravityPetCanvas.vue harus tersedia')
assert.ok(fs.existsSync(petDockPath), 'src/components/AntigravityPetDock.vue harus tersedia')
assert.ok(fs.existsSync(soundComposablePath), 'src/composables/useSound.js harus tersedia')
assert.ok(fs.existsSync(ambientComposablePath), 'src/composables/useAmbientAudio.js harus tersedia')
assert.ok(fs.existsSync(spotifyUtilPath), 'src/utils/spotify.js harus tersedia')
assert.ok(fs.existsSync(audioControlMenuPath), 'src/components/AudioControlMenu.vue harus tersedia')
const footerContent = fs.readFileSync(footerSectionPath, 'utf-8')
assert.ok(!footerContent.includes('SoundtrackBar'), 'FooterSection.vue tidak boleh lagi memuat SoundtrackBar')
const audioMenuContent = fs.readFileSync(audioControlMenuPath, 'utf-8')
assert.ok(
  !audioMenuContent.includes('coding-playlist') && !audioMenuContent.includes('scrollToSpotify'),
  'AudioControlMenu.vue tidak boleh lagi merujuk player Spotify footer'
)
assert.ok(LOFI_TRACKS.length >= 4, 'Harus ada minimal 4 track Lo-Fi bawaan')
assert.ok(parseSpotifyUrl(profileData.spotifyUrl).valid, 'profileData.spotifyUrl harus merupakan URL Spotify yang valid')
assert.ok(fs.existsSync(safeRailLabPath), 'src/components/SafeRailLab.vue harus tersedia')
assert.ok(fs.existsSync(spiruTwinLabPath), 'src/components/SpiruTwinLab.vue harus tersedia')
assert.ok(fs.existsSync(featuredCertsPath), 'src/components/FeaturedCertifications.vue harus tersedia')
assert.ok(fs.existsSync(labModalPath), 'src/components/LabModal.vue harus tersedia')
assert.ok(fs.existsSync(printableCvPath), 'src/components/PrintableCV.vue harus tersedia')
assert.ok(fs.existsSync(cvSheetPath), 'src/components/CvSheet.vue harus tersedia')
assert.ok(fs.existsSync(cvModalPath), 'src/components/CvModal.vue harus tersedia')
assert.ok(fs.existsSync(cvPdfUtilPath), 'src/utils/cvPdfGenerator.js harus tersedia')
const cvModalContent = fs.readFileSync(cvModalPath, 'utf-8')
assert.ok(
  !cvModalContent.includes('Printer') && !cvModalContent.includes('handlePrint'),
  'CvModal.vue hanya boleh menyediakan tombol Unduh PDF tanpa tombol Cetak'
)
assert.ok(
  cvModalContent.includes('overflow-y: auto') && cvModalContent.includes('min-height: 0'),
  'CvModal.vue harus menjaga area body tetap scrollable'
)
const heroContent = fs.readFileSync(path.resolve('src/components/HeroSection.vue'), 'utf-8')
assert.ok(
  !heroContent.includes('Salin email') && !heroContent.includes('open-palette'),
  'HeroSection.vue tidak boleh lagi memuat Salin email atau pencarian Ctrl K'
)
assert.ok(heroContent.includes('profile-chip'), 'HeroSection.vue harus menyoroti tautan profil dengan profile-chip')
const projectsSectionContent = fs.readFileSync(path.resolve('src/components/ProjectsSection.vue'), 'utf-8')
assert.ok(
  !projectsSectionContent.includes('project-search-input'),
  'ProjectsSection.vue tidak boleh lagi memuat input pencarian inline'
)
assert.ok(!footerContent.includes('Salin Email'), 'FooterSection.vue tidak boleh lagi memuat tombol Salin Email')
assert.strictEqual(buildCvFilename(profileData.name), 'CV-Hanan-Alghazali.pdf', 'Nama file PDF CV harus sesuai')
const cvModel = buildCvModel({
  profileData,
  educationData,
  experiencesData,
  certificationsData,
  skillsData,
  languagesData
})
assert.strictEqual(cvModel.nameUpper, 'HANAN ALGHAZALI', 'Nama header CV harus huruf kapital')
assert.strictEqual(cvModel.phone, profileData.phone, 'Nomor telepon CV harus sesuai profileData.phone')
assert.ok(cvModel.education.length >= 2, 'CV harus memuat minimal 2 riwayat pendidikan')
assert.ok(cvModel.experiences.length >= 4, 'CV harus memuat minimal 4 pengalaman')
assert.ok(cvModel.certifications.length >= 6, 'CV harus memuat minimal 6 sertifikat unggulan')
assert.ok(cvModel.skills.length >= 3, 'CV harus memuat minimal 3 baris keterampilan')
const soundContent = fs.readFileSync(soundComposablePath, 'utf-8')
assert.ok(soundContent.includes('playAlert') && soundContent.includes('alertSoundEnabled'), 'useSound.js harus mengekspor playAlert dan alertSoundEnabled')
assert.ok(soundContent.includes('onAlertTrigger'), 'useSound.js harus mengekspor onAlertTrigger')
const spPlaylistDark = parseSpotifyUrl('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc', { theme: 'dark' })
assert.strictEqual(spPlaylistDark.valid, true, 'URL playlist Spotify valid harus lolos')
assert.strictEqual(spPlaylistDark.type, 'playlist')
assert.ok(spPlaylistDark.embedUrl.includes('/embed/playlist/37i9dQZF1DXcBWIGoYBM5M') && spPlaylistDark.embedUrl.includes('theme=0'))
const spPlaylistLight = parseSpotifyUrl('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc', { theme: 'light' })
assert.ok(spPlaylistLight.embedUrl.includes('theme=1'), 'Theme light Spotify harus memakai theme=1')
const spTrackIntl = parseSpotifyUrl('https://open.spotify.com/intl-id/track/4cOdK2wGLETKBW3PvgPWqT')
assert.strictEqual(spTrackIntl.valid, true)
assert.strictEqual(spTrackIntl.type, 'track')
assert.strictEqual(parseSpotifyUrl('').valid, false)
assert.strictEqual(parseSpotifyUrl('https://spotify-fake.test/playlist/37i9dQZF1DXcBWIGoYBM5M').valid, false)
assert.strictEqual(parseSpotifyUrl('javascript:alert(1)').valid, false)
const petContent = fs.readFileSync(petComposablePath, 'utf-8')
assert.ok(petContent.includes('PET_ACCESSORIES'), 'usePet.js harus mendefinisikan PET_ACCESSORIES')
const mainCssContent = fs.readFileSync(mainCssPath, 'utf-8')
assert.ok(mainCssContent.includes('@media print'), 'main.css harus menyertakan stylesheet @media print')
const routerContent = fs.readFileSync(routerPath, 'utf-8')
assert.ok(routerContent.includes("'spirutwin'") && routerContent.includes("'saferail'"), "Router harus menyertakan lab 'spirutwin' dan 'saferail'")
assert.ok(!/PROJECT_LABS\s*=\s*\[[^\]]*'pet'/.test(routerContent), "PROJECT_LABS tidak boleh lagi menyertakan 'pet'")
for (const pageId of ['beranda', 'proyek', 'rekam-jejak']) {
  assert.ok(routerContent.includes(`id: '${pageId}'`), `Router harus mendefinisikan laman: ${pageId}`)
}
for (const tabId of ['pengalaman', 'sertifikasi', 'keahlian']) {
  assert.ok(routerContent.includes(`id: '${tabId}'`), `Router harus mendefinisikan tab Rekam Jejak: ${tabId}`)
}
const indexHtmlContent = fs.readFileSync(indexHtmlPath, 'utf-8')
assert.ok(indexHtmlContent.includes('viewport-fit=cover'), 'index.html harus menyertakan viewport-fit=cover untuk safe-area')
assert.ok(indexHtmlContent.includes('name="theme-color"'), 'index.html harus menyertakan meta theme-color')

// 6. Antislop Em Dash, Placeholder, Privacy & Removed-Slop Scan
const srcDir = path.resolve('src')
const forbiddenPatterns = [
  { pattern: '—', message: 'Pelanggaran R-02 (em dash terdeteksi)' },
  { pattern: 'placeholder-hanan', message: 'Sisa placeholder GitHub terdeteksi' },
  { pattern: '[Placeholder', message: 'Label [Placeholder terdeteksi' },
  { pattern: 'Data Dummy', message: 'Teks Data Dummy terdeteksi' },
  { pattern: 'example.com', message: 'URL example.com terdeteksi' },
  { pattern: /(?:\+62|62|0)8\d{8,12}\b/, message: 'Nomor HP pribadi tidak boleh ditampilkan' },
  { pattern: /\bNIM\s*[:#-]?\s*\d{6,}\b/i, message: 'NIM tidak boleh ditampilkan di src/' },
  { pattern: 'drive.google.com/drive/folders/', message: 'Folder Google Drive tidak boleh ditautkan di src/' },
  { pattern: 'ShinyText', message: 'Komponen slop ShinyText masih direferensikan' },
  { pattern: 'InteractiveBackground', message: 'Komponen slop InteractiveBackground masih direferensikan' },
  { pattern: 'DecryptedText', message: 'Komponen slop DecryptedText masih direferensikan' },
  { pattern: 'TiltCard', message: 'Komponen slop TiltCard masih direferensikan' },
  { pattern: 'SpotlightCard', message: 'Komponen slop SpotlightCard masih direferensikan' },
  { pattern: 'transition: all', message: 'Gunakan transition properti spesifik, bukan transition: all' },
  { pattern: 'aurora-orb', message: 'Slop aurora-orb tidak boleh muncul lagi' },
  { pattern: 'portrait-ring', message: 'Slop portrait-ring halo tidak boleh muncul lagi' },
  { pattern: 'floating-badge', message: 'Slop floating-badge tidak boleh muncul lagi' },
  { pattern: 'background-clip: text', message: 'Gradient text slop tidak boleh digunakan' },
  { pattern: 'Sparkles', message: 'Ikon dekoratif Sparkles tidak boleh digunakan' }
]
const checkSrcIntegrity = (dir) => {
  const files = fs.readdirSync(dir)
  for (const file of files) {
    const fullPath = path.join(dir, file)
    if (fs.statSync(fullPath).isDirectory()) {
      checkSrcIntegrity(fullPath)
    } else if (file.endsWith('.vue') || file.endsWith('.js') || file.endsWith('.css')) {
      const content = fs.readFileSync(fullPath, 'utf-8')
      for (const rule of forbiddenPatterns) {
        const found = rule.pattern instanceof RegExp ? rule.pattern.test(content) : content.includes(rule.pattern)
        assert.ok(!found, `${rule.message} pada: ${fullPath}`)
      }
    }
  }
}
checkSrcIntegrity(srcDir)

console.log('✓ Semua 6 pengujian self-check berhasil!')
