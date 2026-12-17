## Author & Copyright

**Monir Hasan** — Sales Manager & Affiliate Specialist at **iMonetizeit**

Copyright © 2026 Monir Hasan. All rights reserved.

- [![Live PDF417 Generator](https://img.shields.io/badge/Live%20Tool-PDF417%20Generator-00C853?style=for-- the-badge)](https://pdf.monirhasan.online/)
- [![Portfolio](https://img.shields.io/badge/Portfolio-monirimonetizeit.com-0A66C2?style=for-the-badge)](https://monirimonetizeit.com/)
- [![LinkedIn](https://img.shields.io/badge/LinkedIn-imonetizeitbd-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/imonetizeitbd)
- [![GitHub](https://img.shields.io/badge/GitHub-imonetizeitbd-181717?style=for-the-badge&logo=github)](https://github.com/imonetizeitbd)
- [![Gravatar](https://img.shields.io/badge/Gravatar-Profile-1E8CBE?style=for-the-badge&logo=gravatar)](https://gravatar.com/imonetizeitbd)
- [![Crunchbase](https://img.shields.io/badge/Crunchbase-Profile-0288D1?style=for-the-badge&logo=crunchbase)](https://www.crunchbase.com/person/monir-hasan-d607)
- [![Google Knowledge Panel](https://img.shields.io/badge/Google-Knowledge%20Panel-4285F4?style=for-the-badge&logo=google)](https://www.google.com/search?kgmid=/g/11nr27v1wt)
---

## Getting Started

The application will be available at `http://localhost:3000`.

### Build for Production

```bash
npm run build
npm start
```

## Usage

### 1. Select State

Choose a state/jurisdiction from the dropdown. Each state profile includes:
- AAMVA IIN (Issuer Identification Number)
- Version information
- Date format
- DL/ICN/DD length rules

### 2. Enter Driver Information

Fill in the required fields:
- **Name**: First, Middle (optional), Last, Suffix
- **Dates**: DOB (MMDDYYYY format), Issue Date, Expiry Date
- **Address**: Street, City, State, ZIP Code
- **Physical Attributes**: Sex, Eye Color, Hair Color, Height, Weight

### 3. Auto-Fill Identifiers

Click **Generate Identifiers** or **Auto-Fill All** to automatically populate:
- **DL Number**: State-formatted driver license number
- **ICN (Inventory Control Number)**: Unique identifier
- **DD (Document Discriminator)**: Document tracking number

### 4. OCR Ingestion

Paste OCR-extracted text from PDF417 scans or images and click **Parse OCR Text** to map fields to the form.

### 5. View PDF417 Barcode

The live PDF417 barcode preview shows:
- AAMVA-compliant payload structure
- Error correction level (M by default)
- Scalable rendering (1x - 3x)

Export as PNG or SVG for printing or testing.

### 6. Validation

Run validation to check:
- Field length compliance
- Date chronology (DOB < Issue < Expiry)
- State-specific rules

## AAMVA Data Elements (Standard Mapping)

```
@<LF><RS><CR>ANSI <IIN><Version><Jurisdiction Version><Entries>
DL<Offset><Length>
DAQ<Customer / DL ID Number>
DCS<Customer (Last Family Name Name)>
DAC<Customer First Name>
DAD<Customer Middle Name>
DBB<Date Birth of>
DBA<Document Date Expiration>
DBD<Document Date Issue>
...
```

## State Profiles

| State | IIN | Version | Date Format | DL Length |
|-------|-----|---------|-------------|-----------|
| Kentucky (KY) | 12 | 2020 | MMDDYYYY | 10 |
| Alabama (AL) | 01 | 2014 | MMDDYYYY | 9 |
| California (CA) | 06 | 2018 | MMDDYYYY | 11 |
| Florida (FL) | 16 | 2020 | MMDDYYYY | 12 |
| Texas (TX) | 44 | 2021 | MMDDYYYY | 9 |
| New York (NY) | 36 | 2022 | MMDDYYYY | 9 |
| Illinois (IL) | 17 | 2020 | MMDDYYYY | 11 |
| Georgia (GA) | 15 | 2021 | MMDDYYYY | 10 |

## API Routes

- `GET /api/states` — Returns available state profiles.
- `POST /api/barcode` — Generates PDF417 payload.

```json
{
  "stateCode": "KY",
  "driverData": {
    "firstName": "John",
    "lastName": "Doe",
    "dob": "01151990"
  }
}
```

## Deployment

### Vercel

```bash
vercel
```

### Netlify

```bash
npm run build
netlify deploy --prod
```

## License

MIT License — Copyright (c) 2026 Monir Hasan
