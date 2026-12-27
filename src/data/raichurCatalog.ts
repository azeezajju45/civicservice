import {
  Department,
  EscalationLevel,
  OfficerAccount,
  PriorityLevel,
  RaichurWard,
  ServiceCategoryId,
  ServiceCategoryMeta,
  SlaRule,
  StaffRole,
} from '../types/civic';

export const RAICHUR_CENTER = {
  lat: 16.2065,
  lng: 77.353,
  zoom: 13,
};

export const RAICHUR_BOUNDS = {
  minLat: 16.165,
  maxLat: 16.27,
  minLng: 77.305,
  maxLng: 77.42,
};

export const RAICHUR_WARDS: RaichurWard[] = [
  {
    id: 'ward-01',
    number: 1,
    nameEn: 'Ward 01 – Askihal & Rampur Road',
    nameKn: 'ವಾರ್ಡ್ 01 – ಅಸ್ಕಿಹಾಳ್ ಮತ್ತು ರಾಂಪುರ ರಸ್ತೆ',
    zone: 'West',
    centerLat: 16.2053,
    centerLng: 77.3203,
    landmarks: ['Askihal (Askihala)', 'Rampur Approach Road', 'West Industrial Area'],
  },
  {
    id: 'ward-02',
    number: 2,
    nameEn: 'Ward 02 – Eklaspur (Yaklaspur)',
    nameKn: 'ವಾರ್ಡ್ 02 – ಯಕ್ಲಾಸಪುರ (ಎಕ್ಲಾಸಪುರ)',
    zone: 'West',
    centerLat: 16.2183,
    centerLng: 77.3212,
    landmarks: ['Eklaspur Village Road', 'North-West Tank Road', 'Bypass West'],
  },
  {
    id: 'ward-03',
    number: 3,
    nameEn: 'Ward 03 – UAS Agricultural Campus & Lingasugur Rd',
    nameKn: 'ವಾರ್ಡ್ 03 – ಕೃಷಿ ವಿವಿ ಆವರಣ ಮತ್ತು ಲಿಂಗಸುಗೂರು ರಸ್ತೆ',
    zone: 'West',
    centerLat: 16.1985,
    centerLng: 77.3296,
    landmarks: ['UAS Agricultural College', 'Lingasugur Road', 'Nandini College Cross'],
  },
  {
    id: 'ward-04',
    number: 4,
    nameEn: 'Ward 04 – LBS Nagar & Hyderabad Road',
    nameKn: 'ವಾರ್ಡ್ 04 – ಎಲ್‌ಬಿಎಸ್ ನಗರ ಮತ್ತು ಹೈದರಾಬಾದ್ ರಸ್ತೆ',
    zone: 'North',
    centerLat: 16.2238,
    centerLng: 77.3589,
    landmarks: ['LBS Nagar Main Road', 'Masjid-e-Noor', 'Hyderabad Road Junction'],
  },
  {
    id: 'ward-05',
    number: 5,
    nameEn: 'Ward 05 – RIMS Medical Campus & Hyderabad Rd North',
    nameKn: 'ವಾರ್ಡ್ 05 – ರಿಮ್ಸ್ ವೈದ್ಯಕೀಯ ಕಾಲೇಜು ಮತ್ತು ಹೈದರಾಬಾದ್ ರಸ್ತೆ',
    zone: 'North',
    centerLat: 16.2313,
    centerLng: 77.3606,
    landmarks: ['RIMS Teaching Hospital', 'Rajiv Gandhi Hospital', 'Hyderabad Road'],
  },
  {
    id: 'ward-06',
    number: 6,
    nameEn: 'Ward 06 – Zahirabad & South Fort Gate',
    nameKn: 'ವಾರ್ಡ್ 06 – ಜಹೀರಾಬಾದ್ ಮತ್ತು ದಕ್ಷಿಣ ಕೋಟೆ ಪ್ರದೇಶ',
    zone: 'South',
    centerLat: 16.1975,
    centerLng: 77.3527,
    landmarks: ['Zahirabad Govt Maternity Hospital', 'Mungli Hanuman Temple', 'South Gate Rd'],
  },
  {
    id: 'ward-07',
    number: 7,
    nameEn: 'Ward 07 – Nijalingappa Colony',
    nameKn: 'ವಾರ್ಡ್ 07 – ನಿಜಲಿಂಗಪ್ಪ ಕಾಲೋನಿ',
    zone: 'West',
    centerLat: 16.207,
    centerLng: 77.3362,
    landmarks: ['Nijalingappa Colony', 'Chetana Hospital', 'Shivaraj Patil College Rd'],
  },
  {
    id: 'ward-08',
    number: 8,
    nameEn: 'Ward 08 – Hosur & Lingasugur Cross SW',
    nameKn: 'ವಾರ್ಡ್ 08 – ಹೊಸೂರು ಮತ್ತು ಲಿಂಗಸುಗೂರು ಕ್ರಾಸ್',
    zone: 'South',
    centerLat: 16.1834,
    centerLng: 77.3285,
    landmarks: ['Hosur Area', 'South-West Ring Road', 'Aditi Hospital Cross'],
  },
  {
    id: 'ward-09',
    number: 9,
    nameEn: 'Ward 09 – MG Stadium & Public Garden West',
    nameKn: 'ವಾರ್ಡ್ 09 – ಮಹಾತ್ಮ ಗಾಂಧಿ ಕ್ರೀಡಾಂಗಣ ಮತ್ತು ಉದ್ಯಾನ',
    zone: 'West',
    centerLat: 16.204,
    centerLng: 77.344,
    landmarks: ['Mahatma Gandhi District Stadium', 'Govt First Grade College', 'Stadium Road'],
  },
  {
    id: 'ward-10',
    number: 10,
    nameEn: 'Ward 10 – Thimmapurpet (Timmappapet)',
    nameKn: 'ವಾರ್ಡ್ 10 – ತಿಮ್ಮಪ್ಪಪೇಟ್',
    zone: 'Central',
    centerLat: 16.1976,
    centerLng: 77.3561,
    landmarks: ['Thimmapurpet', 'Central Market Connector', 'South Inner Ring'],
  },
  {
    id: 'ward-11',
    number: 11,
    nameEn: 'Ward 11 – Netaji Nagar & Ambedkar Nagar',
    nameKn: 'ವಾರ್ಡ್ 11 – ನೇತಾಜಿ ನಗರ ಮತ್ತು ಅಂಬೇಡ್ಕರ್ ನಗರ',
    zone: 'Central',
    centerLat: 16.1999,
    centerLng: 77.3597,
    landmarks: ['Netaji Nagar', 'Ambedkar Nagar', 'Vaikuntha Hanuman Temple Rd'],
  },
  {
    id: 'ward-12',
    number: 12,
    nameEn: 'Ward 12 – Azad Nagar & Govt Polytechnic Area',
    nameKn: 'ವಾರ್ಡ್ 12 – ಆಜಾದ್ ನಗರ ಮತ್ತು ಪಾಲಿಟೆಕ್ನಿಕ್ ಪ್ರದೇಶ',
    zone: 'West',
    centerLat: 16.1968,
    centerLng: 77.3425,
    landmarks: ['Azad Nagar', 'Vidyabharati School Rd', 'Govt Polytechnic Cross'],
  },
  {
    id: 'ward-13',
    number: 13,
    nameEn: 'Ward 13 – Makthalpet',
    nameKn: 'ವಾರ್ಡ್ 13 – ಮಕ್ತಾಲ್‌ಪೇಟ್',
    zone: 'Central',
    centerLat: 16.211,
    centerLng: 77.3585,
    landmarks: ['Makthalpet', 'Amruth Hospital Rd', 'Balanku Hospital Cross'],
  },
  {
    id: 'ward-14',
    number: 14,
    nameEn: 'Ward 14 – Teen Kandil Circle & Gandhi Chowk',
    nameKn: 'ವಾರ್ಡ್ 14 – ತೀನ್ ಕಂದಿಲ್ ವೃತ್ತ ಮತ್ತು ಗಾಂಧಿ ಚೌಕ್',
    zone: 'Central',
    centerLat: 16.2077,
    centerLng: 77.3545,
    landmarks: ['Teen Kandil Circle', 'Kanva Hospital Rd', 'Gandhi Chowk Market'],
  },
  {
    id: 'ward-15',
    number: 15,
    nameEn: 'Ward 15 – APMC Gunj & Siya Talab',
    nameKn: 'ವಾರ್ಡ್ 15 – ಎಪಿಎಂಸಿ ಗಂಜ್ ಮತ್ತು ಸಿಯಾ ತಲಾಬ್',
    zone: 'East',
    centerLat: 16.2157,
    centerLng: 77.3555,
    landmarks: ['Ganj Post Office', 'Siya Talab Tank', 'Bhandari Hospital Junction'],
  },
  {
    id: 'ward-16',
    number: 16,
    nameEn: 'Ward 16 – Rajendra Gunj North',
    nameKn: 'ವಾರ್ಡ್ 16 – ರಾಜೇಂದ್ರ ಗಂಜ್ ಉತ್ತರ',
    zone: 'North',
    centerLat: 16.2388,
    centerLng: 77.3583,
    landmarks: ['Rajendra Gunj Layout', 'Gunj North Extension', 'Hyderabad Rd Bypass'],
  },
  {
    id: 'ward-17',
    number: 17,
    nameEn: 'Ward 17 – Maddipet & Madina Chowk East',
    nameKn: 'ವಾರ್ಡ್ 17 – ಮಡ್ಡಿಪೇಟ್ ಮತ್ತು ಮದೀನಾ ಚೌಕ್',
    zone: 'East',
    centerLat: 16.2085,
    centerLng: 77.3652,
    landmarks: ['Maddipet', 'Madina Masjid Road', 'Gadwal Approach Link'],
  },
  {
    id: 'ward-18',
    number: 18,
    nameEn: 'Ward 18 – Raichur Railway Station & Station Rd',
    nameKn: 'ವಾರ್ಡ್ 18 – ರಾಯಚೂರು ರೈಲು ನಿಲ್ದಾಣ ಮತ್ತು ಸ್ಟೇಷನ್ ರಸ್ತೆ',
    zone: 'South',
    centerLat: 16.1921,
    centerLng: 77.339,
    landmarks: ['Raichur Junction Railway Station', 'Railway Hospital', 'Station Circle'],
  },
  {
    id: 'ward-19',
    number: 19,
    nameEn: 'Ward 19 – Raichur Fort & Androon Quilla',
    nameKn: 'ವಾರ್ಡ್ 19 – ರಾಯಚೂರು ಕೋಟೆ ಮತ್ತು ಅಂದ್ರೂನ್ ಖಿಲಾ',
    zone: 'Central',
    centerLat: 16.1991,
    centerLng: 77.3491,
    landmarks: ['Raichur Fort Citadel', 'Androon Quilla', 'Hilltop Fort Precinct'],
  },
  {
    id: 'ward-20',
    number: 20,
    nameEn: 'Ward 20 – Beroon Quilla & Head Post Office',
    nameKn: 'ವಾರ್ಡ್ 20 – ಬೇರೂನ್ ಖಿಲಾ ಮತ್ತು ಪ್ರಧಾನ ಅಂಚೆ ಕಚೇರಿ',
    zone: 'Central',
    centerLat: 16.2034,
    centerLng: 77.3517,
    landmarks: ['Beroon Quilla', 'Head Post Office Rd', 'Ayurvedic Hospital Circle'],
  },
  {
    id: 'ward-21',
    number: 21,
    nameEn: 'Ward 21 – Mangalwarpet & Osmania Supermarket',
    nameKn: 'ವಾರ್ಡ್ 21 – ಮಂಗಳವಾರಪೇಟ್ ಮತ್ತು ಸೂಪರ್ ಮಾರ್ಕೆಟ್',
    zone: 'Central',
    centerLat: 16.2041,
    centerLng: 77.3555,
    landmarks: ['Osmania Vegetable Market', 'Supermarket Chowk', 'Mangalwarpet'],
  },
  {
    id: 'ward-22',
    number: 22,
    nameEn: 'Ward 22 – Central Bus Stand & Basaveshwara Circle',
    nameKn: 'ವಾರ್ಡ್ 22 – ಕೇಂದ್ರ ಬಸ್ ನಿಲ್ದಾಣ ಮತ್ತು ಬಸವೇಶ್ವರ ವೃತ್ತ',
    zone: 'Central',
    centerLat: 16.2016,
    centerLng: 77.3461,
    landmarks: ['NEKRTC Raichur Bus Stand', 'Basaveshwara Circle', 'Fort East Gate'],
  },
  {
    id: 'ward-23',
    number: 23,
    nameEn: 'Ward 23 – Jawahar Nagar & LVD College',
    nameKn: 'ವಾರ್ಡ್ 23 – ಜವಾಹರ್ ನಗರ ಮತ್ತು ಎಲ್‌ವಿಡಿ ಕಾಲೇಜು',
    zone: 'East',
    centerLat: 16.2007,
    centerLng: 77.3654,
    landmarks: ['Jawahar Nagar Post Office', 'LVD College Rd', 'BRB Commerce College'],
  },
  {
    id: 'ward-24',
    number: 24,
    nameEn: 'Ward 24 – Sath Kacheri & Navarangi Darwaza',
    nameKn: 'ವಾರ್ಡ್ 24 – ಸಾತ್ ಕಚೇರಿ ಮತ್ತು ನವರಂಗಿ ದರ್ವಾಜಾ',
    zone: 'Central',
    centerLat: 16.2074,
    centerLng: 77.3507,
    landmarks: ['Navarangi Darwaza', 'Sath Kacheri Govt Offices', 'Moti Masjid Rd'],
  },
  {
    id: 'ward-25',
    number: 25,
    nameEn: 'Ward 25 – Bhangi Kunta & City Talkies Rd',
    nameKn: 'ವಾರ್ಡ್ 25 – ಭಂಗಿ ಕುಂಟಾ ಮತ್ತು ಸಿಟಿ ಟಾಕೀಸ್ ರಸ್ತೆ',
    zone: 'East',
    centerLat: 16.207,
    centerLng: 77.3591,
    landmarks: ['Bhangi Kunta', 'Sarvodaya Circle', 'Bettadur Hospital Rd'],
  },
  {
    id: 'ward-26',
    number: 26,
    nameEn: 'Ward 26 – Aam Talab (Mavinakere) & Mantralaya Rd West',
    nameKn: 'ವಾರ್ಡ್ 26 – ಆಮ್ ತಲಾಬ್ (ಮಾವಿನಕೆರೆ) ಮತ್ತು ಮಂತ್ರಾಲಯ ರಸ್ತೆ',
    zone: 'South',
    centerLat: 16.1944,
    centerLng: 77.3518,
    landmarks: ['Aam Talab Lake', 'Mavinakere Bund', 'Masjid-e-Aqsa Mantralaya Rd'],
  },
  {
    id: 'ward-27',
    number: 27,
    nameEn: 'Ward 27 – Savitri Colony & Manik Prabhu Nagar',
    nameKn: 'ವಾರ್ಡ್ 27 – ಸಾವಿತ್ರಿ ಕಾಲೋನಿ ಮತ್ತು ಮಾಣಿಕ್ ಪ್ರಭು ನಗರ',
    zone: 'East',
    centerLat: 16.1972,
    centerLng: 77.37,
    landmarks: ['Savitri Colony', 'Manik Prabhu Temple', 'Jodu Veeranjaneya Temple'],
  },
  {
    id: 'ward-28',
    number: 28,
    nameEn: 'Ward 28 – IDSMT Layout & Mantralaya Rd Central',
    nameKn: 'ವಾರ್ಡ್ 28 – ಐಡಿಎಸ್‌ಎಂಟಿ ಲೇಔಟ್ ಮತ್ತು ಮಂತ್ರಾಲಯ ರಸ್ತೆ',
    zone: 'South',
    centerLat: 16.1903,
    centerLng: 77.3582,
    landmarks: ['IDSMT Layout', 'Mantralaya Rd Junction', 'Vivekananda Healing Centre'],
  },
  {
    id: 'ward-29',
    number: 29,
    nameEn: 'Ward 29 – Vidya Nagar, Vasavi Nagar & Govt Hospital',
    nameKn: 'ವಾರ್ಡ್ 29 – ವಿದ್ಯಾನಗರ, ವಾಸವಿ ನಗರ ಮತ್ತು ಸರ್ಕಾರಿ ಆಸ್ಪತ್ರೆ',
    zone: 'East',
    centerLat: 16.1984,
    centerLng: 77.3705,
    landmarks: ['Vidya Nagar', 'Vasavi Nagar', 'Government District Hospital'],
  },
  {
    id: 'ward-30',
    number: 30,
    nameEn: 'Ward 30 – Arab Mohalla & Haji Colony',
    nameKn: 'ವಾರ್ಡ್ 30 – ಅರಬ್ ಮೊಹಲ್ಲಾ ಮತ್ತು ಹಾಜಿ ಕಾಲೋನಿ',
    zone: 'Central',
    centerLat: 16.2103,
    centerLng: 77.3492,
    landmarks: ['Arab Mohalla', 'Haji Colony', 'Manasvi Hospital Road'],
  },
  {
    id: 'ward-31',
    number: 31,
    nameEn: 'Ward 31 – Panchamukhi Colony & Jawaharnagar East',
    nameKn: 'ವಾರ್ಡ್ 31 – ಪಂಚಮುಖಿ ಕಾಲೋನಿ ಮತ್ತು ಜವಾಹರ್ ನಗರ ಪೂರ್ವ',
    zone: 'East',
    centerLat: 16.2063,
    centerLng: 77.3683,
    landmarks: ['Panchamukhi Colony', 'Jawaharnagar East', 'Gunj East Connector'],
  },
  {
    id: 'ward-32',
    number: 32,
    nameEn: 'Ward 32 – Raichur North Bypass & Mansalapur Rd',
    nameKn: 'ವಾರ್ಡ್ 32 – ರಾಯಚೂರು ಉತ್ತರ ಬೈಪಾಸ್ ಮತ್ತು ಮನ್ಸಲಾಪುರ ರಸ್ತೆ',
    zone: 'North',
    centerLat: 16.2458,
    centerLng: 77.3406,
    landmarks: ['Raichur North Bypass', 'Mansalapur Road', 'Outer Ring North'],
  },
  {
    id: 'ward-33',
    number: 33,
    nameEn: 'Ward 33 – Yashodhara Circle & Mecca Colony NE',
    nameKn: 'ವಾರ್ಡ್ 33 – ಯಶೋಧರ ವೃತ್ತ ಮತ್ತು ಮೆಕ್ಕಾ ಕಾಲೋನಿ',
    zone: 'North',
    centerLat: 16.2207,
    centerLng: 77.3699,
    landmarks: ['Mecca Masjid Colony', 'Chandrabanda Road Cross', 'Gadwal Corridor'],
  },
  {
    id: 'ward-34',
    number: 34,
    nameEn: 'Ward 34 – Navodaya Nagar & Mantralayam Rd East',
    nameKn: 'ವಾರ್ಡ್ 34 – ನವೋದಯ ನಗರ ಮತ್ತು ಮಂತ್ರಾಲಯ ರಸ್ತೆ ಪೂರ್ವ',
    zone: 'South',
    centerLat: 16.1875,
    centerLng: 77.371,
    landmarks: ['Navodaya Medical College', 'Navodaya Institute of Tech', 'BDS College Rd'],
  },
  {
    id: 'ward-35',
    number: 35,
    nameEn: 'Ward 35 – Yeramarus, GEC & SLN Campus North',
    nameKn: 'ವಾರ್ಡ್ 35 – ಯರಮರಸ್, ಸರ್ಕಾರಿ ಮತ್ತು ಎಸ್‌ಎಲ್‌ಎನ್ ಎಂಜಿನಿಯರಿಂಗ್ ಕಾಲೇಜು',
    zone: 'North',
    centerLat: 16.2515,
    centerLng: 77.362,
    landmarks: ['Govt Engineering College Raichur', 'SLN College', 'Yeramarus Camp'],
  },
];

