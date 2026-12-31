const toSafeText = (value) => (typeof value === 'string' ? value.trim() : '')

export const buildCvFilename = (name) => {
  const cleaned = toSafeText(name)
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return cleaned ? `CV-${cleaned}.pdf` : 'CV-Portofolio.pdf'
}

export const formatShortLocation = (location) => {
  const raw = toSafeText(location)
  if (!raw) return ''
  return raw.replace(/,\s*Indonesia\s*$/i, '').trim()
}

export const buildCvModel = ({
  profileData = {},
  educationData = [],
  experiencesData = [],
  certificationsData = [],
  skillsData = [],
  languagesData = []
} = {}) => {
  const rawName = toSafeText(profileData.name)
  const role = Array.isArray(profileData.roles) && toSafeText(profileData.roles[0])
    ? toSafeText(profileData.roles[0])
    : toSafeText(profileData.title)

  const highlighted = Array.isArray(certificationsData)
    ? certificationsData.filter((c) => Boolean(c?.highlight))
    : []
  const selectedCerts = highlighted.length > 0
    ? highlighted
    : (Array.isArray(certificationsData) ? certificationsData.slice(0, 6) : [])

  const education = Array.isArray(educationData)
    ? educationData.map((edu) => ({
        id: edu.id,
        period: toSafeText(edu.period),
        schoolUpper: toSafeText(edu.school).toUpperCase(),
        degree: toSafeText(edu.degree),
        status: toSafeText(edu.status)
      }))
    : []

  const experiences = Array.isArray(experiencesData)
    ? experiencesData.map((exp) => ({
        id: exp.id,
        heading: `${toSafeText(exp.role)} - ${toSafeText(exp.company)} | ${toSafeText(exp.period)}`,
        bullets: Array.isArray(exp.achievements)
          ? exp.achievements.map((item) => toSafeText(item)).filter(Boolean)
          : []
      }))
    : []

  const certifications = selectedCerts.map((cert) => ({
    id: cert.id,
    text: `${toSafeText(cert.name)} - ${toSafeText(cert.issuer)}, ${toSafeText(cert.date)}`
  }))

  const skills = Array.isArray(skillsData)
    ? skillsData
        .map((cat) => {
          const names = Array.isArray(cat.items)
            ? cat.items.map((item) => toSafeText(item?.name)).filter(Boolean)
            : []
          if (!toSafeText(cat.category) || names.length === 0) return ''
          return `${toSafeText(cat.category)} : ${names.join(', ')}`
        })
        .filter(Boolean)
    : []

  if (Array.isArray(languagesData) && languagesData.length > 0) {
    const langText = languagesData
      .map((lang) => `${toSafeText(lang?.name)} (${toSafeText(lang?.level)})`)
      .filter((entry) => entry !== ' ()')
      .join(', ')
    if (langText) {
      skills.push(`Bahasa : ${langText}`)
    }
  }

  return {
    rawName,
    nameUpper: rawName.toUpperCase(),
    locationShort: formatShortLocation(profileData.location),
    role,
    avatar: toSafeText(profileData.avatar),
    phone: toSafeText(profileData.phone),
    email: toSafeText(profileData.email),
    linkedinDisplay: toSafeText(profileData.linkedinDisplay),
    linkedinUrl: toSafeText(profileData.linkedin),
    bio: toSafeText(profileData.bio),
    education,
    experiences,
    certifications,
    skills
  }
}

const loadCroppedAvatarJpeg = async (src) => {
  if (!src || typeof Image === 'undefined' || typeof document === 'undefined') return null
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = 'anonymous'
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Gagal memuat gambar profil'))
      el.src = src
    })

    const srcW = img.naturalWidth || img.width
    const srcH = img.naturalHeight || img.height
    if (!srcW || !srcH) return null

    const targetW = 300
    const targetH = 390
    const targetRatio = targetW / targetH
    const srcRatio = srcW / srcH

    let cropW = srcW
    let cropH = srcH
    let sx = 0
    let sy = 0

    if (srcRatio > targetRatio) {
      cropW = srcH * targetRatio
      sx = (srcW - cropW) / 2
    } else {
      cropH = srcW / targetRatio
      sy = Math.max(0, (srcH - cropH) * 0.15)
    }

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, targetW, targetH)
    ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, targetW, targetH)
    return canvas.toDataURL('image/jpeg', 0.92)
  } catch {
    return null
  }
}

