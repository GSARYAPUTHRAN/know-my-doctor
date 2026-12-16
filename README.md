# Know My Doctor

Patients scan a QR code at the clinic and see the doctor's full, checked profile: medical council
registration, degrees with college and year, specialty, experience, where they practise, fee and
languages.

## How it works

1. **Team invites a doctor.** At `/admin`, enter the doctor's name (and optionally mobile or email).
   You get a private link `/onboard/<token>` with Copy, WhatsApp and email buttons.
2. **Doctor fills the form.** Five steps: about you (photo, DOB, languages), registration (NMC or
   state council, number, year, extra state registrations), degrees (MBBS onwards, college,
   university, year), practice (hospitals, timings, fee, contact, memberships), review and
   declaration. Drafts autosave on the device. On submit they get their QR code and a printable card.
3. **Team checks the registration.** The profile shows "Verification pending" until someone checks
   the number on the [Indian Medical Register](https://www.nmc.org.in/information-desk/indian-medical-register/)
   and clicks **Mark as verified** at `/admin/doctors/<id>`. Any later edit by the doctor sends the
   profile back for checking.
4. **Patients scan.** The home page opens the camera and reads the QR (native `BarcodeDetector`
   with a `jsQR` fallback), or takes a typed six-character code or a photo of the code. Verified
   doctors are also searchable at `/find`.

| Route | Who | What |
| --- | --- | --- |
| `/` | Patients | Scanner, code entry, search |
| `/d/<CODE>` | Patients | Public profile |
| `/d/<CODE>/card` | Clinic | Printable QR card |
| `/find?q=` | Patients | Search verified doctors |
| `/onboard/<token>` | Doctor | Multi-step profile form |
| `/admin` | Team | Invite, review queue, verify or reject |

## Run it

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD and a 64-char SESSION_SECRET
npm run dev
```

Camera access needs HTTPS (or `localhost`). To test the scanner on a phone, deploy or use a tunnel.

## Deploying

The Vercel project is linked to this repo: every push to `master` deploys to production. It needs
`DATABASE_URL` (added by the Neon integration), `ADMIN_PASSWORD` and `SESSION_SECRET`.

## Before going live

- **Storage.** With `DATABASE_URL` set (Neon Postgres on Vercel) data lives in a `doctors` table,
  created automatically on first use. Without it, local development writes `data/doctors.json`.
- **Photos** are resized in the browser and stored inline; move them to object storage at scale.
- **Admin** is one shared password. Replace it with per-person accounts once more than a couple of
  people review profiles.
- Set `NEXT_PUBLIC_SITE_URL` to the public domain so QR codes never point at an internal host.

Built with Next.js 16 (App Router, Cache Components), Tailwind 4, `qrcode` and `jsqr`.