export const ALL_WARD_IDS: string[] = RAICHUR_WARDS.map((w) => w.id);

const CENTRAL_NORTH_EAST_WARD_IDS = RAICHUR_WARDS.filter(
  (w) => w.zone === 'Central' || w.zone === 'North' || w.zone === 'East'
).map((w) => w.id);

const SOUTH_WEST_WARD_IDS = RAICHUR_WARDS.filter(
  (w) => w.zone === 'South' || w.zone === 'West'
).map((w) => w.id);

const NORTH_CENTRAL_WARD_IDS = RAICHUR_WARDS.filter(
  (w) => w.zone === 'North' || w.zone === 'Central'
).map((w) => w.id);

const SOUTH_EAST_WEST_WARD_IDS = RAICHUR_WARDS.filter(
  (w) => w.zone === 'South' || w.zone === 'East' || w.zone === 'West'
).map((w) => w.id);

export const SERVICE_CATEGORIES: ServiceCategoryMeta[] = [
  {
    id: 'streetlights',
    nameEn: 'Streetlights',
    nameKn: 'ಬೀದಿ ದೀಪಗಳು',
    descriptionEn: 'Non-working street lamps, flickering LED fixtures, exposed pole wiring, or dark junctions.',
    descriptionKn: 'ಕೆಟ್ಟುಹೋದ ಬೀದಿ ದೀಪಗಳು, ಮಿನುಗುವ ಎಲ್‌ಇಡಿ ದೀಪಗಳು, ತೆರೆದ ತಂತಿಗಳು ಅಥವಾ ಕತ್ತಲು ಪ್ರದೇಶಗಳು.',
    departmentId: 'dept-electrical',
    defaultPriority: 'Medium',
    iconName: 'Lightbulb',
  },
  {
    id: 'roads',
    nameEn: 'Roads & Potholes',
    nameKn: 'ರಸ್ತೆಗಳು ಮತ್ತು ಗುಂಡಿಗಳು',
    descriptionEn: 'Potholes, damaged asphalt, sinking manholes on carriageways, or broken speed breakers.',
    descriptionKn: 'ರಸ್ತೆ ಗುಂಡಿಗಳು, ಹಾನಿಗೊಳಗಾದ ಡಾಂಬರು, ಕುಸಿದ ಮ್ಯಾನ್‌ಹೋಲ್‌ಗಳು ಅಥವಾ ಮುರಿದ ರಸ್ತೆ ಉಬ್ಬುಗಳು.',
    departmentId: 'dept-engineering',
    defaultPriority: 'High',
    iconName: 'Construction',
  },
  {
    id: 'drainage',
    nameEn: 'Drainage & Flooding',
    nameKn: 'ಚರಂಡಿ ಮತ್ತು ಜಲಾವೃತ',
    descriptionEn: 'Blocked stormwater drains, overflowing UGD lines, waterlogging, or broken drain slabs.',
    descriptionKn: 'ಕಟ್ಟಿದ ಮಳೆನೀರು ಚರಂಡಿಗಳು, ತುಂಬಿ ಹರಿಯುವ ಒಳಚರಂಡಿ, ನೀರು ನಿಲ್ಲುವಿಕೆ ಅಥವಾ ಮುರಿದ ಸ್ಲ್ಯಾಬ್‌ಗಳು.',
    departmentId: 'dept-engineering',
    defaultPriority: 'High',
    iconName: 'CloudRain',
  },
  {
    id: 'water',
    nameEn: 'Water Supply & Leaks',
    nameKn: 'ನೀರು ಸರಬರಾಜು ಮತ್ತು ಸೋರಿಕೆ',
    descriptionEn: 'Burst municipal pipes, low pressure, irregular ward water supply, or contaminated tap water.',
    descriptionKn: 'ಒಡೆದ ಕುಡಿಯುವ ನೀರಿನ ಪೈಪ್‌ಗಳು, ಕಡಿಮೆ ಒತ್ತಡ, ಅನಿಯಮಿತ ಸರಬರಾಜು ಅಥವಾ ಕಲುಷಿತ ನೀರು.',
    departmentId: 'dept-water',
    defaultPriority: 'Critical',
    iconName: 'Droplets',
  },
  {
    id: 'waste',
    nameEn: 'Waste Collection & Dumping',
    nameKn: 'ತ್ಯಾಜ್ಯ ಸಂಗ್ರಹಣೆ ಮತ್ತು ಕಸ ಸುರಿಯುವಿಕೆ',
    descriptionEn: 'Missed door-to-door garbage collection, overflowing bins, illegal dumping, or dead animal removal.',
    descriptionKn: 'ಮನೆ-ಮನೆ ಕಸ ಸಂಗ್ರಹಣೆ ವಿಳಂಬ, ತುಂಬಿದ ಕಸದ ತೊಟ್ಟಿಗಳು ಅಥವಾ ಅನಧಿಕೃತ ಕಸ ಸುರಿಯುವಿಕೆ.',
    departmentId: 'dept-sanitation',
    defaultPriority: 'Medium',
    iconName: 'Trash2',
  },
  {
    id: 'parks',
    nameEn: 'Parks & Trees',
    nameKn: 'ಉದ್ಯಾನವನಗಳು ಮತ್ತು ಮರಗಳು',
    descriptionEn: 'Fallen branches blocking lanes, dangerously leaning trees, damaged park benches, or lighting.',
    descriptionKn: 'ರಸ್ತೆಗೆ ಬಿದ್ದ ಮರದ ಕೊಂಬೆಗಳು, ಬೀಳುವ ಹಂತದಲ್ಲಿರುವ ಮರಗಳು ಅಥವಾ ಹಾನಿಗೊಳಗಾದ ಉದ್ಯಾನ ಉಪಕರಣಗಳು.',
    departmentId: 'dept-horticulture',
    defaultPriority: 'Medium',
    iconName: 'Trees',
  },
  {
    id: 'sidewalks',
    nameEn: 'Sidewalks & Public Facilities',
    nameKn: 'ಪಾದಚಾರಿ ಮಾರ್ಗಗಳು ಮತ್ತು ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳು',
    descriptionEn: 'Broken footpaths, unsafe slabs, public toilet upkeep, or bus shelter repair needs.',
    descriptionKn: 'ಹಾಳಾದ ಪಾದಚಾರಿ ಮಾರ್ಗಗಳು, ಸಾರ್ವಜನಿಕ ಶೌಚಾಲಯ ನಿರ್ವಹಣೆ ಅಥವಾ ಬಸ್ ನಿಲ್ದಾಣ ದುರಸ್ತಿ.',
    departmentId: 'dept-engineering',
    defaultPriority: 'Medium',
    iconName: 'Footprints',
  },
  {
    id: 'signage',
    nameEn: 'Signage',
    nameKn: 'ಸೂಚನಾ ಫಲಕಗಳು',
    descriptionEn: 'Missing or bent road direction boards, faded pedestrian crossings, or school zone signs.',
    descriptionKn: 'ಕಾಣೆಯಾದ ಅಥವಾ ಬಾಗಿದ ರಸ್ತೆ ಸೂಚನಾ ಫಲಕಗಳು, ಅಳಿಸಿದ ಪಾದಚಾರಿ ಗೆರೆಗಳು ಅಥವಾ ಶಾಲಾ ವಲಯ ಫಲಕಗಳು.',
    departmentId: 'dept-traffic',
    defaultPriority: 'Low',
    iconName: 'Signpost',
  },
  {
    id: 'other',
    nameEn: 'Other City Services',
    nameKn: 'ಇತರೆ ನಗರ ಸೇವೆಗಳು',
    descriptionEn: 'Stray cattle hazards, nuisance complaints, municipal building upkeep, or general civic issues.',
    descriptionKn: 'ಬಿಡಾಡಿ ದನಗಳ ತೊಂದರೆ, ನಗರಸಭೆ ಕಟ್ಟಡ ನಿರ್ವಹಣೆ ಅಥವಾ ಇತರೆ ಸಾರ್ವಜನಿಕ ಸಮಸ್ಯೆಗಳು.',
    departmentId: 'dept-general',
    defaultPriority: 'Low',
    iconName: 'Building2',
  },
];