const drawPhoneIcon = (doc, cx, cy, size = 3.2) => {
  const r = size / 2
  doc.setFillColor(26, 26, 26)
  doc.circle(cx, cy, r, 'F')
  doc.setDrawColor(255, 255, 255)
  doc.setLineWidth(0.32)
  doc.line(cx - r * 0.36, cy - r * 0.32, cx - r * 0.14, cy - r * 0.1)
  doc.line(cx - r * 0.14, cy - r * 0.1, cx + r * 0.12, cy + r * 0.16)
  doc.line(cx + r * 0.12, cy + r * 0.16, cx + r * 0.36, cy + r * 0.3)
  doc.setFillColor(255, 255, 255)
  doc.circle(cx - r * 0.32, cy - r * 0.28, 0.26, 'F')
  doc.circle(cx + r * 0.32, cy + r * 0.26, 0.26, 'F')
}

const drawMailIcon = (doc, cx, cy, size = 3.2) => {
  const w = size
  const h = size * 0.72
  const x = cx - w / 2
  const y = cy - h / 2
  doc.setFillColor(26, 26, 26)
  doc.roundedRect(x, y, w, h, 0.35, 0.35, 'F')
  doc.setDrawColor(255, 255, 255)
  doc.setLineWidth(0.28)
  doc.line(x + 0.3, y + 0.35, cx, cy + 0.15)
  doc.line(cx, cy + 0.15, x + w - 0.3, y + 0.35)
}

const drawGlobeIcon = (doc, cx, cy, size = 3.2) => {
  const r = size / 2
  doc.setDrawColor(26, 26, 26)
  doc.setLineWidth(0.28)
  doc.circle(cx, cy, r, 'S')
  doc.ellipse(cx, cy, r * 0.48, r, 'S')
  doc.line(cx - r, cy, cx + r, cy)
}

