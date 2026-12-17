import type {
  AAMVAVersion,
  ConditionalFields,
  ExpirationMode,
  ExpirationProfile,
  ExpirationTerm,
  JurisdictionVersion,
  StateProfile,
  StateVariant,
  SyntheticAddress,
} from "@/types";

export type StateSpec = Omit<
  StateProfile,
  | "variants"
  | "conditionalFields"
  | "generateDLNumber"
  | "generateDCF"
  | "generateDCK"
  | "calculateDatesFromDOB"
  | "expiration"
  | "vehicleClasses"
  | "sources"
  | "fieldPatterns"
> & {
  variants?: StateVariant[];
  vehicleClasses?: string[];
  conditionalFields?: Partial<ConditionalFields>;
  expiration: ExpirationProfile;
};

const versionForYear = (year: number): AAMVAVersion => {
  if (year >= 2024) return "11";
  if (year >= 2020) return "10";
  if (year >= 2016) return "09";
  return "08";
};

const variant = (
  id: string,
  label: string,
  cardRevisionDate: string,
  aamvaVersion?: AAMVAVersion,
  jurisdictionVersion: JurisdictionVersion = "00",
): StateVariant => ({
  id,
  label,
  cardRevisionDate,
  aamvaVersion: aamvaVersion ?? versionForYear(Number(id.slice(-4))),
  jurisdictionVersion,
});

const yearVariants = (years: string[], labels?: Record<string, string>) =>
  years.map((year, index) =>
    variant(
      year,
      labels?.[year] ?? `${year} standard`,
      `0101${year}`,
      undefined,
      index > 0 ? "01" : "00",
    ),
  );

const addresses = (
  street: string,
  city: string,
  zipCode: string,
  street2: string,
  city2: string,
  zipCode2: string,
): SyntheticAddress[] => [
  { street, city, zipCode },
  { street: street2, city: city2, zipCode: zipCode2 },
];

const standard = (
  aamvaVersion: AAMVAVersion = "09",
  cardRevisionDate = "01012020",
): StateVariant[] => [
  variant("standard", "Standard AAMVA profile", cardRevisionDate, aamvaVersion),
];

const term = (
  years: number,
  label = `${years} years`,
  restrictions: Partial<ExpirationTerm> = {},
): ExpirationTerm => ({
  id: restrictions.id ?? `${years}y`,
  label,
  years,
  ...restrictions,
});

// Every jurisdiction must explicitly configure its standard original Class D rule.
// Provisional, commercial, limited-term and prior-license renewal rules are out of scope.
const validity = (
  years: number | number[],
  mode: ExpirationMode = "birthday-in-year",
  overrides: Partial<ExpirationProfile> = {},
): ExpirationProfile => {
  const termYears = Array.isArray(years) ? years : [years];
  return {
    mode,
    defaultTermId: `${termYears[0]}y`,
    terms: termYears.map((value) => term(value)),
    ...overrides,
  };
};