export const DEPARTMENTS: Department[] = [
  {
    id: 'dept-electrical',
    code: 'ELEC',
    nameEn: 'Street Lighting & Electrical Wing',
    nameKn: 'ಬೀದಿ ದೀಪ ಮತ್ತು ವಿದ್ಯುತ್ ವಿಭಾಗ',
    categories: ['streetlights'],
    supervisorOfficerId: 'off-sup-elec',
    headOfficerId: 'off-hod-eng',
  },
  {
    id: 'dept-engineering',
    code: 'ENG',
    nameEn: 'Civil Engineering, Roads & Drainage',
    nameKn: 'ಸಿವಿಲ್ ಎಂಜಿನಿಯರಿಂಗ್, ರಸ್ತೆ ಮತ್ತು ಚರಂಡಿ ವಿಭಾಗ',
    categories: ['roads', 'drainage', 'sidewalks'],
    supervisorOfficerId: 'off-sup-eng',
    headOfficerId: 'off-hod-eng',
  },
  {
    id: 'dept-water',
    code: 'WTR',
    nameEn: 'Water Supply & UGD Division',
    nameKn: 'ಕುಡಿಯುವ ನೀರು ಸರಬರಾಜು ವಿಭಾಗ',
    categories: ['water'],
    supervisorOfficerId: 'off-sup-water',
    headOfficerId: 'off-hod-water',
  },
  {
    id: 'dept-sanitation',
    code: 'SAN',
    nameEn: 'Public Health & Solid Waste Management',
    nameKn: 'ಸಾರ್ವಜನಿಕ ಆರೋಗ್ಯ ಮತ್ತು ಘನತ್ಯಾಜ್ಯ ನಿರ್ವಹಣೆ',
    categories: ['waste'],
    supervisorOfficerId: 'off-sup-san',
    headOfficerId: 'off-hod-health',
  },
  {
    id: 'dept-horticulture',
    code: 'HORT',
    nameEn: 'Parks, Horticulture & Urban Forestry',
    nameKn: 'ಉದ್ಯಾನವನ ಮತ್ತು ನಗರ ಅರಣ್ಯ ವಿಭಾಗ',
    categories: ['parks'],
    supervisorOfficerId: 'off-sup-eng',
    headOfficerId: 'off-hod-eng',
  },
  {
    id: 'dept-traffic',
    code: 'SIGN',
    nameEn: 'Road Signage & Civic Safety Cell',
    nameKn: 'ರಸ್ತೆ ಸೂಚನಾ ಫಲಕ ಮತ್ತು ನಾಗರಿಕ ಸುರಕ್ಷತಾ ಘಟಕ',
    categories: ['signage'],
    supervisorOfficerId: 'off-sup-eng',
    headOfficerId: 'off-hod-eng',
  },
  {
    id: 'dept-general',
    code: 'GEN',
    nameEn: 'General Civic Administration Cell',
    nameKn: 'ಸಾಮಾನ್ಯ ನಾಗರಿಕ ಆಡಳಿತ ಘಟಕ',
    categories: ['other'],
    supervisorOfficerId: 'off-sup-san',
    headOfficerId: 'off-hod-health',
  },
];

