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
  lat: 16.212,
  lng: 77.3566,
  zoom: 14,
};

export const RAICHUR_BOUNDS = {
  minLat: 16.165,
  maxLat: 16.255,
  minLng: 77.305,
  maxLng: 77.415,
};

export const RAICHUR_WARDS: RaichurWard[] = [
  {
    id: 'ward-04',
    number: 4,
    nameEn: 'Ward 04 – LBS Nagar',
    nameKn: 'ವಾರ್ಡ್ 04 – ಎಲ್‌ಬಿಎಸ್ ನಗರ',
    zone: 'North',
    centerLat: 16.2248,
    centerLng: 77.3585,
    landmarks: ['LBS Nagar Main Circle', 'Ambedkar Park', 'Hyderabad Road Junction'],
  },
  {
    id: 'ward-07',
    number: 7,
    nameEn: 'Ward 07 – Nijalingappa Colony',
    nameKn: 'ವಾರ್ಡ್ 07 – ನಿಜಲಿಂಗಪ್ಪ ಕಾಲೋನಿ',
    zone: 'West',
    centerLat: 16.2135,
    centerLng: 77.3442,
    landmarks: ['Nijalingappa Colony Park', 'Water Tank Road', 'Lingasugur Cross'],
  },
  {
    id: 'ward-12',
    number: 12,
    nameEn: 'Ward 12 – Azad Nagar',
    nameKn: 'ವಾರ್ಡ್ 12 – ಆಜಾದ್ ನಗರ',
    zone: 'Central',
    centerLat: 16.2102,
    centerLng: 77.3592,
    landmarks: ['Azad Nagar Maszid Chowk', 'Teen Kandil Circle', 'Urdu School Road'],
  },
  {
    id: 'ward-15',
    number: 15,
    nameEn: 'Ward 15 – Gunj & Market Area',
    nameKn: 'ವಾರ್ಡ್ 15 – ಗಂಜ್ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಪ್ರದೇಶ',
    zone: 'East',
    centerLat: 16.2085,
    centerLng: 77.3672,
    landmarks: ['APMC Gunj Gate', 'Osmania Vegetable Market', 'Bhangi Kunta Tank'],
  },
  {
    id: 'ward-18',
    number: 18,
    nameEn: 'Ward 18 – Station Road & Jawahar Nagar',
    nameKn: 'ವಾರ್ಡ್ 18 – ಸ್ಟೇಷನ್ ರಸ್ತೆ ಮತ್ತು ಜವಾಹರ್ ನಗರ',
    zone: 'Central',
    centerLat: 16.2044,
    centerLng: 77.3554,
    landmarks: ['Raichur Railway Station', 'Tippu Sultan Main Road', 'City Corporation Office'],
  },
  {
    id: 'ward-22',
    number: 22,
    nameEn: 'Ward 22 – Basaveshwara Nagar',
    nameKn: 'ವಾರ್ಡ್ 22 – ಬಸವೇಶ್ವರ ನಗರ',
    zone: 'South',
    centerLat: 16.1995,
    centerLng: 77.3495,
    landmarks: ['Basaveshwara Circle', 'Mantralayam Road', 'District Stadium Gate'],
  },
  {
    id: 'ward-29',
    number: 29,
    nameEn: 'Ward 29 – Vidya Nagar & Panchamukhi Colony',
    nameKn: 'ವಾರ್ಡ್ 29 – ವಿದ್ಯಾನಗರ ಮತ್ತು ಪಂಚಮುಖಿ ಕಾಲೋನಿ',
    zone: 'West',
    centerLat: 16.2188,
    centerLng: 77.3398,
    landmarks: ['Vidya Nagar Bus Stop', 'Panchamukhi Temple Road', 'RIMS Hospital Front'],
  },
  {
    id: 'ward-33',
    number: 33,
    nameEn: 'Ward 33 – Petla Burz & Fort Precinct',
    nameKn: 'ವಾರ್ಡ್ 33 – ಪೆಟ್ಲಾ ಬುರ್ಜ್ ಮತ್ತು ಕೋಟೆ ಪ್ರದೇಶ',
    zone: 'Central',
    centerLat: 16.2148,
    centerLng: 77.3536,
    landmarks: ['Raichur Fort South Gate', 'Petla Burz Bastion', 'Aam Talab Lake Bund'],
  },
];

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
    assignedWardIds: ['ward-04', 'ward-12', 'ward-18', 'ward-33'],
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
    assignedWardIds: ['ward-07', 'ward-15', 'ward-22', 'ward-29'],
    designationEn: 'Junior Electrical Engineer (South & West)',
    designationKn: 'ಕಿರಿಯ ವಿದ್ಯುತ್ ಎಂಜಿನಿಯರ್ (ದಕ್ಷಿಣ ಮತ್ತು ಪಶ್ಚಿಮ)',
    phone: '+91 94480 11202',
  },
  {
    id: 'off-eng-1',
    name: 'Anitha Deshmukh',
    nameKn: 'ಅನಿತಾ ದೇಶಮುಖ್',
    badgeId: 'RCR-EN-201',
    role: 'service_officer',
    departmentId: 'dept-engineering',
    assignedWardIds: ['ward-12', 'ward-15', 'ward-18', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-22', 'ward-29'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-12', 'ward-15', 'ward-18', 'ward-33'],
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
    assignedWardIds: ['ward-07', 'ward-22', 'ward-29'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
    assignedWardIds: ['ward-04', 'ward-07', 'ward-12', 'ward-15', 'ward-18', 'ward-22', 'ward-29', 'ward-33'],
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
