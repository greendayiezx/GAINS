// Credentials dibaca dari environment variable (.env file)
// Jangan hardcode credentials di sini!
const email = process.env.TEST_EMAIL;
const password = process.env.TEST_PASSWORD;

if (!email || !password) {
    throw new Error(
        'Missing credentials! Pastikan TEST_EMAIL dan TEST_PASSWORD sudah di-set di file .env\n' +
        'Salin .env.example ke .env lalu isi dengan credentials yang sesuai.'
    );
}

export const LOGIN_CREDENTIALS = {
    email,
    password,
} as const;


export function generateRandomKTP(): string {
    let ktp = '';
    for (let i = 0; i < 16; i++) {
        ktp += Math.floor(Math.random() * 10).toString();
    }
    return ktp;
}

function generateRandomPhone() {
    let phone = '08';
    for (let i = 0; i < 10; i++) {
        phone += Math.floor(Math.random() * 10).toString();
    }
    return phone;
}

function getRandomItem<T>(arr: readonly T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

function generateRandomDateOfBirth() {
    const start = new Date(1960, 0, 1);
    const end = new Date(2004, 11, 31);
    const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));


    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();

    return `${y}-${m}-${d}`;
}

const randomId = Math.floor(Math.random() * 100000);
const randomCityList = ['Bandung', 'Jakarta', 'Surabaya', 'Medan', 'Semarang', 'Makassar'];

const GENDER_OPTIONS = ['Laki - Laki', 'Perempuan'] as const;
const EDUCATION_OPTIONS = ['SD', 'SLTP', 'SLTA', 'Diploma', 'S1', 'S2', 'S3', 'Tidak Sekolah'] as const;
const WORK_OPTIONS = ['Pegawai Negeri', 'Pegawai Swasta', 'Wirausaha', 'TNI/Polisi', 'BUMN/BUMD', 'Profesional', 'Others'] as const;
const SOURCE_OF_FUNDS_OPTIONS = ['Wirausaha', 'Investasi'] as const;
const MONTHLY_INCOME_OPTIONS = [
    '< Rp 3 jt',
    'Rp 3 jt - Rp 5 jt',
    'Rp 5 jt - Rp 10 jt',
    'Rp 10 jt - Rp 20 jt',
    'Rp 20 jt - Rp 50 jt',
    '> Rp 500 jt'
] as const;
const MARITAL_STATUS_OPTIONS = ['Not Married', 'Married', 'Divorced', 'Divorced by Death'] as const;

const RANDOM_NAMES = [
    'Budi Tester Gains', 'Siti tester Gains', 'Agus Tester Gains', 'Dewi Tester Gains', 'Eko Tester Gains',
    'Fitri Tester Gains', 'Hendra Tester Gains', 'Indah Tester Gains', 'Joko Tester Gains', 'Kartini Tester Gains',
    'Lukman Tester Gains', 'Maya Tester Gains', 'Nur Tester Gains', 'Oktavia Tester Gains', 'Pandu Tester Gains',
    'Ratna Tester Gains', 'Slamet Tester Gains', 'Tuti Tester Gains', 'Umar Tester Gains', 'Vina Tester Gains',
] as const;


export const CUSTOMER_DATA = {
    noKtp: generateRandomKTP(),
    customerName: getRandomItem(RANDOM_NAMES),
    phoneNumber: generateRandomPhone(),
    email: `tester${randomId}@gmail.com`,
    placeOfBirth: getRandomItem(randomCityList),
    dateOfBirth: generateRandomDateOfBirth(),
    gender: getRandomItem(GENDER_OPTIONS),
    education: getRandomItem(EDUCATION_OPTIONS),
    work: getRandomItem(WORK_OPTIONS),
    sourceOfFunds: getRandomItem(SOURCE_OF_FUNDS_OPTIONS),
    monthlyIncome: getRandomItem(MONTHLY_INCOME_OPTIONS),
    maritalStatus: getRandomItem(MARITAL_STATUS_OPTIONS),
} as const;

export const BANK_ACCOUNT_DATA = {
    bankAccount: 'BCA',
    accountName: 'Tester',
    accountNumber: '376642',
    bankBranch: 'BCA',
} as const;


const VALID_LOCATIONS = [
    { province: 'Jawa Barat', city: 'Kabupaten Bandung', district: 'Bojongsoang', subdistrict: 'Tegalluar', postalCode: '37354' },
    { province: 'DKI Jakarta', city: 'Kota Jakarta Selatan', district: 'Kebayoran Baru', subdistrict: 'Selong', postalCode: '12110' },
    { province: 'Banten', city: 'Kota Tangerang', district: 'Cibodas', subdistrict: 'Cibodas', postalCode: '15138' },
    { province: 'Jawa Tengah', city: 'Kota Semarang', district: 'Semarang Tengah', subdistrict: 'Pendrikan Kidul', postalCode: '50131' },
    { province: 'Jawa Timur', city: 'Kota Surabaya', district: 'Tegalsari', subdistrict: 'Tegalsari', postalCode: '60262' }
] as const;

function generateRandomRT_RW() {

    return Math.floor(Math.random() * 999 + 1).toString().padStart(3, '0');
}

export const ADDRESS_DATA = (() => {
    const location = getRandomItem(VALID_LOCATIONS);
    const randomAddressNum = Math.floor(Math.random() * 1000);

    return {
        province: location.province,
        city: location.city,
        district: location.district,
        subdistrict: location.subdistrict,
        postalCode: location.postalCode,
        rt: generateRandomRT_RW(),
        rw: generateRandomRT_RW(),
        address: `Jl. Testing Automation No. ${randomAddressNum}`,
    };
})();

export const DOCUMENT_FILES = {
    ktp: 'fixtures/test-data/KTP Dummy.png',
    npwp: 'fixtures/test-data/NPWP Dummy.png',
    bukuTabungan: 'fixtures/test-data/Buku Tabungan.jpg',
    suratPernyataan: 'fixtures/test-data/KTP Dummy.png',
} as const;


const FAMILY_PRODUCT_OPTIONS = ['Auction Financing', 'Pawn Financing'] as const;

const PRODUCT_NAME_MAP = {
    'Auction Financing': ['Instant Pay', 'Flexy Pay'],
    'Pawn Financing': ['Quick Pay'],
} as const;

const VEHICLE_TYPE_OPTIONS = ['2W', '4W', '4W+'] as const;

const TENOR_OPTIONS = ['28 Hari', '21 Hari', '14 Hari', '7 Hari'] as const;

export const CALCULATOR_DATA = {
    familyProduct: 'Pawn Financing',
    productName: 'Quick Pay',
    vehicleType: '4W',
    branch: 'Jakarta Raya',
    packageType: 'Non Membership',
    tenor: getRandomItem(TENOR_OPTIONS),
} as const;

export const UNIT_DATA = {
    merk: 'Toyota',
    model: 'Avanza',
    year: '2023',
    varian: 'G',
    cc: '1.5',
    transmission: 'AT',
} as const;