export const OFFICERS: OfficerAccount[] = [
  {
    id: 'off-elec-1',
    name: 'Raghavendra Kulkarni',
    nameKn: 'ರಾಘವೇಂದ್ರ ಕುಲಕರ್ಣಿ',
    badgeId: 'RCR-EL-104',
    role: 'service_officer',
    departmentId: 'dept-electrical',
    assignedWardIds: NORTH_CENTRAL_WARD_IDS,
    designationEn: 'Junior Electrical Engineer (Central & North)',
    designationKn: 'ಕಿರಿಯ ವಿದ್ಯುತ್ ಎಂಜಿನಿಯರ್ (ಕೇಂದ್ರ ಮತ್ತು ಉತ್ತರ)',
    phone: '+91 94480 11201',
  },
  {
    id: 'off-elec-2',
    name: 'Sharanabasava Patil',
    nameKn: 'ಶರಣಬಸವ ಪಾಟೀಲ್',
    badgeId: 'RCR-EL-108',
    role: 'service_officer',
    departmentId: 'dept-electrical',
    assignedWardIds: SOUTH_EAST_WEST_WARD_IDS,
    designationEn: 'Junior Electrical Engineer (South, East & West)',
    designationKn: 'ಕಿರಿಯ ವಿದ್ಯುತ್ ಎಂಜಿನಿಯರ್ (ದಕ್ಷಿಣ, ಪೂರ್ವ ಮತ್ತು ಪಶ್ಚಿಮ)',
    phone: '+91 94480 11202',
  },
  {
    id: 'off-eng-1',
    name: 'Anitha Deshmukh',
    nameKn: 'ಅನಿತಾ ದೇಶಮುಖ್',
    badgeId: 'RCR-EN-201',
    role: 'service_officer',
    departmentId: 'dept-engineering',
    assignedWardIds: CENTRAL_NORTH_EAST_WARD_IDS,
    designationEn: 'Assistant Engineer – Roads & Drains (Zone A)',
    designationKn: 'ಸಹಾಯಕ ಎಂಜಿನಿಯರ್ – ರಸ್ತೆ ಮತ್ತು ಚರಂಡಿ (ವಲಯ ಎ)',
    phone: '+91 94480 22101',
  },
  {
    id: 'off-eng-2',
    name: 'Mohammed Iliyas Pasha',
    nameKn: 'ಮೊಹಮ್ಮದ್ ಇಲಿಯಾಸ್ ಪಾಷಾ',
    badgeId: 'RCR-EN-205',
    role: 'service_officer',
    departmentId: 'dept-engineering',
    assignedWardIds: SOUTH_WEST_WARD_IDS,
    designationEn: 'Assistant Engineer – Roads & Drains (Zone B)',
    designationKn: 'ಸಹಾಯಕ ಎಂಜಿನಿಯರ್ – ರಸ್ತೆ ಮತ್ತು ಚರಂಡಿ (ವಲಯ ಬಿ)',
    phone: '+91 94480 22105',
  },
  {
    id: 'off-water-1',
    name: 'Basavaraj Gowda',
    nameKn: 'ಬಸವರಾಜ ಗೌಡ',
    badgeId: 'RCR-WT-302',
    role: 'service_officer',
    departmentId: 'dept-water',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Water Works Inspector',
    designationKn: 'ನೀರು ಸರಬರಾಜು ನಿರೀಕ್ಷಕರು',
    phone: '+91 94480 33102',
  },
  {
    id: 'off-san-1',
    name: 'Kavitha Nayak',
    nameKn: 'ಕವಿತಾ ನಾಯಕ್',
    badgeId: 'RCR-SN-403',
    role: 'service_officer',
    departmentId: 'dept-sanitation',
    assignedWardIds: CENTRAL_NORTH_EAST_WARD_IDS,
    designationEn: 'Sanitary Inspector (Circle I)',
    designationKn: 'ನೈರ್ಮಲ್ಯ ನಿರೀಕ್ಷಕರು (ವೃತ್ತ 1)',
    phone: '+91 94480 44103',
  },
  {
    id: 'off-san-2',
    name: 'Venkatesh Reddy',
    nameKn: 'ವೆಂಕಟೇಶ್ ರೆಡ್ಡಿ',
    badgeId: 'RCR-SN-407',
    role: 'service_officer',
    departmentId: 'dept-sanitation',
    assignedWardIds: SOUTH_WEST_WARD_IDS,
    designationEn: 'Sanitary Inspector (Circle II)',
    designationKn: 'ನೈರ್ಮಲ್ಯ ನಿರೀಕ್ಷಕರು (ವೃತ್ತ 2)',
    phone: '+91 94480 44107',
  },
  {
    id: 'off-hort-1',
    name: 'Deepa Hiremath',
    nameKn: 'ದೀಪಾ ಹಿರೇಮಠ',
    badgeId: 'RCR-HT-501',
    role: 'service_officer',
    departmentId: 'dept-horticulture',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Horticulture Assistant',
    designationKn: 'ತೋಟಗಾರಿಕೆ ಸಹಾಯಕರು',
    phone: '+91 94480 55101',
  },
  {
    id: 'off-traffic-1',
    name: 'Prashanth Angadi',
    nameKn: 'ಪ್ರಶಾಂತ್ ಅಂಗಡಿ',
    badgeId: 'RCR-SG-601',
    role: 'service_officer',
    departmentId: 'dept-traffic',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Civic Signage Technical Officer',
    designationKn: 'ನಾಗರಿಕ ಸೂಚನಾ ಫಲಕ ತಾಂತ್ರಿಕ ಅಧಿಕಾರಿ',
    phone: '+91 94480 66101',
  },
  {
    id: 'off-gen-1',
    name: 'Suresh Babu M.',
    nameKn: 'ಸುರೇಶ್ ಬಾಬು ಎಂ.',
    badgeId: 'RCR-GN-701',
    role: 'service_officer',
    departmentId: 'dept-general',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Civic Ward Nodal Officer',
    designationKn: 'ವಾರ್ಡ್ ನೋಡಲ್ ಅಧಿಕಾರಿ',
    phone: '+91 94480 77101',
  },
  // Level 1 Supervisors
  {
    id: 'off-sup-elec',
    name: 'Mallikarjun Swamy',
    nameKn: 'ಮಲ್ಲಿಕಾರ್ಜುನ ಸ್ವಾಮಿ',
    badgeId: 'RCR-SUP-01',
    role: 'supervisor',
    departmentId: 'dept-electrical',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Assistant Executive Engineer (Electrical Supervisor)',
    designationKn: 'ಸಹಾಯಕ ಕಾರ್ಯಪಾಲಕ ಎಂಜಿನಿಯರ್ (ವಿದ್ಯುತ್ ಮೇಲ್ವಿಚಾರಕ)',
    phone: '+91 94480 88101',
  },
  {
    id: 'off-sup-eng',
    name: 'Meenakshi Kulkarni',
    nameKn: 'ಮೀನಾಕ್ಷಿ ಕುಲಕರ್ಣಿ',
    badgeId: 'RCR-SUP-02',
    role: 'supervisor',
    departmentId: 'dept-engineering',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Assistant Executive Engineer (Civil, Parks & Signage)',
    designationKn: 'ಸಹಾಯಕ ಕಾರ್ಯಪಾಲಕ ಎಂಜಿನಿಯರ್ (ಸಿವಿಲ್, ಉದ್ಯಾನ ಮತ್ತು ಫಲಕ)',
    phone: '+91 94480 88102',
  },
  {
    id: 'off-sup-water',
    name: 'Siddaramaiah H.',
    nameKn: 'ಸಿದ್ದರಾಮಯ್ಯ ಎಚ್.',
    badgeId: 'RCR-SUP-03',
    role: 'supervisor',
    departmentId: 'dept-water',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Zonal Water Supply Supervisor',
    designationKn: 'ವಲಯ ಕುಡಿಯುವ ನೀರು ಮೇಲ್ವಿಚಾರಕರು',
    phone: '+91 94480 88103',
  },
  {
    id: 'off-sup-san',
    name: 'Dr. Farhana Begum',
    nameKn: 'ಡಾ. ಫರ್ಹಾನಾ ಬೇಗಂ',
    badgeId: 'RCR-SUP-04',
    role: 'supervisor',
    departmentId: 'dept-sanitation',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Senior Health & Sanitation Supervisor',
    designationKn: 'ಹಿರಿಯ ಆರೋಗ್ಯ ಮತ್ತು ನೈರ್ಮಲ್ಯ ಮೇಲ್ವಿಚಾರಕರು',
    phone: '+91 94480 88104',
  },
  // Level 2 Department Heads
  {
    id: 'off-hod-eng',
    name: 'Er. Shivakumar Biradar',
    nameKn: 'ಇಂ. ಶಿವಕುಮಾರ್ ಬಿರಾದಾರ್',
    badgeId: 'RCR-HOD-01',
    role: 'department_head',
    departmentId: 'dept-engineering',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Executive Engineer – Infrastructure & Electrical',
    designationKn: 'ಕಾರ್ಯಪಾಲಕ ಎಂಜಿನಿಯರ್ – ಮೂಲಸೌಕರ್ಯ ಮತ್ತು ವಿದ್ಯುತ್',
    phone: '+91 94480 99101',
  },
  {
    id: 'off-hod-water',
    name: 'Er. Nagabhushan Rao',
    nameKn: 'ಇಂ. ನಾಗಭೂಷಣ ರಾವ್',
    badgeId: 'RCR-HOD-02',
    role: 'department_head',
    departmentId: 'dept-water',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Head of Water Supply & Sewerage Wing',
    designationKn: 'ಕುಡಿಯುವ ನೀರು ಮತ್ತು ಒಳಚರಂಡಿ ವಿಭಾಗದ ಮುಖ್ಯಸ್ಥರು',
    phone: '+91 94480 99102',
  },
  {
    id: 'off-hod-health',
    name: 'Dr. Rameshwarappa K.',
    nameKn: 'ಡಾ. ರಾಮೇಶ್ವರಪ್ಪ ಕೆ.',
    badgeId: 'RCR-HOD-03',
    role: 'department_head',
    departmentId: 'dept-sanitation',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Municipal Health Officer (Sanitation & Civic Cell)',
    designationKn: 'ನಗರ ಆರೋಗ್ಯಾಧಿಕಾರಿ (ನೈರ್ಮಲ್ಯ ಮತ್ತು ನಾಗರಿಕ ಘಟಕ)',
    phone: '+91 94480 99103',
  },
  // Level 3 Commissioner / Administrator
  {
    id: 'off-comm-1',
    name: 'Commissioner / Civic Admin',
    nameKn: 'ಆಯುಕ್ತರು / ನಾಗರಿಕ ಆಡಳಿತಾಧಿಕಾರಿ',
    badgeId: 'RCR-COMM-00',
    role: 'commissioner',
    departmentId: 'all',
    assignedWardIds: ALL_WARD_IDS,
    designationEn: 'Municipal Commissioner & Grievance Administrator',
    designationKn: 'ನಗರಸಭೆ ಆಯುಕ್ತರು ಮತ್ತು ದೂರು ಆಡಳಿತಾಧಿಕಾರಿ',
    phone: '+91 85322 28100',
  },
];

