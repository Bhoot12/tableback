# TableBack Design System — Warm Tactile Cafe Editorial

Unified across Landing (`/`), Guest Pass (`/q/:slug`), Owner Dashboard (`/dashboard`), Staff Counter Mode (`/c/:slug/cashier`), and Founder Admin (`/admin`).

## Palette
- **Canvas:** `#FAF7F2` (warm cream paper)
- **Surface:** `#FFFFFF` (hairline bordered cards, `1px solid #E6DFD3`)
- **Inset / Linen:** `#F3EEE5`
- **Primary Ink:** `#1F1A17` (deep espresso)
- **Muted Ink:** `#6B6056` (warm slate, ≥5.5:1 contrast)
- **Primary Accent:** `#B58A42` (brushed brass/gold; hover `#966F2F`, soft `#F7F1E3`)
- **Success / Live:** `#2D6A4F` (botanical sage; soft `#EAF3EE`)
- **Warning:** `#B26A27` (warm ochre; soft `#FBF2E6`)
- **Error:** `#B24334` (terracotta; soft `#FAECEA`)

## Typography
- **Display Serif:** `Fraunces` (`letter-spacing: -0.02em`)
- **Body / UI Sans:** `Plus Jakarta Sans` with `tabular-nums` for figures, codes, and INR amounts

## Craft Principles
- Subtle 2.8% warm paper grain overlay (`paper-grain`)
- Perforated ticket styling (`ticket-pass` / `ticket-perforation`) for customer reward passes
- Real cafe photography + owner-uploaded logos & cover photos
- Tactile plush/felt Three.js 3D figurines with coordinated physics & `prefers-reduced-motion` support
- Isolated `@media print` rules for clean A5 Counter QR Standee printing