export const downloadCvPdf = async (data) => {
  const { jsPDF } = await import('jspdf')
  const model = buildCvModel(data)
  const avatarDataUrl = await loadCroppedAvatarJpeg(model.avatar)

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  doc.setProperties({
    title: `CV - ${model.rawName || 'Portofolio'}`,
    subject: 'Curriculum Vitae',
    author: model.rawName || ''
  })

  const marginX = 14
  const marginTop = 12
  const marginBottom = 12
  const pageWidth = 210
  const pageHeight = 297
  const contentW = pageWidth - marginX * 2
  const pageBottom = pageHeight - marginBottom

  let y = marginTop

  const ensureSpace = (heightMm) => {
    if (y + heightMm > pageBottom) {
      doc.addPage()
      y = marginTop
    }
  }

  const drawSectionTitle = (title) => {
    ensureSpace(12)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10.8)
    doc.setTextColor(17, 17, 17)
    doc.text(title, marginX, y + 3.8)
    y += 5.4
    doc.setDrawColor(34, 34, 34)
    doc.setLineWidth(0.45)
    doc.line(marginX, y, marginX + contentW, y)
    y += 3.6
  }

  // Header
  const photoW = 25
  const photoH = 32.5
  if (avatarDataUrl) {
    doc.addImage(avatarDataUrl, 'JPEG', marginX, marginTop, photoW, photoH)
  }

  const hx = avatarDataUrl ? marginX + photoW + 5 : marginX
  const hw = contentW - (hx - marginX)
  let hy = marginTop + 5.8

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16.5)
  doc.setTextColor(17, 17, 17)
  doc.text(model.nameUpper, hx, hy)
  hy += 5.6

  if (model.locationShort) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10.2)
    doc.setTextColor(34, 34, 34)
    doc.text(model.locationShort, hx, hy)
    hy += 6.2
  }

  if (model.role) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11.4)
    doc.setTextColor(34, 34, 34)
    doc.text(model.role, hx, hy)
    hy += 4.2
  }

  doc.setDrawColor(60, 60, 60)
  doc.setLineWidth(0.35)
  doc.line(hx, hy, marginX + contentW, hy)
  hy += 4.2

  const contactItems = []
  if (model.phone) {
    contactItems.push({ kind: 'phone', text: model.phone, url: `tel:${model.phone.replace(/\s+/g, '')}` })
  }
  if (model.email) {
    contactItems.push({ kind: 'mail', text: model.email, url: `mailto:${model.email}` })
  }
  if (model.linkedinDisplay) {
    contactItems.push({
      kind: 'globe',
      text: model.linkedinDisplay,
      url: model.linkedinUrl || `https://${model.linkedinDisplay.replace(/^https?:\/\//i, '')}`
    })
  }

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.8)
  doc.setTextColor(34, 34, 34)

  const iconSize = 3.2
  const iconGap = 1.6
  const itemGap = 5.2
  let cx = hx
  let cy = hy + 1.5
  const lineH = 4.6

  for (const item of contactItems) {
    const textW = doc.getTextWidth(item.text)
    const itemW = iconSize + iconGap + textW
    if (cx > hx && cx + itemW > marginX + contentW) {
      cx = hx
      cy += lineH
    }

    const centerIconY = cy - 1.0
    if (item.kind === 'phone') drawPhoneIcon(doc, cx + iconSize / 2, centerIconY, iconSize)
    else if (item.kind === 'mail') drawMailIcon(doc, cx + iconSize / 2, centerIconY, iconSize)
    else drawGlobeIcon(doc, cx + iconSize / 2, centerIconY, iconSize)

    const textX = cx + iconSize + iconGap
    doc.text(item.text, textX, cy)
    if (item.url) {
      doc.link(textX, cy - 2.6, Math.min(textW, hw), 3.4, { url: item.url })
    }
    cx += itemW + itemGap
  }

  const headerBottom = Math.max(avatarDataUrl ? marginTop + photoH : marginTop, cy + 2.5)
  y = headerBottom + 5.5

  // 1. TENTANG SAYA
  drawSectionTitle('TENTANG SAYA')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(34, 34, 34)
  const bioLines = doc.splitTextToSize(model.bio, contentW)
  ensureSpace(bioLines.length * 3.7 + 3)
  doc.text(bioLines, marginX, y)
  y += bioLines.length * 3.7 + 3.2

  // 2. PENDIDIKAN
  drawSectionTitle('PENDIDIKAN')
  const colLeftW = 58
  const colRightX = marginX + 62
  const colRightW = contentW - 62

  for (const edu of model.education) {
    const periodLines = doc.splitTextToSize(edu.period, colLeftW)
    const schoolLines = doc.splitTextToSize(edu.schoolUpper, colLeftW)
    const degreeLines = doc.splitTextToSize(edu.degree, colRightW)
    const statusLines = edu.status ? doc.splitTextToSize(edu.status, colRightW) : []
    const rowLines = Math.max(
      periodLines.length + schoolLines.length,
      degreeLines.length + statusLines.length
    )
    ensureSpace(rowLines * 3.8 + 2.6)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(34, 34, 34)
    doc.text(periodLines, marginX, y)
    doc.text(schoolLines, marginX, y + periodLines.length * 3.8)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.7)
    doc.setTextColor(17, 17, 17)
    doc.text(degreeLines, colRightX, y)

    if (statusLines.length > 0) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.4)
      doc.setTextColor(34, 34, 34)
      doc.text(statusLines, colRightX, y + degreeLines.length * 3.8)
    }

    y += rowLines * 3.8 + 2.6
  }
  y += 1.4

  // 3. PENGALAMAN
  drawSectionTitle('PENGALAMAN')
  for (const exp of model.experiences) {
    const headingLines = doc.splitTextToSize(exp.heading, contentW)
    ensureSpace(headingLines.length * 3.7 + 4)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.6)
    doc.setTextColor(17, 17, 17)
    doc.text(headingLines, marginX, y)
    y += headingLines.length * 3.7 + 0.6

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.15)
    doc.setTextColor(34, 34, 34)
    for (const bullet of exp.bullets) {
      const lines = doc.splitTextToSize(bullet, contentW - 4.5)
      ensureSpace(lines.length * 3.45 + 0.8)
      doc.text('\u2022', marginX + 1.2, y)
      doc.text(lines, marginX + 4.5, y)
      y += lines.length * 3.45 + 0.7
    }
    y += 1.6
  }

  // 4. SERTIFIKAT DAN PELATIHAN
  drawSectionTitle('SERTIFIKAT DAN PELATIHAN')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.2)
  doc.setTextColor(26, 26, 26)
  for (const cert of model.certifications) {
    const lines = doc.splitTextToSize(cert.text, contentW - 4.5)
    ensureSpace(lines.length * 3.55 + 0.6)
    doc.text('\u2022', marginX + 1.2, y)
    doc.text(lines, marginX + 4.5, y)
    y += lines.length * 3.55 + 0.5
  }
  y += 2.2

  // 5. KETERAMPILAN
  drawSectionTitle('KETERAMPILAN')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.2)
  doc.setTextColor(26, 26, 26)
  for (const skill of model.skills) {
    const lines = doc.splitTextToSize(skill, contentW - 4.5)
    ensureSpace(lines.length * 3.55 + 0.6)
    doc.text('\u2022', marginX + 1.2, y)
    doc.text(lines, marginX + 4.5, y)
    y += lines.length * 3.55 + 0.5
  }

  doc.save(buildCvFilename(model.rawName))
}