export const ESCALATION_LABELS: Record<
  EscalationLevel,
  { en: string; kn: string; role: StaffRole }
> = {
  0: { en: 'Level 0 · Assigned Officer', kn: 'ಹಂತ 0 · ನಿಯೋಜಿತ ಅಧಿಕಾರಿ', role: 'service_officer' },
  1: { en: 'Level 1 · Supervisor', kn: 'ಹಂತ 1 · ಮೇಲ್ವಿಚಾರಕರು', role: 'supervisor' },
  2: { en: 'Level 2 · Department Head', kn: 'ಹಂತ 2 · ವಿಭಾಗ ಮುಖ್ಯಸ್ಥರು', role: 'department_head' },
  3: {
    en: 'Level 3 · Commissioner / Admin',
    kn: 'ಹಂತ 3 · ಆಯುಕ್ತರು / ಆಡಳಿತಾಧಿಕಾರಿ',
    role: 'commissioner',
  },
};

export const DEFAULT_SLA_RULES: SlaRule[] = (() => {
  const priorities: PriorityLevel[] = ['Low', 'Medium', 'High', 'Critical'];
  const baseByCategory: Record<ServiceCategoryId, { resp: number; res: number }> = {
    water: { resp: 2, res: 12 },
    drainage: { resp: 4, res: 24 },
    roads: { resp: 6, res: 48 },
    streetlights: { resp: 6, res: 24 },
    waste: { resp: 4, res: 16 },
    parks: { resp: 12, res: 72 },
    sidewalks: { resp: 12, res: 72 },
    signage: { resp: 24, res: 96 },
    other: { resp: 12, res: 72 },
  };
  const multiplier: Record<PriorityLevel, number> = {
    Critical: 0.5,
    High: 0.75,
    Medium: 1,
    Low: 1.5,
  };
  const rules: SlaRule[] = [];
  for (const cat of Object.keys(baseByCategory) as ServiceCategoryId[]) {
    for (const prio of priorities) {
      const m = multiplier[prio];
      rules.push({
        category: cat,
        priority: prio,
        responseHours: Math.max(1, Math.round(baseByCategory[cat].resp * m)),
        resolutionHours: Math.max(4, Math.round(baseByCategory[cat].res * m)),
      });
    }
  }
  return rules;
})();

