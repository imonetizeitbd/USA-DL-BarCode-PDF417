# PDF417.pro - AAMVA Compliant PDF417 Barcode Generator

A production-grade Next.js web application for constructing, validating, and previewing AAMVA-compliant PDF417 barcodes for US Driver Licenses and IDs.

## Features

- **State-first workflow** with extensible jurisdiction profiles (Kentucky, Alabama, California, Florida, Texas, New York, Illinois, Georgia)
- **Per-field smart autofill buttons** with generate icons
- **DOB-driven date logic** with automatic issue/expiry calculation
- **Structured AAMVA payload** with validation against state-specific rules
- **OCR text ingestion** from `monir.png` and other sources
- **Live PDF417 barcode rendering** with PNG/SVG export
- **Validation summary** with error/warning feedback

## Tech Stack

- **Next.js 16** (App Router, Turbopack)
- **TypeScript** with strict mode
- **Tailwind CSS** for styling
- **Zustand** for state management
- **bwip-js** for PDF417 barcode rendering
- **Lucide React** for icons

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/pdf417-app.git
cd pdf417-app

# Install dependencies
npm install

# Run development server
npm run dev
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
- AAMVA IIN (Individual Identification Number)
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

Paste OCR-extracted text from PDF417 scans or images:

```
DRIVER LICENSE
State: AL
DL Number: A12345678
Last Name: Doe
First Name: John
Middle Name: Michael
DOB: 01/15/1990
Issue Date: 08/26/2021
Expiry Date: 01/15/2028
...
```

Click **Parse OCR Text** to map fields to the form.

### 5. View PDF417 Barcode

The live PDF417 barcode preview shows:
- AAMVA-compliant payload structure
- Error correction level (M by default)
- Scalable rendering (1x - 3x)

Export as PNG or SVG for printing.

### 6. Validation

Run validation to check:
- Field length compliance
- Date chronology (DOB < Issue < Expiry)
- State-specific rules

## AAMVA Data Elements

The application generates barcodes in standard AAMVA order:

```
@<ANSI IIN><Version><Jurisdiction>
DL<Offset><Length>
DAQ<Application Identifier>
DCS<Data Company Symbol>
DAC<Jurisdiction Code>
DAD<Jurisdiction Version>
DBB<Date of Birth>
DBA<Eye Color>
DBD<Hair Color>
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

## API

The application includes an API route at `/api/pdf417`:

### GET `/api/pdf417`

Returns available state profiles.

### POST `/api/pdf417`

Generate PDF417 payload.

```json
{
  "stateCode": "KY",
  "driverData": {
    "firstName": "John",
    "lastName": "Doe",
    "dob": "01151990",
    ...
  }
}
```

## Deployment

### Vercel

Deploy to Vercel:

```bash
vercel
```

### Netlify

Deploy to Netlify:

```bash
npm run build
netlify deploy --prod
```

## License

MIT License

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.