export const STATE_SPECS: StateSpec[] = [
  {
    code: "AL", name: "Alabama", iin: "636033", dlPattern: /^\d{1,8}$/, dlExample: "1234567",
    variants: [variant("2014", "Rev. 11/01/2014 (0401)", "11012014", "08", "01"), variant("2022", "2022 standard", "01012022", "10", "01")],
    issueAge: 16, expiration: validity(4, "issue-date"), defaultClass: "D", addressPool: addresses("120 DEXTER AVE", "MONTGOMERY", "361041234", "710 20TH ST N", "BIRMINGHAM", "352031234"),
  },
  {
    code: "AK", name: "Alaska", iin: "636059", dlPattern: /^\d{1,7}$/, dlExample: "1234567",
    issueAge: 16, expiration: validity(5, "birthday-in-year", { under21: { age: 21, offsetDays: 90 } }), defaultClass: "D", addressPool: addresses("500 E 4TH AVE", "ANCHORAGE", "995011234", "120 W 4TH ST", "JUNEAU", "998011234"),
  },
  {
    code: "AZ", name: "Arizona", iin: "636026", dlPattern: /^(?:[A-Z]\d{1,8}|[A-Z]{2}\d{2,5}|\d{9})$/, dlExample: "A12345678",
    variants: yearVariants(["2014", "2023"]), issueAge: 16, expiration: validity(5, "issue-date", { terms: [term(5, "To age 65; 5-year terms at age 60+")], ageLimit: { birthdayAge: 65, afterAge: 60, years: 5 } }), defaultClass: "D", addressPool: addresses("1700 W WASHINGTON ST", "PHOENIX", "850041234", "255 W ALAMEDA ST", "TUCSON", "857011234"),
  },
  {
    code: "AR", name: "Arkansas", iin: "636021", dlPattern: /^\d{4,9}$/, dlExample: "912345678",
    issueAge: 16, expiration: validity(8), defaultClass: "D", addressPool: addresses("500 WOODLANE ST", "LITTLE ROCK", "722011234", "112 W CENTER ST", "FAYETTEVILLE", "727011234"),
  },
  {
    code: "CA", name: "California", iin: "636014", dlPattern: /^[A-Z]\d{7}$/, dlExample: "D1234567",
    variants: [variant("2017", "Rev. 08/29/2017", "08292017", "09"), variant("2024", "2024 standard", "01012024", "11", "01")],
    issueAge: 16, expiration: validity(5, "nth-birthday-after-issue"), defaultClass: "C", addressPool: addresses("1015 L ST", "SACRAMENTO", "958141234", "200 N SPRING ST", "LOS ANGELES", "900121234"),
  },
  {
    code: "CO", name: "Colorado", iin: "636020", dlPattern: /^(?:\d{9}|[A-Z]\d{3,6}|[A-Z]{2}\d{2,5})$/, dlExample: "123456789",
    variants: [variant("2015", "Rev. 10/30/2015", "10302015", "08"), variant("2022", "2022 standard", "01012022", "10", "01")],
    issueAge: 16, expiration: validity(5, "birthday-in-year", { under21: { age: 21, offsetDays: 20 } }), defaultClass: "C", addressPool: addresses("200 E COLFAX AVE", "DENVER", "802021234", "1777 BROADWAY", "BOULDER", "803021234"),
  },
  {
    code: "CT", name: "Connecticut", iin: "636006", dlPattern: /^\d{9}$/, dlExample: "123456789",
    issueAge: 16, expiration: validity([6, 8], "nearest-birthday", { terms: [term(6, "6 years (under 65)", { maxAge: 64 }), term(8, "8 years (under 65)", { maxAge: 64 }), term(2, "2 years (age 65+)", { minAge: 65 })], under21: { age: 21 } }), defaultClass: "D", addressPool: addresses("210 CAPITOL AVE", "HARTFORD", "061031234", "165 CHURCH ST", "NEW HAVEN", "065101234"),
  },
  {
    code: "DE", name: "Delaware", iin: "636011", dlPattern: /^\d{1,7}$/, dlExample: "1234567",
    issueAge: 16, expiration: validity(8), defaultClass: "D", addressPool: addresses("411 FEDERAL ST", "DOVER", "199011234", "800 N FRENCH ST", "WILMINGTON", "198011234"),
  },
  {
    code: "DC", name: "District of Columbia", iin: "636043", dlPattern: /^(?:\d{7}|\d{9})$/, dlExample: "1234567",
    issueAge: 16, expiration: validity(8, "birthday-in-year", { under21: { age: 21 } }), defaultClass: "D", conditionalFields: { auditInfo: true, nameSuffix: true }, addressPool: addresses("1350 PENNSYLVANIA AVE NW", "WASHINGTON", "200041234", "225 7TH ST SE", "WASHINGTON", "200031234"),
  },
  {
    code: "FL", name: "Florida", iin: "636010", dlPattern: /^[A-Z]\d{12}$/, dlExample: "D123456789012",
    issueAge: 16, expiration: validity(8, "birthday-on-or-after-anniversary", { ageBands: [{ minAge: 80, years: 6 }] }), defaultClass: "C", addressPool: addresses("400 S MONROE ST", "TALLAHASSEE", "323011234", "111 NW 1ST ST", "MIAMI", "331301234"),
  },
  {
    code: "GA", name: "Georgia", iin: "636055", dlPattern: /^\d{7,9}$/, dlExample: "123456789",
    variants: yearVariants(["2015", "2019"]), issueAge: 16, expiration: validity(8), defaultClass: "C", addressPool: addresses("206 WASHINGTON ST SW", "ATLANTA", "303031234", "2 E BAY ST", "SAVANNAH", "314011234"),
  },
  {
    code: "HI", name: "Hawaii", iin: "636047", dlPattern: /^(?:[A-Z]\d{8}|\d{9})$/, dlExample: "H12345678",
    issueAge: 16, expiration: validity(8, "birthday-in-year", { ageBands: [{ minAge: 72, years: 2 }] }), defaultClass: "D", addressPool: addresses("415 S BERETANIA ST", "HONOLULU", "968131234", "25 AUPUNI ST", "HILO", "967201234"),
  },
  {
    code: "ID", name: "Idaho", iin: "636050", dlPattern: /^(?:[A-Z]{2}\d{6}[A-Z]|\d{9})$/, dlExample: "AB123456C",
    variants: yearVariants(["2016", "2023"]), issueAge: 16, expiration: validity([4, 8], "birthday-in-year", { terms: [term(4), term(8, "8 years (ages 21–62)", { minAge: 21, maxAge: 62 })], under21: { age: 21 } }), defaultClass: "D", addressPool: addresses("700 W JEFFERSON ST", "BOISE", "837021234", "308 CONSTITUTION WAY", "IDAHO FALLS", "834021234"),
  },
  {
    code: "IL", name: "Illinois", iin: "636035", dlPattern: /^[A-Z]\d{11,12}$/, dlExample: "D12345678901",
    variants: standard("08", "09172015"), issueAge: 18, expiration: validity(4, "birthday-in-year", { ageBands: [{ minAge: 81, maxAge: 86, years: 2 }, { minAge: 87, years: 1 }], under21: { age: 21, offsetMonths: 3 } }), defaultClass: "D", conditionalFields: { weight: "lbs", zSubfiles: [{ type: "ZI", when: "organDonor", elements: [{ tag: "ZIA", value: "ORG" }], provenance: { status: "configurable-pattern", note: "Synthetic Illinois jurisdiction donor marker; no official encoding formula is asserted." } }] }, addressPool: addresses("401 S 2ND ST", "SPRINGFIELD", "627011234", "121 N LASALLE ST", "CHICAGO", "606021234"),
  },
  {
    code: "IN", name: "Indiana", iin: "636037", dlPattern: /^(?:[A-Z]\d{9}|\d{9,10})$/, dlExample: "I123456789",
    issueAge: 16, expiration: validity(6, "birthday-in-year", { ageBands: [{ minAge: 75, maxAge: 84, years: 3 }, { minAge: 85, years: 2 }], under21: { age: 21, offsetDays: 30 } }), defaultClass: "D", addressPool: addresses("200 W WASHINGTON ST", "INDIANAPOLIS", "462041234", "200 E BERRY ST", "FORT WAYNE", "468021234"),
  },
  {
    code: "IA", name: "Iowa", iin: "636018", dlPattern: /^(?:\d{9}|\d{3}[A-Z]{2}\d{4})$/, dlExample: "123456789",
    variants: yearVariants(["2011", "2017"]), issueAge: 16, expiration: validity(8, "birthday-in-year", { ageBands: [{ minAge: 72, years: 2 }] }), defaultClass: "C", addressPool: addresses("1007 E GRAND AVE", "DES MOINES", "503091234", "101 1ST ST SE", "CEDAR RAPIDS", "524011234"),
  },
  {
    code: "KS", name: "Kansas", iin: "636022", dlPattern: /^(?:[A-Z]\d[A-Z]\d[A-Z]|[A-Z]\d{8}|\d{9})$/, dlExample: "K1A2B",
    issueAge: 16, expiration: validity(6, "birthday-in-year", { ageBands: [{ minAge: 65, years: 4 }], under21: { age: 21 } }), defaultClass: "C", addressPool: addresses("300 SW 10TH AVE", "TOPEKA", "666031234", "455 N MAIN ST", "WICHITA", "672021234"),
  },
  {
    code: "KY", name: "Kentucky", iin: "636046", dlPattern: /^(?:[A-Z]\d{8,9}|\d{9})$/, dlExample: "K12345678",
    variants: yearVariants(["2012", "2018"]), issueAge: 16, expiration: validity([4, 8], "birthday-in-year"), defaultClass: "D", addressPool: addresses("700 CAPITAL AVE", "FRANKFORT", "406011234", "527 W JEFFERSON ST", "LOUISVILLE", "402021234"),
  },
  {
    code: "LA", name: "Louisiana", iin: "636007", dlPattern: /^\d{1,9}$/, dlExample: "123456789",
    issueAge: 16, expiration: validity(6, "birthday-on-or-after-anniversary"), defaultClass: "E", vehicleClasses: ["E", "D", "A", "B", "C", "M"], addressPool: addresses("900 N 3RD ST", "BATON ROUGE", "708021234", "1300 PERDIDO ST", "NEW ORLEANS", "701121234"),
  },
  {
    code: "ME", name: "Maine", iin: "636041", dlPattern: /^(?:\d{7}|\d{7}[A-Z]|\d{8})$/, dlExample: "1234567",
    issueAge: 16, expiration: validity(6, "birthday-in-year", { ageBands: [{ minAge: 65, years: 4 }] }), defaultClass: "C", addressPool: addresses("16 STATE HOUSE STA", "AUGUSTA", "043301234", "389 CONGRESS ST", "PORTLAND", "041011234"),
  },
  {
    code: "MD", name: "Maryland", iin: "636003", dlPattern: /^[A-Z]\d{12}$/, dlExample: "D123456789012",
    variants: [variant("2019", "2016 / 2019 standard", "01012019", "09"), variant("2021", "2021 standard", "01012021", "10", "01")], issueAge: 16, expiration: validity(8), defaultClass: "C", addressPool: addresses("100 STATE CIR", "ANNAPOLIS", "214011234", "100 N HOLLIDAY ST", "BALTIMORE", "212021234"),
  },
  {
    code: "MA", name: "Massachusetts", iin: "636002", dlPattern: /^(?:[A-Z]\d{8}|\d{9})$/, dlExample: "S12345678",
    issueAge: 16, expiration: validity(5), defaultClass: "D", addressPool: addresses("24 BEACON ST", "BOSTON", "021081234", "455 MAIN ST", "WORCESTER", "016081234"),
  },
  {
    code: "MI", name: "Michigan", iin: "636032", dlPattern: /^[A-Z]\d{10}(?:\d{2})?$/, dlExample: "D1234567890",
    variants: [variant("2021", "2011 / 2021 standard", "01012021", "10"), variant("2024", "2024 standard", "01012024", "11", "01")], issueAge: 16, expiration: validity(4, "birthday-in-year", { under21: { age: 21 } }), defaultClass: "D", addressPool: addresses("100 N CAPITOL AVE", "LANSING", "489331234", "2 WOODWARD AVE", "DETROIT", "482261234"),
  },
  {
    code: "MN", name: "Minnesota", iin: "636038", dlPattern: /^[A-Z]\d{12}$/, dlExample: "D123456789012",
    issueAge: 16, expiration: validity(4, "birthday-in-year", { under21: { age: 21 } }), defaultClass: "D", addressPool: addresses("75 REV DR MARTIN LUTHER KING JR BLVD", "SAINT PAUL", "551011234", "350 S 5TH ST", "MINNEAPOLIS", "554011234"),
  },
  {
    code: "MS", name: "Mississippi", iin: "636051", dlPattern: /^\d{9}$/, dlExample: "123456789",
    variants: [variant("2021", "2016 / 2021 standard", "01012021", "10"), variant("2023", "2023 standard", "01012023", "10", "01")], issueAge: 16, expiration: validity([4, 8]), defaultClass: "R", vehicleClasses: ["R", "A", "B", "C", "D", "M"], addressPool: addresses("400 HIGH ST", "JACKSON", "392011234", "140 LAMEUSE ST", "BILOXI", "395301234"),
  },
  {
    code: "MO", name: "Missouri", iin: "636030", dlPattern: /^(?:[A-Z]\d{5,9}|[A-Z]\d{6}R|\d{8}[A-Z]{2}|\d{9}[A-Z]?|\d{3}[A-Z]\d{6})$/, dlExample: "M12345678",
    variants: yearVariants(["2012", "2020"]), issueAge: 16, expiration: validity(6, "birthday-in-year", { ageBands: [{ minAge: 0, maxAge: 20, years: 3 }, { minAge: 70, years: 3 }] }), defaultClass: "C", addressPool: addresses("201 W CAPITOL AVE", "JEFFERSON CITY", "651011234", "414 E 12TH ST", "KANSAS CITY", "641061234"),
  },
  {
    code: "MT", name: "Montana", iin: "636008", dlPattern: /^(?:[A-Z]\d{8}|\d{9}|\d{13,14})$/, dlExample: "M12345678",
    issueAge: 16, expiration: validity(8, "birthday-in-year", { ageBands: [{ minAge: 75, years: 4 }] }), defaultClass: "D", addressPool: addresses("1301 E 6TH AVE", "HELENA", "596011234", "210 N 27TH ST", "BILLINGS", "591011234"),
  },
  {
    code: "NE", name: "Nebraska", iin: "636054", dlPattern: /^(?:\d{1,7}|[A-Z]\d{6,8})$/, dlExample: "N1234567",
    variants: yearVariants(["2017", "2021"]), issueAge: 16, expiration: validity(5, "birthday-in-year", { under21: { age: 21 } }), defaultClass: "D", addressPool: addresses("1445 K ST", "LINCOLN", "685081234", "1819 FARNAM ST", "OMAHA", "681021234"),
  },
  {
    code: "NV", name: "Nevada", iin: "636049", dlPattern: /^(?:\d{9,10}|\d{12}|[Xx]\d{8})$/, dlExample: "1234567890",
    variants: yearVariants(["2008", "2021"]), issueAge: 16, expiration: validity(8, "birthday-in-year", { ageBands: [{ minAge: 65, years: 4 }] }), defaultClass: "C", addressPool: addresses("201 N CARSON ST", "CARSON CITY", "897011234", "495 S MAIN ST", "LAS VEGAS", "891011234"),
  },
  {
    code: "NH", name: "New Hampshire", iin: "636039", dlPattern: /^\d{2}[A-Z]{3}\d{5}$/, dlExample: "12ABC34567",
    variants: yearVariants(["2016", "2024"]), issueAge: 16, expiration: validity(5), defaultClass: "D", addressPool: addresses("107 N MAIN ST", "CONCORD", "033011234", "1 CITY HALL PLZ", "MANCHESTER", "031011234"),
  },
  {
    code: "NJ", name: "New Jersey", iin: "636036", dlPattern: /^[A-Z]\d{14}$/, dlExample: "D12345678901234",
    issueAge: 17, expiration: validity(4), defaultClass: "D", addressPool: addresses("125 W STATE ST", "TRENTON", "086081234", "920 BROAD ST", "NEWARK", "071021234"),
  },
  {
    code: "NM", name: "New Mexico", iin: "636009", dlPattern: /^\d{8,9}$/, dlExample: "123456789",
    issueAge: 16, expiration: validity([4, 8], "birthday-in-year"), defaultClass: "D", addressPool: addresses("200 LINCOLN AVE", "SANTA FE", "875011234", "1 CIVIC PLZ NW", "ALBUQUERQUE", "871021234"),
  },
  {
    code: "NY", name: "New York", iin: "636001", dlPattern: /^(?:\d{9}|[A-Z]\d{7}|[A-Z]\d{18}|\d{8}|\d{16}|[A-Z]{8})$/, dlExample: "123456789",
    variants: yearVariants(["2017", "2022"]), issueAge: 16, expiration: validity(8), defaultClass: "D", addressPool: addresses("24 EAGLE ST", "ALBANY", "122071234", "65 NIAGARA SQ", "BUFFALO", "142021234"),
  },
  {
    code: "NC", name: "North Carolina", iin: "636004", dlPattern: /^\d{1,12}$/, dlExample: "123456789012",
    issueAge: 16, expiration: validity(8, "birthday-in-year", { ageBands: [{ minAge: 66, years: 5 }] }), defaultClass: "C", addressPool: addresses("1 E EDENTON ST", "RALEIGH", "276011234", "600 E 4TH ST", "CHARLOTTE", "282021234"),
  },
  {
    code: "ND", name: "North Dakota", iin: "636034", dlPattern: /^(?:[A-Z]{3}\d{6}|\d{9})$/, dlExample: "ABC123456",
    variants: yearVariants(["2008", "2023"]), issueAge: 16, expiration: validity(6, "birthday-in-year", { under21: { age: 21 } }), defaultClass: "D", addressPool: addresses("600 E BOULEVARD AVE", "BISMARCK", "585011234", "225 4TH ST N", "FARGO", "581021234"),
  },
  {
    code: "OH", name: "Ohio", iin: "636023", dlPattern: /^(?:[A-Z]\d{4,8}|[A-Z]{2}\d{3,7}|\d{8})$/, dlExample: "AB123456",
    issueAge: 16, expiration: validity(4, "birthday-in-year", { under21: { age: 21 } }), defaultClass: "D", addressPool: addresses("90 W BROAD ST", "COLUMBUS", "432151234", "601 LAKESIDE AVE E", "CLEVELAND", "441141234"),
  },
  {
    code: "OK", name: "Oklahoma", iin: "636058", dlPattern: /^[A-Z]?\d{9}$/, dlExample: "123456789",
    issueAge: 16, expiration: validity([4, 8], "issue-date"), defaultClass: "D", addressPool: addresses("200 N WALKER AVE", "OKLAHOMA CITY", "731021234", "175 E 2ND ST", "TULSA", "741031234"),
  },
  {
    code: "OR", name: "Oregon", iin: "636029", dlPattern: /^\d{1,9}$/, dlExample: "123456789",
    issueAge: 16, expiration: validity(8), defaultClass: "C", addressPool: addresses("900 COURT ST NE", "SALEM", "973011234", "1221 SW 4TH AVE", "PORTLAND", "972041234"),
  },
  {
    code: "PA", name: "Pennsylvania", iin: "636025", dlPattern: /^\d{8}$/, dlExample: "12345678",
    variants: yearVariants(["2016", "2022"]), issueAge: 16, expiration: validity(4, "day-after-birthday-on-or-after-anniversary", { terms: [term(4), term(2, "2 years (age 65+)", { minAge: 65 })] }), defaultClass: "C", addressPool: addresses("101 N 3RD ST", "HARRISBURG", "171011234", "1400 JOHN F KENNEDY BLVD", "PHILADELPHIA", "191071234"),
  },
  {
    code: "RI", name: "Rhode Island", iin: "636052", dlPattern: /^(?:\d{7}|[A-Z]\d{6})$/, dlExample: "1234567",
    variants: yearVariants(["2016", "2022"]), issueAge: 16, expiration: validity(5, "birthday-in-year", { ageBands: [{ minAge: 75, years: 2 }] }), defaultClass: "C", addressPool: addresses("25 DORRANCE ST", "PROVIDENCE", "029031234", "43 BROADWAY", "NEWPORT", "028401234"),
  },
  {
    code: "SC", name: "South Carolina", iin: "636005", dlPattern: /^\d{5,11}$/, dlExample: "123456789",
    issueAge: 16, expiration: validity(8), defaultClass: "D", addressPool: addresses("1737 MAIN ST", "COLUMBIA", "292011234", "80 BROAD ST", "CHARLESTON", "294011234"),
  },
  {
    code: "SD", name: "South Dakota", iin: "636042", dlPattern: /^(?:\d{6,10}|\d{12})$/, dlExample: "12345678",
    issueAge: 16, expiration: validity(5), defaultClass: "C", addressPool: addresses("500 E CAPITOL AVE", "PIERRE", "575011234", "224 W 9TH ST", "SIOUX FALLS", "571041234"),
  },
  {
    code: "TN", name: "Tennessee", iin: "636053", dlPattern: /^\d{7,9}$/, dlExample: "123456789",
    issueAge: 16, expiration: validity(8, "issue-date"), defaultClass: "D", addressPool: addresses("1 PUBLIC SQ", "NASHVILLE", "372191234", "125 N MAIN ST", "MEMPHIS", "381031234"),
  },
  {
    code: "TX", name: "Texas", iin: "636015", dlPattern: /^\d{7,8}$/, dlExample: "12345678",
    variants: yearVariants(["2016", "2022"]), issueAge: 16, expiration: validity(8, "birthday-in-year", { ageBands: [{ minAge: 85, years: 2 }], under21: { age: 18 } }), defaultClass: "C", conditionalFields: { weight: "lbs", race: true, nameSuffix: true }, addressPool: addresses("1100 CONGRESS AVE", "AUSTIN", "787011234", "901 BAGBY ST", "HOUSTON", "770021234"),
  },
  {
    code: "UT", name: "Utah", iin: "636040", dlPattern: /^\d{4,10}$/, dlExample: "123456789",
    variants: yearVariants(["2016", "2021"]), issueAge: 16, expiration: validity(8, "birthday-in-year", { under21: { age: 21 } }), defaultClass: "D", addressPool: addresses("451 S STATE ST", "SALT LAKE CITY", "841011234", "351 W CENTER ST", "PROVO", "846011234"),
  },
  {
    code: "VT", name: "Vermont", iin: "636024", dlPattern: /^(?:\d{8}|\d{7}[Aa])$/, dlExample: "12345678",
    issueAge: 16, expiration: validity([2, 4], "birthday-in-year", { defaultTermId: "4y" }), defaultClass: "D", addressPool: addresses("39 MAIN ST", "MONTPELIER", "056021234", "149 CHURCH ST", "BURLINGTON", "054011234"),
  },
  {
    code: "VA", name: "Virginia", iin: "636000", dlPattern: /^(?:[A-Z]\d{8,11}|\d{9})$/, dlExample: "V12345678",
    variants: standard("09"), issueAge: 16, expiration: validity(8, "birthday-in-year", { ageBands: [{ minAge: 75, years: 5 }], maximumYears: 8 }), defaultClass: "D", conditionalFields: { auditInfo: true, zSubfiles: [{ type: "ZV", when: "auditInfo", elements: [{ tag: "ZVA", dataField: "auditInfo", optional: true, includeEmpty: true }], provenance: { status: "configurable-pattern", note: "Synthetic Virginia jurisdiction audit marker; no official encoding formula is asserted." } }] }, addressPool: addresses("1000 BANK ST", "RICHMOND", "232191234", "810 UNION ST", "NORFOLK", "235101234"),
  },
  {
    code: "WA", name: "Washington", iin: "636045", dlPattern: /^(?=.{12}$)[A-Z]{1,7}[A-Z0-9*]+$/, dlExample: "DOEXXJA12345",
    variants: yearVariants(["2019", "2025"]), issueAge: 16, expiration: validity([8, 6], "birthday-in-year"), defaultClass: "D", addressPool: addresses("416 SID SNYDER AVE SW", "OLYMPIA", "985011234", "600 4TH AVE", "SEATTLE", "981041234"),
  },
  {
    code: "WV", name: "West Virginia", iin: "636061", dlPattern: /^(?:\d{7}|[A-Z]{1,2}\d{5,6})$/, dlExample: "1234567",
    issueAge: 16, expiration: validity(5, "birthday-in-year", { under21: { age: 21 } }), defaultClass: "D", addressPool: addresses("1900 KANAWHA BLVD E", "CHARLESTON", "253011234", "800 5TH AVE", "HUNTINGTON", "257011234"),
  },
  {
    code: "WI", name: "Wisconsin", iin: "636031", dlPattern: /^[A-Z]\d{13}$/, dlExample: "D1234567890123",
    variants: yearVariants(["2015", "2023"]), issueAge: 16, expiration: validity(8, "issue-date"), defaultClass: "D", addressPool: addresses("210 MARTIN LUTHER KING JR BLVD", "MADISON", "537031234", "200 E WELLS ST", "MILWAUKEE", "532021234"),
  },
  {
    code: "WY", name: "Wyoming", iin: "636060", dlPattern: /^\d{9,10}$/, dlExample: "123456789",
    issueAge: 16, expiration: validity(5, "birthday-in-year", { under21: { age: 21 } }), defaultClass: "C", addressPool: addresses("2101 O NEIL AVE", "CHEYENNE", "820011234", "200 N DAVID ST", "CASPER", "826011234"),
  },
];