export function getServiceMeta(id: ServiceCategoryId): ServiceCategoryMeta {
  return SERVICE_CATEGORIES.find((c) => c.id === id) ?? SERVICE_CATEGORIES[0];
}

export function getDepartmentById(id: string): Department {
  return DEPARTMENTS.find((d) => d.id === id) ?? DEPARTMENTS[0];
}

export function getOfficerById(
  id: string,
  officersList: OfficerAccount[] = OFFICERS
): OfficerAccount {
  return (
    officersList.find((o) => o.id === id) ??
    OFFICERS.find((o) => o.id === id) ??
    officersList[0] ??
    OFFICERS[0]
  );
}

export function getWardById(id: string): RaichurWard {
  return RAICHUR_WARDS.find((w) => w.id === id) ?? RAICHUR_WARDS[0];
}

/**
 * Finds the nearest Raichur ward center for a given GPS coordinate using Euclidean-scaled approximation.
 */
export function findNearestWard(lat: number, lng: number): RaichurWard {
  let best = RAICHUR_WARDS[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const ward of RAICHUR_WARDS) {
    const dLat = ward.centerLat - lat;
    const dLng = (ward.centerLng - lng) * 0.96; // cos(16.2 deg)
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      best = ward;
    }
  }
  return best;
}

/**
 * Routes a complaint by service category and ward to the responsible department and field officer.
 */
