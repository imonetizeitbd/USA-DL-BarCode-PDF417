```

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
DAQ<Customer ID / DL Number>
DCS<Customer Family Name (Last Name)>
DAC<Customer First Name>
DAD<Customer Middle Name>
DBB<Date of Birth>
DBA<Document Expiration Date>
DBD<Document Issue Date>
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

## Author & Connect

**Md. Monir Hasan (Monir iMonetizeIt)**
- Website: [monirimonetizeit.com](https://monirimonetizeit.com)
- GitHub: [@imonetizeitbd](https://github.com/imonetizeitbd)
- Email: ovimanerinku@gmail.com

## License

MIT License — Copyright (c) 2026 Monir Hasan