export function routeComplaintToDepartmentAndOfficer(
  category: ServiceCategoryId,
  wardId: string,
  officersList: OfficerAccount[] = OFFICERS
): { department: Department; officer: OfficerAccount } {
  const meta = getServiceMeta(category);
  const department = getDepartmentById(meta.departmentId);
  const activeOfficers = officersList.filter((o) => o.accountStatus !== 'suspended');
  const matchingOfficer =
    activeOfficers.find(
      (o) =>
        o.role === 'service_officer' &&
        o.departmentId === department.id &&
        o.assignedWardIds.includes(wardId)
    ) ??
    activeOfficers.find((o) => o.role === 'service_officer' && o.departmentId === department.id) ??
    activeOfficers[0] ??
    OFFICERS[0];

  return { department, officer: matchingOfficer };
}

/**
 * Resolves the target escalation officer for a given department and escalation tier.
 */
export function getEscalationTargetOfficer(
  departmentId: string,
  level: EscalationLevel,
  assignedOfficerId: string,
  officersList: OfficerAccount[] = OFFICERS
): OfficerAccount {
  const dept = getDepartmentById(departmentId);
  if (level === 0) return getOfficerById(assignedOfficerId, officersList);
  if (level === 1) return getOfficerById(dept.supervisorOfficerId, officersList);
  if (level === 2) return getOfficerById(dept.headOfficerId, officersList);
  return (
    officersList.find((o) => o.role === 'commissioner' && o.accountStatus !== 'suspended') ??
    OFFICERS.find((o) => o.role === 'commissioner') ??
    OFFICERS[OFFICERS.length - 1]
  );
}
